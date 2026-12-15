# DevMind AI — Database Design (`PostgreSQL`)

> **ভিত্তি:** [Architecture.md](file:///d:/DevMind%20AI/Architecture.md) এবং [Prd.md](file:///d:/DevMind%20AI/Prd.md)

---

## ১. Database Stack ও মূল নীতি

- **Database:** PostgreSQL 16+
- **Extensions:** `pgvector` (Semantic Search & Memory Embeddings), `pgcrypto` / `uuid-ossp` (UUID Generation)
- **Flexible Data:** `JSONB` (Agent Input/Output, Tool Call Payload, Trace, Policy Config)
- **ORM:** Prisma অথবা Drizzle ORM (End-to-end TypeScript Type Safety)
- **Multi-tenancy:** প্রতিটি প্রধান টেবিলে `organization_id` থাকবে।
- **ACID Transactions:** Workflow State আপডেট, Approval এবং Audit Log একই Transaction-এ সেভ হবে।

---

## ২. Entity Relationship Diagram (Core)

```mermaid
erDiagram
    organizations ||--o{ users : has
    organizations ||--o{ projects : owns
    projects ||--o{ repositories : connects
    projects ||--o{ tasks : contains
    tasks ||--o{ acceptance_criteria : defines
    tasks ||--o{ workflows : runs
    workflows ||--o{ agent_steps : executes
    workflows ||--o{ code_changes : produces
    workflows ||--o{ test_runs : verifies
    workflows ||--o{ approvals : requires
    workflows ||--o{ deployments : triggers
    projects ||--o{ memories : stores
    workflows ||--o{ traces : logs
    workflows ||--o{ model_usage : tracks
```

---

## ৩. টেবিলগুলোর বিস্তারিত ডিজাইন

### ৩.১ Identity & Multi-tenancy

| টেবিল | মূল কলামসমূহ | কাজ |
|---|---|---|
| `organizations` | `id` (UUID PK), `name`, `slug`, `plan`, `created_at` | Multi-tenant অর্গানাইজেশন |
| `users` | `id` (UUID PK), `organization_id` (FK), `email` (Unique), `password_hash`, `role_id` (FK), `created_at` | ব্যবহারকারী ও Auth |
| `roles` | `id` (UUID PK), `organization_id` (FK), `name`, `permissions` (JSONB) | RBAC ও Permission |

### ৩.২ Project & Task Management

| টেবিল | মূল কলামসমূহ | কাজ |
|---|---|---|
| `projects` | `id` (UUID PK), `organization_id` (FK), `name`, `autonomy_level` (0/1/2), `cost_limit_usd`, `created_at` | প্রজেক্ট ও Autonomy সেটিংস |
| `repositories` | `id` (UUID PK), `project_id` (FK), `provider` (github/gitlab), `repo_url`, `default_branch`, `created_at` | কানেক্টেড Git রিপোজিটরি |
| `tasks` | `id` (UUID PK), `organization_id` (FK), `project_id` (FK), `title`, `requirement`, `status`, `branch_name`, `created_at` | ব্যবহারকারীর দেওয়া টাস্ক |
| `acceptance_criteria` | `id` (UUID PK), `task_id` (FK), `description`, `is_met` (Boolean) | Clarifier Agent-এর তৈরি Criteria |

### ৩.৩ Execution & Durable Workflow

| টেবিল | মূল কলামসমূহ | কাজ |
|---|---|---|
| `workflows` | `id` (UUID PK), `task_id` (FK), `organization_id` (FK), `current_state`, `status` (running/paused/completed/failed), `retry_count`, `total_cost_usd`, `updated_at` | Durable State Machine |
| `agent_steps` | `id` (UUID PK), `workflow_id` (FK), `agent_role`, `input` (JSONB), `output` (JSONB), `tool_calls` (JSONB), `status`, `duration_ms`, `created_at` | প্রতিটি Agent-এর ধাপ |
| `code_changes` | `id` (UUID PK), `workflow_id` (FK), `file_path`, `diff`, `commit_hash`, `pr_url`, `created_at` | কোড পরিবর্তন ও PR |
| `test_runs` | `id` (UUID PK), `workflow_id` (FK), `passed` (Boolean), `summary` (JSONB), `logs`, `created_at` | টেস্ট চালানোর ফলাফল |
| `deployments` | `id` (UUID PK), `workflow_id` (FK), `environment` (staging/production), `status`, `health_check_passed`, `rollback_from_id`, `created_at` | Staging ও Production Deploy |

### ৩.৪ Control, Approval & Security

| টেবিল | মূল কলামসমূহ | কাজ |
|---|---|---|
| `approvals` | `id` (UUID PK), `workflow_id` (FK), `organization_id` (FK), `type` (merge/deploy/migration), `risk_score` (low/medium/high), `explanation`, `status` (pending/approved/rejected), `decided_by` (FK), `decided_at` | Human-in-the-loop Approval |
| `audit_logs` | `id` (UUID PK), `organization_id` (FK), `actor_type` (user/agent), `actor_id`, `action`, `metadata` (JSONB), `created_at` | Append-only অডিট লগ |
| `policies` | `id` (UUID PK), `organization_id` (FK), `project_id` (FK), `allowed_commands` (JSONB), `blocked_commands` (JSONB), `network_allowlist` (JSONB) | Guardrail ও Security Policy |

### ৩.৫ AI, Memory & Observability

| টেবিল | মূল কলামসমূহ | কাজ |
|---|---|---|
| `conversations` | `id` (UUID PK), `task_id` (FK), `messages` (JSONB), `created_at` | Short-term Task Context |
| `memories` | `id` (UUID PK), `organization_id` (FK), `project_id` (FK), `type` (adr/bug_fix/convention/code_chunk), `content`, `embedding` (`vector(1536)`), `metadata` (JSONB), `created_at` | Long-term Memory ও Repo Search (`pgvector`) |
| `model_usage` | `id` (UUID PK), `workflow_id` (FK), `provider` (openai/claude/gemini), `model`, `input_tokens`, `output_tokens`, `cost_usd`, `created_at` | Token ও Cost Tracking |
| `prompt_versions` | `id` (UUID PK), `agent_role`, `version`, `system_prompt`, `is_active`, `created_at` | Prompt Versioning ও Rollback |
| `traces` | `id` (UUID PK), `workflow_id` (FK), `step_id` (FK), `span_name`, `payload` (JSONB), `latency_ms`, `created_at` | Replay ও Debugging Trace |
| `eval_runs` | `id` (UUID PK), `benchmark_name`, `model_config` (JSONB), `pass_rate`, `avg_cost_usd`, `created_at` | Benchmark Evaluation |

---

## ৪. Indexing ও Performance Strategy

1. **Multi-tenant Index:** সব প্রধান টেবিলে `(organization_id, created_at DESC)` Composite Index থাকবে।
2. **Workflow & Task Lookup:** `workflows(task_id)`, `agent_steps(workflow_id)`, `approvals(workflow_id, status)`-এ B-tree Index।
3. **Vector Search (`pgvector`):** `memories.embedding`-এ **HNSW** Index (`vector_cosine_ops`) ব্যবহার করা হবে, যাতে Semantic Search দ্রুত হয়।
4. **JSONB Query:** প্রয়োজন অনুযায়ী `agent_steps.output` বা `audit_logs.metadata`-তে **GIN Index** ব্যবহার করা হবে।

---

## ৫. Security ও Data Integrity Rules

- **No Secrets in DB:** `traces`, `conversations` বা `memories` টেবিলে কোনো API Key বা `.env` Secret সেভ করা যাবে না (Secret Scanner দিয়ে ফিল্টার হবে)।
- **Append-only Audit:** `audit_logs` টেবিলে কোনো `UPDATE` বা `DELETE` অনুমোদিত থাকবে না।
- **Migration Safety:** Production-এ কোনো Schema Migration চালানোর আগে আলাদা Human Approval ও Rollback Script থাকতে হবে।
