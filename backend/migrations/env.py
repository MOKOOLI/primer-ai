"""Alembic environment for BioAIFlow's aggregate schema registry.

Use DATABASE_URL from an explicitly selected environment. This file never
loads production secrets from Render/Neon or runs migrations on application
startup; Alembic commands are an operator-controlled workflow.
"""
from __future__ import annotations

import logging.config
import os

from alembic import context
import sqlalchemy as sa
from sqlalchemy import pool

from db_schema.registry import metadata as target_metadata

config = context.config
if config.config_file_name is not None:
    logging.config.fileConfig(config.config_file_name)


def database_url() -> str:
    url = os.getenv("DATABASE_URL") or config.get_main_option("sqlalchemy.url")
    if not url:
        raise RuntimeError("Set DATABASE_URL explicitly before running Alembic.")
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)
    return url


def include_object(object_, name, type_, reflected, compare_to):
    # The legacy bootstrap runner owns this ledger; Alembic has its own
    # alembic_version table. Do not propose dropping the existing ledger.
    if type_ == "table" and name == "schema_migrations":
        return False
    return True


def run_migrations_offline() -> None:
    context.configure(
        url=database_url(),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
        compare_server_default=True,
        include_object=include_object,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = sa.create_engine(database_url(), poolclass=pool.NullPool)
    try:
        with connectable.connect() as connection:
            context.configure(
                connection=connection,
                target_metadata=target_metadata,
                compare_type=True,
                compare_server_default=True,
                include_object=include_object,
            )
            with context.begin_transaction():
                context.run_migrations()
    finally:
        connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
