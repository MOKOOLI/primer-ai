"""Research service-order intake for BioAIFlow.

Orders are stored in the configured persistent database. No payment is initiated here.
"""
import json
import re
import uuid
from datetime import datetime, timezone
from typing import List, Optional

import sqlalchemy
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field, validator


ALLOWED_SERVICE_GROUPS = {
    "statistics", "bioinformatics", "omics", "experimental_data",
    "study_design", "scientific_visualization", "gene", "crispr", "docking", "lab", "publication",
}
ALLOWED_DEADLINES = {"flexible", "1_week", "2_weeks", "1_month", "urgent"}
ALLOWED_BUDGETS = {"to_be_discussed", "under_5m", "5m_15m", "15m_40m", "over_40m"}


def create_orders_router(database, metadata, engine, limiter, get_optional_user):
    orders_table = sqlalchemy.Table(
        "research_service_orders",
        metadata,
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
    # main.py creates its initial metadata before this optional router is registered.
    orders_table.create(engine, checkfirst=True)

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
        website: str = Field("", max_length=200)  # honeypot

        @validator("email")
        def valid_email(cls, value):
            value = value.strip().lower()
            if not re.fullmatch(r"[^@\\s]+@[^@\\s]+\\.[^@\\s]+", value):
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

    router = APIRouter(tags=["research-orders"])

    @router.post("/orders")
    @limiter.limit("5/hour")
    async def create_order(
        request: Request,
        payload: OrderCreate,
        user: Optional[dict] = Depends(get_optional_user),
    ):
        if payload.website.strip():
            # Return a neutral success response to avoid exposing spam checks.
            return {"status": "received", "order_code": "BF-" + uuid.uuid4().hex[:8].upper()}
        if not payload.consent:
            raise HTTPException(status_code=400, detail="Consent is required.")
        if not payload.project_summary.strip():
            raise HTTPException(status_code=400, detail="Project summary is required.")
        if payload.file_link and not re.match(r"^https://", payload.file_link.strip(), re.I):
            raise HTTPException(status_code=400, detail="File links must use HTTPS.")
        code = "BF-" + uuid.uuid4().hex[:10].upper()
        values = payload.dict(exclude={"website"})
        values.update({
            "order_code": code,
            "user_id": user.get("id") if user else None,
            "service_groups": json.dumps(values["service_groups"], ensure_ascii=False),
            "services": json.dumps(values["services"], ensure_ascii=False),
            "deliverables": json.dumps(values["deliverables"], ensure_ascii=False),
            "created_at": datetime.now(timezone.utc),
            "status": "received",
        })
        values["full_name"] = values["full_name"].strip()
        values["project_title"] = values["project_title"].strip()
        values["project_summary"] = values["project_summary"].strip()
        await database.execute(orders_table.insert().values(**values))
        return {
            "status": "received",
            "order_code": code,
            "message": "Your request has been recorded for review. No payment has been taken.",
        }

    return router
