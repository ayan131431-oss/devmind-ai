# DevMind AI — System Architecture

> **ভিত্তি:** এই ডকুমেন্টটি [IDEA.md](file:///d:/DevMind%20AI/IDEA.md)-এর ওপর ভিত্তি করে তৈরি, যেখানে ডেটাবেস হিসেবে **PostgreSQL (with `pgvector` & `JSONB`)** ব্যবহার করা হয়েছে।

---

## ১. মূল লক্ষ্য ও End-to-End Flow

**DevMind AI** হলো একটি **Multi-Agent AI Software Development Team**। ব্যবহারকারী Requirement দেবেন; AI Agent-দের একটি টিম সেটি Clarify, Plan, Test, Code, Debug এবং Review করবে। **মানুষের Approval ছাড়া কোনো কিছুই Merge বা Deploy হবে না।**

```mermaid
flowchart LR
    R[Requirement] --> C[Clarify]
    C --> P[Plan]
    P --> T[Write Tests]
    T --> CO[Write Code]
    CO --> RT[Run Tests]
    RT -->|Fail| D[Debug]
    D --> RT
    RT -->|Pass| RV[AI Review & Security]
    RV --> HA{Human Approval}
    HA -->|Approve| ST[Staging Deploy]
    ST --> PR[Production Deploy]
```

---

## ২. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Clients["Clients"]
        UI["Dashboard (Next.js / React)"]
        CLI["CLI / Webhook"]
    end

    subgraph ControlPlane["Control Plane (API & Orchestrator)"]
        API["API Gateway (Node.js / TypeScript)"]
        ORCH["Orchestrator & State Machine"]
        ROUTER["Multi-Model Router (OpenAI / Claude / Gemini)"]
        GUARD["Guardrails & Security Layer"]
    end

    subgraph DataLayer["Data & Memory Layer (PostgreSQL)"]
        PG[("PostgreSQL\n(Relational + JSONB + pgvector)")]
        REDIS[("Redis / Queue\n(Job Queue & Pub/Sub)")]
    end

    subgraph ExecutionPlane["Execution Plane (Runners & Sandbox)"]
        LOCAL["Local Runner (User PC)"]
        CLOUD["Cloud Runner (VPS)"]
        DOCKER["Docker Sandbox + Git Worktree"]
        MCP["MCP Tools (Git, Terminal, Test, CI)"]
    end

    UI <--> API
    CLI <--> API
    API <--> ORCH
    ORCH <--> ROUTER
    ORCH <--> GUARD
    ORCH <--> PG
    ORCH <--> REDIS
    ORCH <-->|WebSocket| LOCAL
    ORCH <-->|WebSocket| CLOUD
    LOCAL --> DOCKER
    CLOUD --> DOCKER
    DOCKER --> MCP
```

---

## ৩. Core Design Principles

1. **Human-in-the-loop:** Autonomy Level অনুযায়ী Approval ছাড়া Merge বা Deploy নয়।
2. **Multi-model & Modular:** OpenAI, Claude ও Gemini-র মধ্যে কাজ ভাগ করা; Provider, Agent, Tool ও Runner আলাদাভাবে বদলানো যাবে।
3. **Multi-tenant:** প্রতিটি Project, Task ও ডেটায় `organization_id` থাকবে।
4. **Safe Execution:** কোড চলবে **Docker Sandbox** ও **Git Worktree**-তে, সরাসরি Main Branch-এ নয়।
5. **Bounded & Measurable:** প্রতিটি Agent-এ Max Retry, Token Limit ও Time Limit থাকবে; সব Trace, Cost ও Audit Log রেকর্ড থাকবে।
6. **Secure by Default:** Secret/API Key কখনো AI-এর Context-এ যাবে না।

---

## ৪. Agent Team ও Core Loop

### ৪.১ Agent Team

| Agent | দায়িত্ব |
|---|---|
| **Requirement Clarifier** | প্রশ্ন করে Requirement স্পষ্ট করা, Acceptance Criteria লেখা |
| **Architect** | System Design, File Plan ও Task Breakdown |
| **Frontend / Backend** | Code লেখা ও Refactoring |
| **QA** | Test-first পদ্ধতিতে Test লেখা ও চালানো |
| **Debug** | Failing Test ও Error বিশ্লেষণ করে Fix করা |
| **Reviewer** | Code Quality, Convention ও Diff Review |
| **Security** | Vulnerability, Secret Leak ও Prompt Injection চেক |

### ৪.২ একটি Agent-এর ভেতরের Loop

প্রতিটি Agent একটি **Bounded Think → Act → Observe** লুপে চলে:

```
Task নাও → Plan করো → Tool Call করো → ফলাফল দেখো → ঠিক হলে শেষ, না হলে Retry (সর্বোচ্চ ৩-৫ বার)
```

প্রতিটি Agent-এ থাকবে:
- **Role & System Prompt:** সে কে, কী করবে, কী করবে না।
- **Tools (Permission-সহ):** শুধু অনুমোদিত MCP Tool ব্যবহার করতে পারবে।
- **Structured Input/Output:** **Zod** Schema দিয়ে Strict JSON Validation।
- **Limits:** `maxRetries`, `maxTokens`, `timeoutMs`, `maxCostUsd`।

---

## ৫. Orchestrator, State Machine & Multi-Model Router

### ৫.১ Orchestrator ও Durable Workflow
- **Workflow Engine:** **State Machine + Job Queue (Redis / BullMQ)**।
- প্রতিটি Workflow-এর প্রতিটি Step ও State **PostgreSQL**-এ Save থাকে, যাতে সার্ভার Restart হলেও কাজ মাঝখান থেকে আবার শুরু (Resume) করা যায়।
- **Agent Communication:** Agent-রা Shared PostgreSQL State (`workflows`, `agent_steps`, `memories`)-এর মাধ্যমে ফলাফল আদান-প্রদান করে।

### ৫.২ Multi-Model Routing ও Fallback

| Model Provider | প্রাথমিক দায়িত্ব |
|---|---|
| **OpenAI** | Orchestration, Planning, Code Review |
| **Claude** | Code Generation, Refactoring, Debugging |
| **Gemini** | Repo Analysis, Documentation, Test Generation |

- **Smart Routing:** সহজ কাজ সস্তা/দ্রুত Model-এ, জটিল কাজ শক্তিশালী Model-এ।
- **Fallback:** একটি Provider Down হলে বা Rate Limit খেলে স্বয়ংক্রিয়ভাবে অন্য Provider-এ সুইচ করবে।
- **Benchmark-driven:** ১০-২০টি Benchmark Task চালিয়ে Routing নিয়ম আপডেট করা হবে।

---

## ৬. Tools (MCP) ও Sandboxed Runner

- **MCP Tools:** Git (Branch, Commit, Diff, PR), File System, Terminal, Test Runner, CI, Deployment।
- **Runners:**
  - **Local Runner:** ব্যবহারকারীর নিজস্ব PC-তে চলে।
  - **Cloud Runner:** Cloud VPS-এ চলে।
  - Orchestrator-এর সাথে **WebSocket** দিয়ে রিয়েল-টাইম যোগাযোগ করে।
- **Isolation:** প্রতিটি Task-এর জন্য আলাদা **Git Worktree** ও **Docker Container** তৈরি হয়।

---

## ৭. Memory ও Repository Intelligence

1. **Short-term Memory:** চলমান Task-এর Conversation ও Step Context (PostgreSQL `JSONB` + Redis)।
2. **Long-term Memory:** পুরনো Bug-এর শিক্ষা, Architecture Decision (ADR), Coding Convention (`pgvector` Embedding-সহ)।
3. **Repository Intelligence:** File Tree, AST/Symbol Map এবং Semantic Code Search (`pgvector`)।

---

## ৮. Database Architecture (PostgreSQL)

MongoDB-র বদলে **PostgreSQL** ব্যবহার করায় ACID Transaction, Relational Integrity, `JSONB` (Flexible Agent Payload) এবং `pgvector` (Vector Search)—সব এক জায়গায় পাওয়া যাবে। ORM হিসেবে **Prisma** বা **Drizzle** ব্যবহার করা হবে।

### মূল Tables (Multi-tenant: `organization_id` সহ)

| ক্যাটাগরি | Tables | মূল কাজ |
|---|---|---|
| **Identity** | `organizations`, `users`, `roles` | Multi-tenancy ও RBAC |
| **Project** | `projects`, `repositories`, `tasks`, `acceptance_criteria` | প্রজেক্ট, রিপো ও টাস্ক ম্যানেজমেন্ট |
| **Execution** | `workflows`, `agent_steps`, `code_changes`, `test_runs`, `deployments` | Durable State, Diff, Test ও Deploy |
| **Control** | `approvals`, `audit_logs`, `policies` | Human Approval ও Security Policy |
| **AI & Memory** | `conversations`, `memories` (`vector`), `model_usage`, `prompt_versions`, `traces`, `eval_runs` | `pgvector` Search, Cost, Trace ও Eval |

---

## ৯. নিরাপত্তা, Guardrails ও Observability

### ৯.১ Autonomy Levels

| Level | Approval কোথায় লাগবে |
|---|---|
| **Level 0** | প্রতিটি Step-এ |
| **Level 1 (Default)** | শুধু Merge ও Deploy-এর আগে |
| **Level 2** | শুধু Deploy-এর আগে |

### ৯.২ Security & Guardrails
- **Prompt Injection Defense:** Repo বা Web Content-এর ভেতরের কোনো Instruction AI মানবে না।
- **Secret Isolation:** `.env`, API Key বা Secret কখনো AI-এর Context-এ যাবে না।
- **Permission Tiers:** `Read-only → Write → Run Command → Deploy`।
- **Dangerous Command Block:** `rm -rf`, `git push --force`, `DROP TABLE` ইত্যাদি ব্লক করা থাকবে।
- **Network Allowlist:** Docker Sandbox-এর ইন্টারনেট অ্যাক্সেস শুধু অনুমোদিত ডোমেইনে সীমাবদ্ধ থাকবে।
- **Cost & Retry Guardrail:** প্রতি Task-এ Cost, Token ও Retry Limit পার হলে কাজ থামিয়ে ব্যবহারকারীকে জানাবে।

### ৯.৩ Observability ও Deploy Safety
- **Observability:** প্রতিটি Agent Step-এর Trace, Replay, Token Cost এবং Audit Log।
- **Deploy Safety:** আগে Staging, তারপর Human Approval নিয়ে Production। Health Check, Rollback Plan এবং Database Migration-এর জন্য আলাদা Approval।

---

## ১০. Monorepo Structure

```text
devmind-ai/
├── apps/
│   ├── dashboard/       # Next.js Approval & Observability UI
│   ├── api/             # Control Plane API & Orchestrator
│   ├── local-runner/    # Local PC Sandbox Runner
│   └── cloud-runner/    # Cloud VPS Sandbox Runner
├── packages/
│   ├── agents/          # Clarifier, Architect, Coder, QA, Debug, Reviewer, Security
│   ├── ai-providers/    # OpenAI, Claude, Gemini Adapters + Router
│   ├── orchestrator/    # State Machine & Workflow Engine
│   ├── tools/           # MCP Tool Implementations
│   ├── database/        # PostgreSQL Schema (Prisma/Drizzle) + pgvector
│   ├── security/        # Guardrails, Secret Filter, Command Blocker
│   ├── repo-intelligence/ # AST/Symbol Map & Vector Indexing
│   ├── observability/   # Tracing, Cost Tracking, Audit Logs
│   ├── evals/           # Benchmark Runner
│   └── shared/          # Zod Schemas, Types, Utils
├── infrastructure/      # Docker, Cloud, Monitoring
├── tests/               # Unit, Integration, E2E
├── evals/               # Benchmark Tasks
└── docs/                # Architecture, Database, API, Security Docs
```

---

## ১১. Phased Implementation Roadmap

| Phase | কাজ |
|---|---|
| **Phase 0** | Starter-এর ঘাটতি Fix: Auth, Zod Validation, Rate Limit, Logging, Test |
| **Phase 1** | **একটি Single Coding Agent-এর Core Loop** (End-to-End ছোট Feature তৈরি) |
| **Phase 2** | PostgreSQL (`pgvector` + `JSONB`), Multi-Model Router, Guardrail, Durable Workflow |
| **Phase 3** | Git Worktree, Docker Sandbox, Runner (WebSocket), Auto PR |
| **Phase 4** | বাকি Specialist Agent (Clarifier, QA, Debug, Reviewer, Security) যুক্ত করা |
| **Phase 5** | Evaluation Benchmark ও Observability |
| **Phase 6** | Dashboard UI, Staging → Production Deploy Flow |
| **Phase 7** | SaaS Feature (ঐচ্ছিক): RBAC, Billing, Data Isolation |
