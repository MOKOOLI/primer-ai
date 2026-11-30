"""Research service orders, secure admin workflow, quotations and Zarinpal payments."""
import asyncio
import hashlib
import json
import os
import re
import secrets
import smtplib
import logging
from email.message import EmailMessage
from html import escape as html_escape
from datetime import datetime, timedelta, timezone
from typing import List, Optional

import requests
import sqlalchemy
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field, validator


ALLOWED_SERVICE_GROUPS = {
    "statistics", "bioinformatics", "omics", "experimental_data",
    "study_design", "scientific_visualization", "gene", "crispr", "docking", "lab", "publication",
}
ALLOWED_DEADLINES = {"flexible", "1_week", "2_weeks", "1_month", "urgent"}
ALLOWED_BUDGETS = {"to_be_discussed", "under_5m", "5m_15m", "15m_40m", "over_40m"}
ORDER_STATUSES = {
    "received", "under_review", "needs_information", "quoted",
    "awaiting_payment", "paid", "in_progress", "quality_review",
    "delivered", "completed", "cancelled",
}
ZARINPAL_API = "https://api.zarinpal.com/pg/v4/payment"
ZARINPAL_SANDBOX_API = "https://sandbox.zarinpal.com/pg/v4/payment"
log = logging.getLogger("primerai.orders")


async def _send_order_email(to_email: str, subject: str, text_body: str, html_body: str) -> bool:
    """Send transactional email when SMTP is configured; mail failure never loses an order."""
    host = os.getenv("SMTP_HOST", "").strip()
    sender = os.getenv("SMTP_FROM", os.getenv("SMTP_USER", "")).strip()
    if not host or not sender:
        return False
    port = int(os.getenv("SMTP_PORT", "587"))
    username = os.getenv("SMTP_USER", "").strip()
    password = os.getenv("SMTP_PASSWORD", "")
    starttls = os.getenv("SMTP_STARTTLS", "true").lower() == "true"
    use_ssl = os.getenv("SMTP_SSL", "false").lower() == "true"

    def _send():
        message = EmailMessage()
        message["Subject"] = subject
        message["From"] = sender
        message["To"] = to_email
        message.set_content(text_body)
        message.add_alternative(html_body, subtype="html")
        smtp_class = smtplib.SMTP_SSL if use_ssl else smtplib.SMTP
        with smtp_class(host, port, timeout=20) as server:
            if starttls and not use_ssl:
                server.starttls()
            if username:
                server.login(username, password)
            server.send_message(message)

    try:
        await asyncio.to_thread(_send)
        return True
    except Exception:
        log.exception("Transactional email delivery failed")
        return False


