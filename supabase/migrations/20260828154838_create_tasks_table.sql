/*
# Create tasks table for NEXA assistant

## Purpose
This table is the single source of truth for work tasks used by both the NEXA AI assistant and the Work Dashboard. It is a single-tenant table (no auth) — the app has no sign-in screen, so anon + authenticated roles both get full CRUD access.

## New Table: tasks
- id (uuid, primary key)
- organization (text) — "Aspire Systems" or "Venus"
- category (text) — work category
- task_item (text) — the task / work item name
- client_product (text) — associated client or product
- status (text) — Not Started, In Progress, Waiting, Blocked, Pending Review, Completed
- priority (text) — Low, Medium, High, Critical
- deadline (date) — due date
- progress (integer) — 0 to 100
- notes (text) — free-form notes
- last_updated (timestamptz) — last modification timestamp
- created_at (timestamptz) — creation timestamp

## Security
- RLS enabled on tasks.
- Full CRUD for anon + authenticated (intentionally shared single-tenant data).

## Seed Data
Six initial work tasks across Aspire Systems and Venus.
*/

CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization text NOT NULL DEFAULT 'Aspire Systems',
  category text NOT NULL DEFAULT '',
  task_item text NOT NULL,
  client_product text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Not Started',
  priority text NOT NULL DEFAULT 'Medium',
  deadline date,
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  notes text NOT NULL DEFAULT '',
  last_updated timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_tasks" ON tasks;
CREATE POLICY "anon_select_tasks" ON tasks FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_tasks" ON tasks;
CREATE POLICY "anon_insert_tasks" ON tasks FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_tasks" ON tasks;
CREATE POLICY "anon_update_tasks" ON tasks FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_tasks" ON tasks;
CREATE POLICY "anon_delete_tasks" ON tasks FOR DELETE
  TO anon, authenticated USING (true);

-- Seed data: 6 existing work tasks
INSERT INTO tasks (organization, category, task_item, client_product, status, priority, deadline, progress, notes, last_updated) VALUES
('Aspire Systems', 'Development', 'Dashboard Upgrade', 'Aspire Portal', 'In Progress', 'High', '2026-09-05', 65, 'Redesigning the analytics dashboard with real-time charts. Backend API integration in progress.', '2026-08-26'),
('Aspire Systems', 'Testing', 'API Security Audit', 'Aspire Core API', 'Blocked', 'Critical', '2026-08-30', 30, 'Blocked due to missing access credentials from the security team. Waiting on IAM policy review.', '2026-08-24'),
('Aspire Systems', 'Deployment', 'Cloud Migration Phase 2', 'Aspire Cloud Infra', 'In Progress', 'High', '2026-09-15', 45, 'Migrating remaining microservices to AWS. Database migration script needs optimization.', '2026-08-25'),
('Venus', 'Design', 'Mobile App Redesign', 'Venus Mobile', 'Pending Review', 'Medium', '2026-09-01', 90, 'New UI design completed and submitted for stakeholder review. Awaiting feedback from product team.', '2026-08-27'),
('Venus', 'Development', 'Payment Gateway Integration', 'Venus Checkout', 'Not Started', 'High', '2026-09-20', 0, 'Integration with Stripe and PayPal gateways. Awaiting vendor API keys from finance.', '2026-08-20'),
('Venus', 'Support', 'Customer Portal Bug Fixes', 'Venus Support Portal', 'Waiting', 'Medium', '2026-09-10', 25, 'Waiting on QA team to reproduce intermittent login issue. Three bug reports pending.', '2026-08-22')
ON CONFLICT DO NOTHING;
