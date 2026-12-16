"""Research service orders, secure admin workflow, quotations and Zarinpal payments."""
import asyncio
import hashlib
import json
import logging
import os
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import List, Optional

import requests
import sqlalchemy
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field, validator


ALLOWED_SERVICE_GROUPS = {
    "pharma", "statistics", "bioinformatics", "omics", "experimental_data",
    "study_design", "design", "scientific_visualization", "gene", "crispr", "docking", "lab", "publication",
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


def _utcnow():
    return datetime.now(timezone.utc)


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()



async def _notify_telegram_new_order(order: dict) -> str:
    """Send a public-safe alert and, when configured, a full receipt to a separate private admin chat."""
    bot_token = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
    public_chat_id = os.getenv("TELEGRAM_CHAT_ID", "").strip()
    admin_chat_id = os.getenv("TELEGRAM_ADMIN_CHAT_ID", "").strip()
    if not bot_token or not (public_chat_id or admin_chat_id):
        return "not_configured"

    def clean(value, limit=500):
        value = re.sub(r"\s+", " ", str(value or "")).strip()
        return value[:limit] if value else "—"

    def list_value(value):
        if isinstance(value, str):
            try:
                decoded = json.loads(value)
                return decoded if isinstance(decoded, list) else []
            except (TypeError, ValueError):
                return []
        return value if isinstance(value, list) else []

    group_names = {
        "pharma": "هوشمندی و خدمات تخصصی شرکت‌های دارویی",
        "gene": "بیان ژن و ژنومیکس",
        "crispr": "CRISPR و مهندسی ژنوم",
        "docking": "داکینگ مولکولی و شبیه‌سازی",
        "bioinformatics": "بیوانفورماتیک",
        "omics": "Multi-omics",
        "statistics": "آمار زیستی و متاآنالیز",
        "lab": "داده‌های آزمایشگاهی",
        "design": "طراحی مطالعه",
        "publication": "خروجی مقاله و گزارش علمی",
        "experimental_data": "داده‌های آزمایشگاهی",
        "study_design": "طراحی مطالعه",
        "scientific_visualization": "تصویرسازی علمی",
    }
    deadline_names = {
        "flexible": "شناور / قابل مذاکره", "1_week": "حداکثر یک هفته",
        "2_weeks": "حداکثر دو هفته", "1_month": "حداکثر یک ماه", "urgent": "فوری؛ نیازمند بررسی",
    }
    budget_names = {
        "to_be_discussed": "پس از بررسی اعلام شود", "under_5m": "کمتر از ۵ میلیون تومان",
        "5m_15m": "۵ تا ۱۵ میلیون تومان", "15m_40m": "۱۵ تا ۴۰ میلیون تومان",
        "over_40m": "بیش از ۴۰ میلیون تومان",
    }
    groups = list_value(order.get("service_groups"))
    services = list_value(order.get("services"))
    outputs = list_value(order.get("deliverables"))
    group_text = ", ".join(group_names.get(str(x), str(x)) for x in groups) or "—"
    created = order.get("created_at")
    created_text = created.strftime("%Y-%m-%d %H:%M UTC") if hasattr(created, "strftime") else clean(created, 40)

    # The configured public channel must never receive customer identity, private project notes,
    # project/file links, or other free-text research details.
    public_sections = [
        "🧬 BioAIFlow | سفارش پژوهشی جدید",
        "━━━━━━━━━━━━━━━━━━",
        f"🆔 کد پیگیری: {clean(order.get('order_code'), 30)}",
        f"📅 زمان ثبت: {created_text}",
        f"🧪 حوزه‌های خدمات: {group_text}",
        "🔒 اطلاعات متقاضی، شرح پروژه، خدمات انتخابی، خروجی‌ها، بودجه و لینک فایل‌ها در این کانال منتشر نمی‌شوند.",
        "",
        "💳 وضعیت مالی: ثبت‌شده؛ بدون دریافت وجه",
        "⏳ وضعیت سفارش: در انتظار بررسی تخصصی",
        "جزئیات فقط از مسیر پنل امن مدیریت و گفت‌وگوی خصوصی مدیران قابل مشاهده است.",
    ]
    public_message = "\n".join(public_sections)

    # Full customer and research details are sent only to a distinct, explicitly configured private chat.
    private_sections = [
        "🔒 BioAIFlow | رسید کامل سفارش (ویژه مدیران)",
        "━━━━━━━━━━━━━━━━━━",
        f"🆔 کد پیگیری: {clean(order.get('order_code'), 30)}",
        f"📅 زمان ثبت: {created_text}",
        "",
        "👤 اطلاعات متقاضی",
        f"نام: {clean(order.get('full_name'), 120)}",
        f"ایمیل: {clean(order.get('email'), 254)}",
        f"تماس: {clean(order.get('phone'), 40)}",
        f"دانشگاه / سازمان: {clean(order.get('institution'), 180)}",
        "",
        "🔬 مشخصات پروژه",
        f"عنوان: {clean(order.get('project_title'), 220)}",
        f"رشته / حوزه: {clean(order.get('discipline'), 120)}",
        f"حوزه‌های خدمات: {group_text}",
        "خدمات انتخابی:",
        *[f"  • {clean(item, 180)}" for item in services[:30]],
        f"نوع داده: {clean(order.get('data_type'), 120)}",
        f"حجم نمونه / گروه‌ها: {clean(order.get('sample_size'), 80)}",
        f"روش / نرم‌افزار: {clean(order.get('methods_software'), 500)}",
        "",
        "📝 شرح پروژه",
        clean(order.get("project_summary"), 900),
        "",
        "📦 خروجی‌های درخواستی",
        *[f"  • {clean(item, 140)}" for item in outputs[:12]],
        f"زمان‌بندی: {deadline_names.get(order.get('deadline'), '—')}",
        f"بودجه اعلامی: {budget_names.get(order.get('budget_range'), '—')}",
        f"مجله هدف: {clean(order.get('target_journal'), 180)}",
        f"لینک فایل‌ها: {clean(order.get('file_link'), 500)}",
        f"توضیحات تکمیلی: {clean(order.get('additional_notes'), 500)}",
        "",
        "💳 وضعیت مالی: ثبت‌شده؛ بدون دریافت وجه",
        "⏳ وضعیت سفارش: در انتظار بررسی تخصصی",
        "━━━━━━━━━━━━━━━━━━",
        "این اعلان به معنی تأیید امکان اجرا یا دریافت وجه نیست.",
    ]
    private_message = "\n".join(private_sections)

    def _send(chat_id, message):
        response = requests.post(
            f"https://api.telegram.org/bot{bot_token}/sendMessage",
            json={"chat_id": chat_id, "text": message, "disable_web_page_preview": True},
            timeout=10,
        )
        try:
            payload = response.json()
        except ValueError:
            payload = {}
        if not response.ok or not payload.get("ok"):
            description = str(payload.get("description") or "Telegram rejected the request")[:200]
            raise RuntimeError(f"Telegram API error (HTTP {response.status_code}): {description}")

    try:
        if public_chat_id:
            await asyncio.to_thread(_send, public_chat_id, public_message[:3900])
        if admin_chat_id and admin_chat_id != public_chat_id:
            if len(private_message) > 3900:
                private_message = private_message[:3880].rsplit("\n", 1)[0] + "\n… (جزئیات کامل در پنل مدیریت)"
            await asyncio.to_thread(_send, admin_chat_id, private_message)
        return "sent" if admin_chat_id and admin_chat_id != public_chat_id else "sent_public_only"
    except RuntimeError as exc:
        logging.getLogger(__name__).error(
            "Telegram notification failed for order %s: %s",
            clean(order.get("order_code"), 30), str(exc)
        )
        return "failed"
    except Exception as exc:
        logging.getLogger(__name__).error(
            "Telegram notification failed for order %s (error_type=%s)",
            clean(order.get("order_code"), 30), type(exc).__name__
        )
        return "failed"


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

    tracking_tokens_table = sqlalchemy.Table(
        "research_order_tracking_tokens", metadata,
        sqlalchemy.Column("token_hash", sqlalchemy.String(64), primary_key=True),
        sqlalchemy.Column("order_code", sqlalchemy.String(20), nullable=False, index=True),
        sqlalchemy.Column("expires_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    tracking_tokens_table.create(engine, checkfirst=True)

    order_files_table = sqlalchemy.Table(
        "research_order_files", metadata,
        sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("order_code", sqlalchemy.String(20), nullable=True, index=True),
        sqlalchemy.Column("token_hash", sqlalchemy.String(64), nullable=False, unique=True),
        sqlalchemy.Column("object_key", sqlalchemy.String(500), nullable=False, unique=True),
        sqlalchemy.Column("file_name", sqlalchemy.String(255), nullable=False),
        sqlalchemy.Column("content_type", sqlalchemy.String(120), nullable=False),
        sqlalchemy.Column("file_size", sqlalchemy.BigInteger, nullable=False),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    order_files_table.create(engine, checkfirst=True)

    def r2_client():
        account_id = os.getenv("R2_ACCOUNT_ID", "").strip()
        access_key = os.getenv("R2_ACCESS_KEY_ID", "").strip()
        secret_key = os.getenv("R2_SECRET_ACCESS_KEY", "").strip()
        bucket = os.getenv("R2_BUCKET_NAME", "").strip()
        if not all((account_id, access_key, secret_key, bucket)):
            raise HTTPException(status_code=503, detail="بارگذاری فایل هنوز روی سرور فعال نشده است.")
        import boto3
        from botocore.config import Config
        return boto3.client(
            "s3",
            endpoint_url=os.getenv("R2_ENDPOINT_URL", "https://%s.r2.cloudflarestorage.com" % account_id).strip(),
            aws_access_key_id=access_key,
            aws_secret_access_key=secret_key,
            region_name="auto",
            config=Config(signature_version="s3v4"),
        ), bucket

    class OrderUploadPresign(BaseModel):
        file_name: str = Field(min_length=1, max_length=255)
        content_type: str = Field(min_length=3, max_length=120)
        file_size: int = Field(gt=0, le=250 * 1024 * 1024)

        @validator("file_name")
        def safe_file_name(cls, value):
            value = value.replace(chr(92), "/").split("/")[-1].strip()
            value = re.sub(r"[^a-zA-Z0-9._() آ-یءئؤإأًٌٍَُِّْ-]+", "_", value)
            if not value or value in {".", ".."}:
                raise ValueError("Invalid file name.")
            allowed_extensions = {
                ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".csv", ".tsv", ".txt",
                ".zip", ".gz", ".fastq", ".fq", ".fasta", ".fa", ".vcf", ".bam",
                ".bai", ".sam", ".cram", ".bed", ".gtf", ".gff", ".rds", ".rdata",
                ".h5", ".h5ad", ".mtx", ".json", ".xml", ".png", ".jpg", ".jpeg",
            }
            if os.path.splitext(value)[1].lower() not in allowed_extensions:
                raise ValueError("پسوند این فایل پشتیبانی نمی‌شود.")
            return value[:255]

        @validator("content_type")
        def allowed_content_type(cls, value):
            allowed = {
                "application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                "application/msword", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "application/vnd.ms-excel", "text/csv", "text/plain", "text/tab-separated-values",
                "application/zip", "application/gzip", "application/x-gzip",
                "image/png", "image/jpeg", "application/octet-stream",
            }
            value = value.lower().split(";")[0].strip()
            if value not in allowed:
                raise ValueError("این نوع فایل پشتیبانی نمی‌شود.")
            return value

    class OrderCreate(BaseModel):
        full_name: str = Field(min_length=2, max_length=120)
        email: str = Field(min_length=5, max_length=254)
        phone: str = Field("", max_length=40)
        institution: str = Field("", max_length=180)
        project_title: str = Field(min_length=3, max_length=220)
        discipline: str = Field("", max_length=120)
        service_groups: List[str] = Field(min_items=1, max_items=12)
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
        upload_tokens: List[str] = Field(default_factory=list, max_items=5)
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
        def valid_groups(cls, value):
            if any(item not in ALLOWED_SERVICE_GROUPS for item in value):
                raise ValueError("Invalid service group.")
            return list(dict.fromkeys(value))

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


    @router.post("/orders/uploads/presign")
    @limiter.limit("10/hour")
    async def presign_order_upload(request: Request, payload: OrderUploadPresign):
        client, bucket = r2_client()
        upload_token = secrets.token_urlsafe(32)
        object_key = "order-intake/" + secrets.token_hex(24)
        try:
            post = await asyncio.to_thread(
                client.generate_presigned_post,
                Bucket=bucket,
                Key=object_key,
                Fields={"Content-Type": payload.content_type},
                Conditions=[
                    {"Content-Type": payload.content_type},
                    ["content-length-range", 1, 250 * 1024 * 1024],
                ],
                ExpiresIn=600,
            )
        except Exception as exc:
            logging.getLogger(__name__).error("R2 presign failed (%s)", type(exc).__name__)
            raise HTTPException(status_code=503, detail="ساخت لینک بارگذاری امن ناموفق بود.")
        await database.execute(order_files_table.insert().values(
            order_code=None, token_hash=_hash_token(upload_token), object_key=object_key,
            file_name=payload.file_name, content_type=payload.content_type,
            file_size=payload.file_size, created_at=_utcnow(),
        ))
        return {"upload_token": upload_token, "upload_url": post["url"], "fields": post["fields"]}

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

        upload_rows = []
        if payload.upload_tokens:
            if len(set(payload.upload_tokens)) != len(payload.upload_tokens):
                raise HTTPException(status_code=400, detail="شناسه فایل تکراری است.")
            for token in payload.upload_tokens:
                upload_row = await database.fetch_one(order_files_table.select().where(
                    (order_files_table.c.token_hash == _hash_token(token)) &
                    (order_files_table.c.order_code.is_(None))
                ))
                if not upload_row:
                    raise HTTPException(status_code=400, detail="یکی از فایل‌ها معتبر نیست یا قبلاً استفاده شده است.")
                upload_rows.append(upload_row)
            client, bucket = r2_client()
            for upload_row in upload_rows:
                try:
                    head = await asyncio.to_thread(client.head_object, Bucket=bucket, Key=upload_row["object_key"])
                except Exception:
                    raise HTTPException(status_code=400, detail="بارگذاری یکی از فایل‌ها کامل نشده است.")
                if int(head.get("ContentLength", 0)) != int(upload_row["file_size"]):
                    raise HTTPException(status_code=400, detail="اندازه یکی از فایل‌ها با اطلاعات ارسالی مطابقت ندارد.")
                if str(head.get("ContentType", "")).split(";")[0].strip().lower() != upload_row["content_type"]:
                    raise HTTPException(status_code=400, detail="نوع یکی از فایل‌ها معتبر نیست.")
        code = "BF-" + secrets.token_hex(5).upper()
        values = payload.dict(exclude={"website", "upload_tokens"})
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
        for upload_row in upload_rows:
            await database.execute(order_files_table.update().where(
                order_files_table.c.id == upload_row["id"]
            ).values(order_code=code))
        tracking_token = secrets.token_urlsafe(32)
        tracking_now = _utcnow()
        await database.execute(tracking_tokens_table.insert().values(
            token_hash=_hash_token(tracking_token),
            order_code=code,
            expires_at=tracking_now + timedelta(days=90),
            created_at=tracking_now,
        ))
        notification_order = dict(values)
        notification_order["order_code"] = code
        notification_status = await _notify_telegram_new_order(notification_order)
        logging.getLogger(__name__).info(
            "Telegram notification status=%s for order %s", notification_status, code
        )
        return {"status": "received", "order_code": code,
                "tracking_token": tracking_token,
                "notification_status": notification_status,
                "message": "Your request has been recorded. No payment has been taken."}

    @router.get("/orders/track/{token}")
    async def track_order(token: str):
        token_hash = _hash_token(token)
        access = await database.fetch_one(tracking_tokens_table.select().where(
            tracking_tokens_table.c.token_hash == token_hash
        ))
        if not access:
            raise HTTPException(status_code=404, detail="Tracking link is invalid.")
        expires = access["expires_at"]
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if expires < _utcnow():
            raise HTTPException(status_code=410, detail="This tracking link has expired.")
        order = await database.fetch_one(orders_table.select().where(
            orders_table.c.order_code == access["order_code"]
        ))
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")
        quote = await database.fetch_one(quotes_table.select().where(
            quotes_table.c.order_code == access["order_code"]
        ))
        paid = await database.fetch_one(payments_table.select().where(
            (payments_table.c.order_code == access["order_code"]) &
            (payments_table.c.status == "paid")
        ))
        return {
            "order_code": order["order_code"],
            "project_title": order["project_title"],
            "status": order["status"],
            "created_at": order["created_at"].isoformat() if order["created_at"] else None,
            "quote": ({
                "amount_toman": quote["amount_toman"],
                "note": quote["note"],
                "expires_at": quote["expires_at"].isoformat() if quote["expires_at"] else None,
            } if quote else None),
            "paid": bool(paid),
            "tracking_expires_at": expires.isoformat(),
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
        file_rows = await database.fetch_all(order_files_table.select().where(
            order_files_table.c.order_code == order_code
        ).order_by(order_files_table.c.created_at.asc()))
        client, bucket = r2_client() if file_rows else (None, None)
        files = []
        for file_row in file_rows:
            try:
                download_url = await asyncio.to_thread(
                    client.generate_presigned_url, "get_object",
                    Params={"Bucket": bucket, "Key": file_row["object_key"]}, ExpiresIn=300,
                )
            except Exception:
                download_url = None
            files.append({
                "id": file_row["id"], "file_name": file_row["file_name"],
                "content_type": file_row["content_type"], "file_size": file_row["file_size"],
                "download_url": download_url,
            })
        item["files"] = files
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
        return {
            "order_code": order_code,
            "amount_toman": payload.amount_toman,
            "expires_at": values["expires_at"].isoformat(),
            "payment_url": f"{base}/pay/{token}",
            "message": "Quote saved. Share the private payment link with the customer.",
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
