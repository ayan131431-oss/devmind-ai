# DevMind AI — Database Schema (`PostgreSQL + pgvector`)

> **ভিত্তি:** [database.md](file:///d:/DevMind%20AI/database.md) এবং [Architecture.md](file:///d:/DevMind%20AI/Architecture.md)

---

## ১. Prisma Schema (`prisma/schema.prisma`)

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["postgresqlExtensions"]
}

datasource db {
  provider   = "postgresql"
  url        = env("DATABASE_URL")
  extensions = [pgvector(map: "vector"), pgcrypto]
}

// ==================== 1. IDENTITY & MULTI-TENANCY ====================

model Organization {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  name      String
  slug      String   @unique
  plan      String   @default("free")
  createdAt DateTime @default(now()) @map("created_at")

  users     User[]
  roles     Role[]
  projects  Project[]
  tasks     Task[]
  workflows Workflow[]
  approvals Approval[]
  auditLogs AuditLog[]
  policies  Policy[]
  memories  Memory[]

  @@map("organizations")
}

model Role {
  id             String       @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  organizationId String       @map("organization_id") @db.Uuid
  name           String
  permissions    Json         @default("[]")

  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  users          User[]

  @@unique([organizationId, name])
  @@map("roles")
}

model User {
  id             String       @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  organizationId String       @map("organization_id") @db.Uuid
  roleId         String       @map("role_id") @db.Uuid
  email          String       @unique
  passwordHash   String       @map("password_hash")
  createdAt      DateTime     @default(now()) @map("created_at")

  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  role           Role         @relation(fields: [roleId], references: [id])
  approvals      Approval[]

  @@index([organizationId])
  @@map("users")
}

// ==================== 2. PROJECT & TASK MANAGEMENT ====================

model Project {
  id             String       @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  organizationId String       @map("organization_id") @db.Uuid
  name           String
  autonomyLevel  Int          @default(1) @map("autonomy_level") // 0, 1, 2
  costLimitUsd   Decimal      @default(2.00) @map("cost_limit_usd") @db.Decimal(10, 4)
  createdAt      DateTime     @default(now()) @map("created_at")

  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  repositories   Repository[]
  tasks          Task[]
  policies       Policy[]
  memories       Memory[]

  @@index([organizationId, createdAt(sort: Desc)])
  @@map("projects")
}

model Repository {
  id            String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  projectId     String   @map("project_id") @db.Uuid
  provider      String   // github | gitlab
  repoUrl       String   @map("repo_url")
  defaultBranch String   @default("main") @map("default_branch")
  createdAt     DateTime @default(now()) @map("created_at")

  project       Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@index([projectId])
  @@map("repositories")
}

model Task {
  id             String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  organizationId String   @map("organization_id") @db.Uuid
  projectId      String   @map("project_id") @db.Uuid
  title          String
  requirement    String   @db.Text
  status         String   @default("pending") // pending | running | needs_human | completed | failed
  branchName     String?  @map("branch_name")
  createdAt      DateTime @default(now()) @map("created_at")

  organization       Organization         @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  project            Project              @relation(fields: [projectId], references: [id], onDelete: Cascade)
  acceptanceCriteria AcceptanceCriterion[]
  workflows          Workflow[]
  conversations      Conversation[]

  @@index([organizationId, createdAt(sort: Desc)])
  @@index([projectId])
  @@map("tasks")
}

model AcceptanceCriterion {
  id          String  @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  taskId      String  @map("task_id") @db.Uuid
  description String  @db.Text
  isMet       Boolean @default(false) @map("is_met")

  task        Task    @relation(fields: [taskId], references: [id], onDelete: Cascade)

  @@index([taskId])
  @@map("acceptance_criteria")
}

// ==================== 3. EXECUTION & DURABLE WORKFLOW ====================