def _utcnow():
    return datetime.now(timezone.utc)


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_orders_router(database, metadata, engine, limiter, get_optional_user, get_admin_user):
    orders_table = sqlalchemy.Table(
        "research_service_orders", metadata,
        sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("order_code", sqlalchemy.String(20), unique=True, nullable=False, index=True),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, nullable=True, index=True),
        sqlalchemy.Column("full_name", sqlalchemy.String(120), nullable=False),
        sqlalchemy.Column("email", sqlalchemy.String(254), nullable=False, index=True),
        sqlalchemy.Column("phone", sqlalchemy.String(40), nullable=False, default=""),
        sqlalchemy.Column("institution", sqlalchemy.String(180), nullable=False, default=""),
        sqlalchemy.Column("project_title", sqlalchemy.String(220), nullable=False),
        sqlalchemy.Column("discipline", sqlalchemy.String(120), nullable=False, default=""),
        sqlalchemy.Column("service_groups", sqlalchemy.Text, nullable=False),
        sqlalchemy.Column("services", sqlalchemy.Text, nullable=False),
        sqlalchemy.Column("project_summary", sqlalchemy.Text, nullable=False),
        sqlalchemy.Column("data_type", sqlalchemy.String(120), nullable=False, default=""),
        sqlalchemy.Column("sample_size", sqlalchemy.String(80), nullable=False, default=""),
        sqlalchemy.Column("methods_software", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("deliverables", sqlalchemy.Text, nullable=False),
        sqlalchemy.Column("deadline", sqlalchemy.String(30), nullable=False, default="flexible"),
        sqlalchemy.Column("budget_range", sqlalchemy.String(30), nullable=False, default="to_be_discussed"),
        sqlalchemy.Column("target_journal", sqlalchemy.String(180), nullable=False, default=""),
        sqlalchemy.Column("file_link", sqlalchemy.String(1000), nullable=False, default=""),
        sqlalchemy.Column("additional_notes", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("consent", sqlalchemy.Boolean, nullable=False, default=True),
        sqlalchemy.Column("status", sqlalchemy.String(24), nullable=False, default="received"),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    quotes_table = sqlalchemy.Table(
        "research_order_quotes", metadata,
        sqlalchemy.Column("order_code", sqlalchemy.String(20), primary_key=True),
        sqlalchemy.Column("amount_toman", sqlalchemy.BigInteger, nullable=False),
        sqlalchemy.Column("note", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("payment_token_hash", sqlalchemy.String(64), nullable=False, unique=True),
        sqlalchemy.Column("expires_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    payments_table = sqlalchemy.Table(
        "research_order_payments", metadata,
        sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("order_code", sqlalchemy.String(20), nullable=False, index=True),
        sqlalchemy.Column("authority", sqlalchemy.String(64), nullable=False, unique=True, index=True),
        sqlalchemy.Column("amount_rial", sqlalchemy.BigInteger, nullable=False),
        sqlalchemy.Column("status", sqlalchemy.String(24), nullable=False, default="initiated"),
        sqlalchemy.Column("ref_id", sqlalchemy.String(80), nullable=False, default=""),
        sqlalchemy.Column("gateway_code", sqlalchemy.Integer, nullable=True),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("verified_at", sqlalchemy.DateTime(timezone=True), nullable=True),
    )
    orders_table.create(engine, checkfirst=True)
    quotes_table.create(engine, checkfirst=True)
    payments_table.create(engine, checkfirst=True)

    class OrderCreate(BaseModel):
        full_name: str = Field(min_length=2, max_length=120)
        email: str = Field(min_length=5, max_length=254)
        phone: str = Field("", max_length=40)
        institution: str = Field("", max_length=180)
        project_title: str = Field(min_length=3, max_length=220)
        discipline: str = Field("", max_length=120)
        service_groups: List[str] = Field(min_items=1, max_items=9)
        services: List[str] = Field(min_items=1, max_items=80)
        project_summary: str = Field(min_length=30, max_length=6000)
        data_type: str = Field("", max_length=120)
        sample_size: str = Field("", max_length=80)
        methods_software: str = Field("", max_length=1500)
        deliverables: List[str] = Field(min_items=1, max_items=12)
        deadline: str = "flexible"
        budget_range: str = "to_be_discussed"
        target_journal: str = Field("", max_length=180)
        file_link: str = Field("", max_length=1000)
        additional_notes: str = Field("", max_length=3000)
        consent: bool
        website: str = Field("", max_length=200)

        @validator("email")
        def valid_email(cls, value):
            value = value.strip().lower()
            if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
                raise ValueError("Enter a valid email address.")
            return value

        @validator("service_groups")
        def valid_groups(cls, values):
            if any(value not in ALLOWED_SERVICE_GROUPS for value in values):
                raise ValueError("Invalid service group.")
            return list(dict.fromkeys(values))

        @validator("deadline")
        def valid_deadline(cls, value):
            if value not in ALLOWED_DEADLINES:
                raise ValueError("Invalid deadline.")
            return value

        @validator("budget_range")
        def valid_budget(cls, value):
            if value not in ALLOWED_BUDGETS:
                raise ValueError("Invalid budget range.")
            return value

    class TrackOrderRequest(BaseModel):
        order_code: str = Field(min_length=6, max_length=20)
        email: str = Field(min_length=5, max_length=254)

        @validator("order_code")
        def normalize_code(cls, value):
            return value.strip().upper()

        @validator("email")
        def normalize_track_email(cls, value):
            return value.strip().lower()

    class StatusUpdate(BaseModel):
        status: str

        @validator("status")
        def valid_status(cls, value):
            if value not in ORDER_STATUSES:
                raise ValueError("Invalid order status.")
            return value

    class QuoteCreate(BaseModel):
        amount_toman: int = Field(gt=0, le=10_000_000_000)
        note: str = Field("", max_length=3000)
        valid_days: int = Field(7, ge=1, le=30)

    router = APIRouter(tags=["research-orders"])

    @router.post("/orders")
    @limiter.limit("5/hour")
    async def create_order(request: Request, payload: OrderCreate,
                           user: Optional[dict] = Depends(get_optional_user)):
        if payload.website.strip():
            return {"status": "received", "order_code": "BF-" + secrets.token_hex(4).upper()}
        if not payload.consent:
            raise HTTPException(status_code=400, detail="Consent is required.")
        if payload.file_link and not re.match(r"^https://", payload.file_link.strip(), re.I):
            raise HTTPException(status_code=400, detail="File links must use HTTPS.")
        code = "BF-" + secrets.token_hex(5).upper()
        values = payload.dict(exclude={"website"})
        values.update({
            "order_code": code,
            "user_id": user.get("id") if user else None,
            "service_groups": json.dumps(values["service_groups"], ensure_ascii=False),
            "services": json.dumps(values["services"], ensure_ascii=False),
            "deliverables": json.dumps(values["deliverables"], ensure_ascii=False),
            "created_at": _utcnow(),
            "status": "received",
        })
        await database.execute(orders_table.insert().values(**values))
        base = os.getenv("APP_BASE_URL", "https://www.bioaiflow.ir").rstrip("/")
        text_body = (
            f"سلام {payload.full_name}،\n\nدرخواست پژوهشی شما در BioAIFlow ثبت شد.\n"
            f"کد پیگیری: {code}\nعنوان پروژه: {payload.project_title}\n\n"
            f"پیگیری وضعیت: {base}/track\n\nثبت درخواست به معنی پذیرش نهایی یا پرداخت نیست."
        )
        html_body = (
            '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;line-height:2;color:#172033">'
            '<h2>درخواست شما ثبت شد</h2>'
            f'<p>سلام {html_escape(payload.full_name)}، درخواست پژوهشی شما در BioAIFlow دریافت شد.</p>'
            f'<div style="padding:16px;background:#ecfdf5;border-radius:12px"><div>کد پیگیری</div>'
            f'<strong dir="ltr" style="font-size:22px">{code}</strong></div>'
            f'<p>عنوان پروژه: {html_escape(payload.project_title)}</p><p><a href="{base}/track">پیگیری وضعیت سفارش</a></p>'
            '<small>ثبت درخواست به معنی پذیرش نهایی یا پرداخت نیست.</small></div>'
        )
        email_sent = await _send_order_email(
            payload.email, f"ثبت درخواست {code} | BioAIFlow", text_body, html_body
        )
        return {"status": "received", "order_code": code, "email_sent": email_sent,
                "message": "Your request has been recorded. No payment has been taken."}

    @router.post("/orders/track")
    @limiter.limit("10/minute")
    async def track_order(request: Request, payload: TrackOrderRequest):
        row = await database.fetch_one(orders_table.select().where(
            sqlalchemy.and_(
                orders_table.c.order_code == payload.order_code,
                sqlalchemy.func.lower(orders_table.c.email) == payload.email,
            )
        ))
        if not row:
            raise HTTPException(404, "سفارشی با این کد پیگیری و ایمیل پیدا نشد.")
        quote = await database.fetch_one(
            quotes_table.select().where(quotes_table.c.order_code == payload.order_code)
        )
        payment = await database.fetch_one(payments_table.select().where(
            (payments_table.c.order_code == payload.order_code) &
            (payments_table.c.status == "paid")
        ).order_by(payments_table.c.created_at.desc()).limit(1))
        return {
            "order_code": row["order_code"],
            "project_title": row["project_title"],
            "status": row["status"],
            "created_at": row["created_at"].isoformat() if row["created_at"] else None,
            "quote_amount_toman": quote["amount_toman"] if quote else None,
            "quote_expires_at": quote["expires_at"].isoformat() if quote else None,
            "paid": bool(payment),
        }

    @router.get("/admin/orders")
    async def admin_list_orders(status: Optional[str] = None, discipline: Optional[str] = None,
                                q: Optional[str] = None, limit: int = 100, offset: int = 0,
                                admin: dict = Depends(get_admin_user)):
        query = orders_table.select().order_by(orders_table.c.created_at.desc()).limit(min(max(limit, 1), 200)).offset(max(offset, 0))
        conditions = []
        if status:
            if status not in ORDER_STATUSES:
                raise HTTPException(400, "Invalid status filter.")
            conditions.append(orders_table.c.status == status)
        if discipline:
            conditions.append(orders_table.c.discipline.ilike(f"%{discipline[:100]}%"))
        if q:
            term = f"%{q[:120]}%"
            conditions.append(sqlalchemy.or_(
                orders_table.c.order_code.ilike(term),
                orders_table.c.full_name.ilike(term),
                orders_table.c.email.ilike(term),
                orders_table.c.project_title.ilike(term),
            ))
        if conditions:
            query = query.where(sqlalchemy.and_(*conditions))
        rows = await database.fetch_all(query)
        result = []
        for row in rows:
            item = dict(row)
            for key in ("service_groups", "services", "deliverables"):
                try: item[key] = json.loads(item[key] or "[]")
                except Exception: item[key] = []
            quote = await database.fetch_one(quotes_table.select().where(quotes_table.c.order_code == item["order_code"]))
            item["quote"] = dict(quote) if quote else None
            if item["quote"]:
                item["quote"].pop("payment_token_hash", None)
            payment = await database.fetch_one(payments_table.select().where(
                payments_table.c.order_code == item["order_code"]
            ).order_by(payments_table.c.created_at.desc()).limit(1))
            item["payment"] = dict(payment) if payment else None
            result.append(item)
        return {"items": result, "count": len(result), "limit": min(max(limit, 1), 200), "offset": max(offset, 0)}

    @router.get("/admin/orders/{order_code}")
    async def admin_get_order(order_code: str, admin: dict = Depends(get_admin_user)):
        row = await database.fetch_one(orders_table.select().where(orders_table.c.order_code == order_code))
        if not row:
            raise HTTPException(404, "Order not found.")
        item = dict(row)
        for key in ("service_groups", "services", "deliverables"):
            try: item[key] = json.loads(item[key] or "[]")
            except Exception: item[key] = []
        quote = await database.fetch_one(quotes_table.select().where(quotes_table.c.order_code == order_code))
        payment = await database.fetch_all(payments_table.select().where(
            payments_table.c.order_code == order_code
        ).order_by(payments_table.c.created_at.desc()))
        item["quote"] = dict(quote) if quote else None
        if item["quote"]: item["quote"].pop("payment_token_hash", None)
        item["payments"] = [dict(p) for p in payment]
        return item

    @router.patch("/admin/orders/{order_code}/status")
    async def admin_update_status(order_code: str, payload: StatusUpdate,
                                  admin: dict = Depends(get_admin_user)):
        result = await database.execute(orders_table.update().where(
            orders_table.c.order_code == order_code
        ).values(status=payload.status))
        if not result:
            raise HTTPException(404, "Order not found.")
        return {"order_code": order_code, "status": payload.status}

    @router.post("/admin/orders/{order_code}/quote")
    async def admin_create_quote(order_code: str, payload: QuoteCreate,
                                 admin: dict = Depends(get_admin_user)):
        order = await database.fetch_one(orders_table.select().where(orders_table.c.order_code == order_code))
        if not order:
            raise HTTPException(404, "Order not found.")
        token = secrets.token_urlsafe(36)
        now = _utcnow()
        values = {
            "order_code": order_code,
            "amount_toman": payload.amount_toman,
            "note": payload.note.strip(),
            "payment_token_hash": _hash_token(token),
            "expires_at": now + timedelta(days=payload.valid_days),
            "created_at": now,
            "updated_at": now,
        }
        existing = await database.fetch_one(quotes_table.select().where(quotes_table.c.order_code == order_code))
        if existing:
            await database.execute(quotes_table.update().where(quotes_table.c.order_code == order_code).values(**values))
        else:
            await database.execute(quotes_table.insert().values(**values))
        await database.execute(orders_table.update().where(
            orders_table.c.order_code == order_code
        ).values(status="quoted"))
        base = os.getenv("APP_BASE_URL", "https://www.bioaiflow.ir").rstrip("/")
        payment_url = f"{base}/pay/{token}"
        safe_name = html_escape(order["full_name"])
        safe_note = html_escape(payload.note or "—")
        safe_title = html_escape(order["project_title"])
        quote_text = (
            f"سلام {order['full_name']}،\n\nبرای سفارش {order_code} پیش‌فاکتور صادر شد.\n"
            f"عنوان: {order['project_title']}\nمبلغ: {payload.amount_toman:,} تومان\n"
            f"توضیحات: {payload.note or '—'}\nاعتبار تا: {values['expires_at'].isoformat()}\n"
            f"لینک مشاهده پیش‌فاکتور و پرداخت: {payment_url}"
        )
        quote_html = (
            '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;line-height:2;color:#172033">'
            '<h2>پیش‌فاکتور سفارش شما</h2>'
            f'<p>سلام {safe_name}، برای سفارش <b dir="ltr">{order_code}</b> پیش‌فاکتور صادر شد.</p>'
            f'<p>عنوان پروژه: {safe_title}</p><p>مبلغ: <b>{payload.amount_toman:,} تومان</b></p>'
            f'<p>توضیحات: {safe_note}</p><p>اعتبار تا: {values["expires_at"].isoformat()}</p>'
            f'<p><a href="{payment_url}" style="display:inline-block;background:#0f766e;color:white;padding:12px 20px;border-radius:10px;text-decoration:none">مشاهده پیش‌فاکتور و پرداخت</a></p></div>'
        )
        email_sent = await _send_order_email(
            order["email"], f"پیش‌فاکتور سفارش {order_code} | BioAIFlow", quote_text, quote_html
        )
        return {
            "order_code": order_code,
            "amount_toman": payload.amount_toman,
            "expires_at": values["expires_at"].isoformat(),
            "payment_url": payment_url,
            "email_sent": email_sent,
            "message": "Quote saved. Customer email notification attempted.",
        }

    @router.get("/orders/payment/{token}")
    async def public_quote(token: str):
        quote = await database.fetch_one(quotes_table.select().where(
            quotes_table.c.payment_token_hash == _hash_token(token)
        ))
        if not quote:
            raise HTTPException(404, "Payment link not found.")
        expires = quote["expires_at"]
        if expires.tzinfo is None: expires = expires.replace(tzinfo=timezone.utc)
        if expires < _utcnow():
            raise HTTPException(410, "This quote has expired.")
        order = await database.fetch_one(orders_table.select().where(orders_table.c.order_code == quote["order_code"]))
        payment = await database.fetch_one(payments_table.select().where(
            (payments_table.c.order_code == quote["order_code"]) & (payments_table.c.status == "paid")
        ))
        return {
            "order_code": quote["order_code"],
            "project_title": order["project_title"] if order else "",
            "amount_toman": quote["amount_toman"],
            "note": quote["note"],
            "expires_at": expires.isoformat(),
            "paid": bool(payment),
            "gateway_enabled": bool(os.getenv("ZARINPAL_MERCHANT_ID")),
        }

    @router.post("/orders/payment/{token}/request")
    async def request_payment(token: str):
        merchant = os.getenv("ZARINPAL_MERCHANT_ID", "").strip()
        if not merchant:
            raise HTTPException(503, "درگاه پرداخت هنوز فعال نشده است؛ تنظیمات پذیرنده زرین‌پال تکمیل نشده است.")
        quote = await database.fetch_one(quotes_table.select().where(
            quotes_table.c.payment_token_hash == _hash_token(token)
        ))
        if not quote:
            raise HTTPException(404, "Payment link not found.")
        expires = quote["expires_at"]
        if expires.tzinfo is None: expires = expires.replace(tzinfo=timezone.utc)
        if expires < _utcnow():
            raise HTTPException(410, "Quote has expired.")
        already_paid = await database.fetch_one(payments_table.select().where(
            (payments_table.c.order_code == quote["order_code"]) & (payments_table.c.status == "paid")
        ))
        if already_paid:
            raise HTTPException(409, "This order has already been paid.")
        sandbox = os.getenv("ZARINPAL_SANDBOX", "false").lower() == "true"
        api_base = ZARINPAL_SANDBOX_API if sandbox else ZARINPAL_API
        callback = os.getenv("ZARINPAL_CALLBACK_URL", "").strip()
        if not callback:
            callback = os.getenv("BACKEND_PUBLIC_URL", "https://primer-ai.onrender.com").rstrip("/") + "/zarinpal/callback"
        order = await database.fetch_one(orders_table.select().where(orders_table.c.order_code == quote["order_code"]))
        body = {
            "merchant_id": merchant,
            "amount": int(quote["amount_toman"]) * 10,
            "callback_url": callback,
            "description": f"BioAIFlow research order {quote['order_code']}",
            "metadata": {"email": order["email"] if order else ""},
        }
        try:
            response = await asyncio.to_thread(requests.post, f"{api_base}/request.json", json=body, timeout=25)
            response.raise_for_status()
            payload = response.json()
        except Exception:
            raise HTTPException(502, "ارتباط با درگاه پرداخت برقرار نشد؛ بعداً دوباره تلاش کنید.")
        data = payload.get("data") or {}
        if data.get("code") not in (100, 101) or not data.get("authority"):
            errors = payload.get("errors") or {}
            raise HTTPException(502, f"درگاه درخواست پرداخت را نپذیرفت (code={data.get('code') or errors.get('code')}).")
        authority = data["authority"]
        now = _utcnow()
        await database.execute(payments_table.insert().values(
            order_code=quote["order_code"], authority=authority,
            amount_rial=int(quote["amount_toman"]) * 10, status="initiated",
            created_at=now, ref_id="", gateway_code=data.get("code")))
        await database.execute(orders_table.update().where(
            orders_table.c.order_code == quote["order_code"]
        ).values(status="awaiting_payment"))
        gateway_host = "https://sandbox.zarinpal.com/pg/StartPay/" if sandbox else "https://www.zarinpal.com/pg/StartPay/"
        return {"redirect_url": gateway_host + authority, "authority": authority}

    @router.get("/zarinpal/callback")
    async def zarinpal_callback(Authority: str, Status: str):
        payment = await database.fetch_one(payments_table.select().where(payments_table.c.authority == Authority))
        if not payment:
            return RedirectResponse("https://www.bioaiflow.ir/pay/result?status=invalid")
        base = os.getenv("APP_BASE_URL", "https://www.bioaiflow.ir").rstrip("/")
        if Status != "OK":
            await database.execute(payments_table.update().where(
                payments_table.c.authority == Authority
            ).values(status="cancelled"))
            await database.execute(orders_table.update().where(
                orders_table.c.order_code == payment["order_code"]
            ).values(status="quoted"))
            return RedirectResponse(f"{base}/pay/result?status=cancelled&order={payment['order_code']}")
        merchant = os.getenv("ZARINPAL_MERCHANT_ID", "").strip()
        sandbox = os.getenv("ZARINPAL_SANDBOX", "false").lower() == "true"
        api_base = ZARINPAL_SANDBOX_API if sandbox else ZARINPAL_API
        try:
            response = await asyncio.to_thread(requests.post, f"{api_base}/verify.json", json={
                "merchant_id": merchant, "amount": int(payment["amount_rial"]), "authority": Authority,
            }, timeout=25)
            response.raise_for_status()
            data = (response.json().get("data") or {})
        except Exception:
            return RedirectResponse(f"{base}/pay/result?status=verify_error&order={payment['order_code']}")
        code = data.get("code")
        if code in (100, 101):
            await database.execute(payments_table.update().where(
                payments_table.c.authority == Authority
            ).values(status="paid", ref_id=str(data.get("ref_id") or ""), gateway_code=code, verified_at=_utcnow()))
            await database.execute(orders_table.update().where(
                orders_table.c.order_code == payment["order_code"]
            ).values(status="paid"))
            return RedirectResponse(f"{base}/pay/result?status=paid&order={payment['order_code']}&ref={data.get('ref_id','')}")
        await database.execute(payments_table.update().where(
            payments_table.c.authority == Authority
        ).values(status="failed", gateway_code=code))
        await database.execute(orders_table.update().where(
            orders_table.c.order_code == payment["order_code"]
        ).values(status="quoted"))
        return RedirectResponse(f"{base}/pay/result?status=failed&order={payment['order_code']}")

    return router
