"""SQLAlchemy table definitions for the Pharma research module.

Table names (including _v1 / _v2 suffixes) are stable for existing deployments.
Do not rename without a migration plan.
"""
from __future__ import annotations

import sqlalchemy


from db_schema.pharma import define_pharma_tables