model Workflow {
  id             String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  taskId         String   @map("task_id") @db.Uuid
  organizationId String   @map("organization_id") @db.Uuid
  currentState   String   @map("current_state")
  status         String   @default("running") // running | paused | completed | failed
  retryCount     Int      @default(0) @map("retry_count")
  totalCostUsd   Decimal  @default(0.00) @map("total_cost_usd") @db.Decimal(10, 6)
  updatedAt      DateTime @updatedAt @map("updated_at")

  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  task           Task         @relation(fields: [taskId], references: [id], onDelete: Cascade)
  agentSteps     AgentStep[]
  codeChanges    CodeChange[]
  testRuns       TestRun[]
  deployments    Deployment[]
  approvals      Approval[]
  modelUsages    ModelUsage[]
  traces         Trace[]

  @@index([taskId])
  @@index([organizationId, status])
  @@map("workflows")
}

model AgentStep {
  id         String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  workflowId String   @map("workflow_id") @db.Uuid
  agentRole  String   @map("agent_role")
  input      Json
  output     Json?
  toolCalls  Json?    @map("tool_calls")
  status     String   @default("running")
  durationMs Int?     @map("duration_ms")
  createdAt  DateTime @default(now()) @map("created_at")

  workflow   Workflow @relation(fields: [workflowId], references: [id], onDelete: Cascade)
  traces     Trace[]

  @@index([workflowId, createdAt])
  @@map("agent_steps")
}

model CodeChange {
  id         String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  workflowId String   @map("workflow_id") @db.Uuid
  filePath   String   @map("file_path")
  diff       String   @db.Text
  commitHash String?  @map("commit_hash")
  prUrl      String?  @map("pr_url")
  createdAt  DateTime @default(now()) @map("created_at")

  workflow   Workflow @relation(fields: [workflowId], references: [id], onDelete: Cascade)

  @@index([workflowId])
  @@map("code_changes")
}

model TestRun {
  id         String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  workflowId String   @map("workflow_id") @db.Uuid
  passed     Boolean
  summary    Json
  logs       String   @db.Text
  createdAt  DateTime @default(now()) @map("created_at")

  workflow   Workflow @relation(fields: [workflowId], references: [id], onDelete: Cascade)

  @@index([workflowId])
  @@map("test_runs")
}

model Deployment {
  id                String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  workflowId        String   @map("workflow_id") @db.Uuid
  environment       String   // staging | production
  status            String
  healthCheckPassed Boolean  @default(false) @map("health_check_passed")
  rollbackFromId    String?  @map("rollback_from_id") @db.Uuid
  createdAt         DateTime @default(now()) @map("created_at")

  workflow          Workflow @relation(fields: [workflowId], references: [id], onDelete: Cascade)

  @@index([workflowId])
  @@map("deployments")
}

// ==================== 4. CONTROL, APPROVAL & SECURITY ====================

model Approval {
  id             String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  workflowId     String    @map("workflow_id") @db.Uuid
  organizationId String    @map("organization_id") @db.Uuid
  type           String    // merge | deploy | migration
  riskScore      String    @map("risk_score") // low | medium | high
  explanation    String    @db.Text
  status         String    @default("pending") // pending | approved | rejected
  decidedById    String?   @map("decided_by") @db.Uuid
  decidedAt      DateTime? @map("decided_at")

  workflow       Workflow     @relation(fields: [workflowId], references: [id], onDelete: Cascade)
  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  decidedBy      User?        @relation(fields: [decidedById], references: [id])

  @@index([workflowId, status])
  @@map("approvals")
}

model AuditLog {
  id             String       @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  organizationId String       @map("organization_id") @db.Uuid
  actorType      String       @map("actor_type") // user | agent | system
  actorId        String       @map("actor_id")
  action         String
  metadata       Json         @default("{}")
  createdAt      DateTime     @default(now()) @map("created_at")

  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)

  @@index([organizationId, createdAt(sort: Desc)])
  @@map("audit_logs")
}

