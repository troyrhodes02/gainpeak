-- Launch readiness (GAIN-383): the audit kind for the owner's named-account
-- deletion of an account whose age check recorded under 13.
-- HAND-WRITTEN, reviewed. Sorts after a1 ('a1' < 'a2').
--
-- Additive only: one enum value. No table, column, constraint or data
-- changes. The entry it allows holds the owner's id, this kind, the deleted
-- account's former id and the time (no name, no email), like every other
-- admin audit entry; admin_audit_entries has no foreign keys, so it outlives
-- the account it names.
-- Applied to production only by a human, from the runbook, after a backup.
-- ASCII only: the embedded test Postgres runs in WIN1252.

ALTER TYPE "AdminAuditAction" ADD VALUE IF NOT EXISTS 'account_deleted_under_13';
