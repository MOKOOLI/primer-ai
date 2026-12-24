"""Schema-only Research Core table declarations.

No API imports, environment access, Engine creation, connections, or DDL.
"""
from __future__ import annotations

import sqlalchemy

def define_research_core_tables(metadata: sqlalchemy.MetaData) -> dict[str, sqlalchemy.Table]:
    """Attach additive Research Core tables to the application's existing metadata."""
    artifacts = sqlalchemy.Table(
        "research_artifacts_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("artifact_type", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("title", sqlalchemy.String(200), nullable=False),
        sqlalchemy.Column("external_ref", sqlalchemy.String(255), nullable=False, default=""),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    versions = sqlalchemy.Table(
        "research_artifact_versions_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("artifact_id", sqlalchemy.String(36), index=True, nullable=False),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("version_number", sqlalchemy.Integer, nullable=False),
        sqlalchemy.Column("metadata_json", sqlalchemy.Text, nullable=False),
        sqlalchemy.Column("content_hash", sqlalchemy.String(64), nullable=False),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("created_by", sqlalchemy.Integer, nullable=False),
        sqlalchemy.UniqueConstraint("artifact_id", "version_number", name="uq_research_artifact_version"),
    )
    lineage = sqlalchemy.Table(
        "research_lineage_edges_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("source_artifact_id", sqlalchemy.String(36), nullable=False),
        sqlalchemy.Column("target_artifact_id", sqlalchemy.String(36), nullable=False),
        sqlalchemy.Column("relationship", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.UniqueConstraint("project_id", "source_artifact_id", "target_artifact_id", "relationship",
                                    name="uq_research_lineage_edge"),
    )
    lifecycle = sqlalchemy.Table(
        "research_project_lifecycle_v1", metadata,
        sqlalchemy.Column("project_id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("status", sqlalchemy.String(16), nullable=False, default="draft"),
        sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("updated_by", sqlalchemy.Integer, nullable=False),
    )
    audit = sqlalchemy.Table(
        "research_audit_events_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("action", sqlalchemy.String(48), nullable=False),
        sqlalchemy.Column("target_type", sqlalchemy.String(32), nullable=False),
        sqlalchemy.Column("target_id", sqlalchemy.String(64), nullable=False),
        sqlalchemy.Column("details_json", sqlalchemy.Text, nullable=False, default="{}"),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    reviews = sqlalchemy.Table(
        "research_review_cycles_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("title", sqlalchemy.String(200), nullable=False),
        sqlalchemy.Column("scope", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("status", sqlalchemy.String(24), nullable=False, default="open"),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    review_events = sqlalchemy.Table(
        "research_review_events_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("review_id", sqlalchemy.String(36), index=True, nullable=False),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("event_type", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("content", sqlalchemy.Text, nullable=False),
        sqlalchemy.Column("section_ref", sqlalchemy.String(200), nullable=False, default=""),
        sqlalchemy.Column("severity", sqlalchemy.String(12), nullable=False, default=""),
        sqlalchemy.Column("status_after", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("created_by", sqlalchemy.Integer, nullable=False),
    )
    milestones = sqlalchemy.Table(
        "research_project_milestones_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("title", sqlalchemy.String(200), nullable=False),
        sqlalchemy.Column("description", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("due_date", sqlalchemy.String(10), nullable=False, default=""),
        sqlalchemy.Column("status", sqlalchemy.String(24), nullable=False, default="planned"),
        sqlalchemy.Column("position", sqlalchemy.Integer, nullable=False, default=0),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    tasks = sqlalchemy.Table(
        "research_project_tasks_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("milestone_id", sqlalchemy.String(36), index=True, nullable=True),
        sqlalchemy.Column("title", sqlalchemy.String(200), nullable=False),
        sqlalchemy.Column("description", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("status", sqlalchemy.String(24), nullable=False, default="todo"),
        sqlalchemy.Column("priority", sqlalchemy.String(12), nullable=False, default="normal"),
        sqlalchemy.Column("due_date", sqlalchemy.String(10), nullable=False, default=""),
        sqlalchemy.Column("position", sqlalchemy.Integer, nullable=False, default=0),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    claims = sqlalchemy.Table(
        "research_project_claims_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("claim_text", sqlalchemy.Text, nullable=False),
        sqlalchemy.Column("claim_type", sqlalchemy.String(40), nullable=False, default="general"),
        sqlalchemy.Column("status", sqlalchemy.String(24), nullable=False, default="draft"),
        sqlalchemy.Column("section_ref", sqlalchemy.String(200), nullable=False, default=""),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    claim_evidence = sqlalchemy.Table(
        "research_claim_evidence_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("claim_id", sqlalchemy.String(36), index=True, nullable=False),
        sqlalchemy.Column("artifact_id", sqlalchemy.String(36), index=True, nullable=False),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("relationship", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("notes", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.UniqueConstraint("claim_id", "artifact_id", "relationship",
                                    name="uq_research_claim_evidence"),
    )
    deviations = sqlalchemy.Table(
        "research_quality_deviations_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("title", sqlalchemy.String(200), nullable=False),
        sqlalchemy.Column("category", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("severity", sqlalchemy.String(12), nullable=False),
        sqlalchemy.Column("description", sqlalchemy.Text, nullable=False),
        sqlalchemy.Column("impact", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("root_cause", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("corrective_action", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("status", sqlalchemy.String(24), nullable=False, default="open"),
        sqlalchemy.Column("owner_label", sqlalchemy.String(120), nullable=False, default=""),
        sqlalchemy.Column("due_date", sqlalchemy.String(10), nullable=False, default=""),
        sqlalchemy.Column("artifact_id", sqlalchemy.String(36), nullable=True),
        sqlalchemy.Column("claim_id", sqlalchemy.String(36), nullable=True),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    return {"artifacts": artifacts, "versions": versions, "lineage": lineage, "audit": audit,
            "lifecycle": lifecycle, "reviews": reviews, "review_events": review_events,
            "tasks": tasks, "milestones": milestones, "claims": claims, "claim_evidence": claim_evidence, "deviations": deviations}