model Policy {
  id               String       @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  organizationId   String       @map("organization_id") @db.Uuid
  projectId        String?      @map("project_id") @db.Uuid
  allowedCommands  Json         @default("[]") @map("allowed_commands")
  blockedCommands  Json         @default("[]") @map("blocked_commands")
  networkAllowlist Json         @default("[]") @map("network_allowlist")

  organization     Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  project          Project?     @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@index([organizationId, projectId])
  @@map("policies")
}

// ==================== 5. AI, MEMORY & OBSERVABILITY ====================

model Conversation {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  taskId    String   @map("task_id") @db.Uuid
  messages  Json     @default("[]")
  createdAt DateTime @default(now()) @map("created_at")

  task      Task     @relation(fields: [taskId], references: [id], onDelete: Cascade)

  @@index([taskId])
  @@map("conversations")
}

model Memory {
  id             String                      @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  organizationId String                      @map("organization_id") @db.Uuid
  projectId      String                      @map("project_id") @db.Uuid
  type           String                      // adr | bug_fix | convention | code_chunk
  content        String                      @db.Text
  embedding      Unsupported("vector(1536)")
  metadata       Json                        @default("{}")
  createdAt      DateTime                    @default(now()) @map("created_at")

  organization   Organization                @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  project        Project                     @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@index([organizationId, projectId])
  @@map("memories")
}

model ModelUsage {
  id           String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  workflowId   String   @map("workflow_id") @db.Uuid
  provider     String   // openai | claude | gemini
  model        String
  inputTokens  Int      @map("input_tokens")
  outputTokens Int      @map("output_tokens")
  costUsd      Decimal  @map("cost_usd") @db.Decimal(10, 6)
  createdAt    DateTime @default(now()) @map("created_at")

  workflow     Workflow @relation(fields: [workflowId], references: [id], onDelete: Cascade)

  @@index([workflowId])
  @@map("model_usage")
}

model PromptVersion {
  id           String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  agentRole    String   @map("agent_role")
  version      Int
  systemPrompt String   @map("system_prompt") @db.Text
  isActive     Boolean  @default(false) @map("is_active")
  createdAt    DateTime @default(now()) @map("created_at")

  @@unique([agentRole, version])
  @@map("prompt_versions")
}

model Trace {
  id         String     @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  workflowId String     @map("workflow_id") @db.Uuid
  stepId     String?    @map("step_id") @db.Uuid
  spanName   String     @map("span_name")
  payload    Json
  latencyMs  Int        @map("latency_ms")
  createdAt  DateTime   @default(now()) @map("created_at")

  workflow   Workflow   @relation(fields: [workflowId], references: [id], onDelete: Cascade)
  step       AgentStep? @relation(fields: [stepId], references: [id], onDelete: SetNull)

  @@index([workflowId, createdAt])
  @@map("traces")
}

model EvalRun {
  id            String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  benchmarkName String   @map("benchmark_name")
  modelConfig   Json     @map("model_config")
  passRate      Decimal  @map("pass_rate") @db.Decimal(5, 2)
  avgCostUsd    Decimal  @map("avg_cost_usd") @db.Decimal(10, 6)
  createdAt     DateTime @default(now()) @map("created_at")

  @@map("eval_runs")
}
```

---

## ২. Custom SQL Indexes (Migration-এ যোগ করতে হবে)

Prisma সরাসরি `HNSW` বা `GIN` ইনডেক্স সাপোর্ট করে না, তাই প্রথম Migration-এর পর নিচের SQL রান করতে হবে:

```sql
-- pgvector HNSW Index (দ্রুত Semantic Search-এর জন্য)
CREATE INDEX memories_embedding_hnsw_idx
ON memories USING hnsw (embedding vector_cosine_ops);

-- JSONB GIN Indexes (দ্রুত Metadata/Payload কুয়েরির জন্য)
CREATE INDEX audit_logs_metadata_gin_idx ON audit_logs USING gin (metadata);
CREATE INDEX agent_steps_output_gin_idx ON agent_steps USING gin (output);
```
