# DevMind AI — আইডিয়া

## ১. মূল লক্ষ্য

একটি **Multi-Agent AI Software Development Team** তৈরি করা। আপনি Requirement দেবেন, AI Agent-দের একটি Team সেটি Plan করবে, Code লিখবে, Test করবে, Debug করবে ও Review করবে। **আপনার Approval ছাড়া কিছুই Deploy হবে না।**

**মূল Flow:**

`Requirement → Clarify → Plan → Test লেখা → Code → Test চালানো → Debug → Review → Human Approval → Staging → Production`

## ২. এই Project আসলে কী

এটি একটি **AI Agent তৈরি করার Project**। কেন্দ্রে আছে Agent নিজে: তার Role, Tool, Loop, Memory ও Guardrail। Dashboard, Database, Billing এসব চারপাশের সহায়ক অংশ, মূল জিনিস নয়।

## ৩. Design Principles

- **Human-in-the-loop:** Approval ছাড়া Deploy নয়। Autonomy Level আপনি ঠিক করবেন।
- **Multi-model:** একটি Model-এর ওপর নির্ভর না করে OpenAI, Claude ও Gemini-র মধ্যে কাজ ভাগ করা।
- **Modular:** Provider, Agent, Tool ও Runner আলাদাভাবে বদলানো যাবে।
- **Multi-tenant:** প্রতিটি Project ও Task-এ `organizationId` থাকবে।
- **Safe execution:** Code চলবে Docker Sandbox বা Git Worktree-তে, সরাসরি Main Code-এ নয়।
- **Measurable:** Token, Cost, Test Result, Audit Log সব Record থাকবে।
- **Secure by default:** Secret AI-এর কাছে যাবে না, Permission সীমিত থাকবে।
- **Bounded:** Retry, Cost ও Time-এর Limit থাকবে, যাতে AI অসীম Loop-এ না পড়ে।

## ৪. Agent Team

| Agent | কাজ |
|---|---|
| Requirement Clarifier | প্রশ্ন করে Requirement স্পষ্ট করা, Acceptance Criteria লেখা |
| Architect | System ও Task-এর Design |
| Frontend / Backend | Code লেখা |
| QA | Test লেখা ও চালানো |
| Debug | Failing Test ঠিক করা |
| Reviewer | Code Review |
| Security | Security সমস্যা খোঁজা |

## ৫. একটি Agent-এর ভেতরের Loop (সবচেয়ে গুরুত্বপূর্ণ)

`Task নাও → Plan করো → Tool Call করো → ফলাফল দেখো → ঠিক হলে শেষ, না হলে আবার চেষ্টা`

প্রতিটি Agent-এ থাকবে:

- **Role ও System Prompt:** সে কে, কী করবে, কী করবে না
- **Tools:** কোন Tool ব্যবহার করতে পারবে (Permission সহ)
- **Input/Output:** Structured JSON
- **Limit:** সর্বোচ্চ Retry, Token ও Time

## ৬. Orchestrator ও Coordination

- Orchestrator একটি Task ভেঙে ছোট কাজ করে এবং উপযুক্ত Agent-কে দেয়।
- Agent-রা **Shared State/Memory**-র মাধ্যমে Result জমা দেয়।
- Reviewer শেষে যাচাই করে, তারপর আপনার Approval।
- Workflow State Database-এ Save থাকবে, যাতে Restart-এর পরেও কাজ চালু থাকে।

## ৭. AI Model-এর ভাগ (প্রাথমিক)

| Model | দায়িত্ব |
|---|---|
| OpenAI | Orchestration, Planning, Code Review |
| Claude | Code Generation, Refactoring, Debugging |
| Gemini | Analysis, Documentation, Test Generation |

- সহজ কাজ সস্তা Model-এ, কঠিন কাজ শক্তিশালী Model-এ।
- একটি Provider Down হলে অন্যটিতে Fallback।
- Routing আন্দাজে নয়, ১০-২০টি Benchmark Task চালিয়ে পাওয়া ফলাফল দেখে বদলানো হবে।

## ৮. Tools ও Runner

- **Tools (MCP দিয়ে):** Git, Docker, Terminal, Test Runner, CI, Deployment
- **Runner:** আপনার PC (Local) ও Cloud VPS
- Code চলবে Docker Sandbox বা Git Worktree-তে

## ৯. Memory

- **Short-term:** চলমান Task-এর Context
- **Long-term:** Architecture Decision, Coding Convention, পুরনো Bug-এর শিক্ষা
- **Repository Intelligence:** File Tree, AST/Symbol Map, Embedding Search

## ১০. নিরাপত্তা ও নিয়ন্ত্রণ

**Autonomy Level:**

| Level | Approval কোথায় লাগবে |
|---|---|
| Level 0 | প্রতিটি Step-এ |
| Level 1 | শুধু Merge ও Deploy-এর আগে |
| Level 2 | শুধু Deploy-এর আগে |

**Guardrail:** সর্বোচ্চ ৩-৫ বার Retry, প্রতি Task-এ Cost ও Time Limit। Limit পার হলে থেমে আপনাকে জানাবে।

**Security:**

- Repo বা Web Content-এর ভেতরের Instruction AI মানবে না (Prompt Injection Defense)
- Sandbox-এর Network Access শুধু Allowlist-এ
- Secret ও API Key কখনো AI-এর Context-এ যাবে না
- Permission Tier: Read-only → Write → Run Command → Deploy
- Dangerous Command Block: `rm -rf`, Force Push ইত্যাদি

**Observability:** প্রতিটি Agent Step-এর Trace ও Replay, Cost Tracking, Audit Log।

**Deploy Safety:** আগে Staging, তারপর Approval নিয়ে Production। Health Check ও Rollback Plan। Database Migration-এর জন্য আলাদা Approval।

## ১১. Git-native Workflow ও Test-first

- প্রতি Task-এ আলাদা Branch, Auto Commit, Pull Request
- CI Result PR-এর সাথে যুক্ত, PR-এ AI Review Comment
- Code লেখার আগে Test লেখা
- Approval Screen-এ: Code Diff, "কেন এটা করলাম" Explanation, Test Result, Risk Score

## ১২. Technology ও বর্তমান অবস্থা

**Starter v0.1** (TypeScript, Node.js, MongoDB, ১৬টি File) এ আছে: OpenAI/Claude/Gemini Provider Adapter, AI Requirement Planner, MongoDB Model, Project ও Task API, Human Approval API।

**সীমাবদ্ধতা:**

- এখন শুধু OpenAI দিয়ে Planning হয়। Claude ও Gemini Routing-এ যুক্ত নেই।
- `npm install`, Build ও Live API **পরীক্ষা করা হয়নি**, তাই Production-ready নয়।
- Authentication, Input Validation (Zod), Rate Limiting, Logging ও Automated Test এখনো নেই।

## ১৩. Database (MongoDB Collections)

| ধরন | Collections |
|---|---|
| Identity | `users`, `organizations`, `roles` |
| Project | `projects`, `repositories`, `tasks`, `acceptance_criteria` |
| Execution | `workflows`, `agents`, `code_changes`, `test_runs`, `deployments` |
| Control | `approvals`, `audit_logs`, `policies` |
| AI Data | `conversations`, `memories`, `model_usage`, `prompt_versions`, `traces`, `eval_runs` |

## ১৪. Monorepo Structure

```
devmind-ai/
├── apps/            dashboard, api, local-runner, cloud-runner
├── packages/        agents, ai-providers, orchestrator, tools (MCP),
│                    database, workflows, security, shared,
│                    repo-intelligence, evals, observability
├── infrastructure/  docker, cloud, monitoring
├── tests/           unit, integration, e2e
├── evals/           benchmark tasks
└── docs/            architecture, database, api, security
```

## ১৫. Roadmap

| Phase | কাজ |
|---|---|
| **Phase 0** | Starter-এর ঘাটতি Fix: Auth, Validation, Rate Limit, Logging, Test |
| **Phase 1** | **একটি Single Coding Agent-এর Core Loop** (সবচেয়ে গুরুত্বপূর্ণ ধাপ) |
| **Phase 2** | Multi-Model Router, Guardrail, Durable Workflow |
| **Phase 3** | Git Worktree, Docker Sandbox, PR তৈরি |
| **Phase 4** | আরও Specialist Agent যোগ করে Team তৈরি |
| **Phase 5** | Evaluation Benchmark, Observability |
| **Phase 6** | Dashboard, Staging → Production Deploy |
| **Phase 7** | SaaS Feature (ঐচ্ছিক): RBAC, Billing, Data Isolation |

**মূল পরামর্শ:** সব একসাথে বানাবেন না। আগে একটি Coding Agent দিয়ে একটি ছোট কাজ (যেমন "একটি Feature যোগ করে PR তৈরি") পুরোপুরি End-to-End চালিয়ে নিন। এটি ঠিকভাবে চললে বাকি Agent একই Pattern-এ যোগ করা সহজ হবে।

## ১৬. Architecture-এর আগে যে সিদ্ধান্তগুলো নিতে হবে

1. Workflow Engine কোনটি? (Queue-based, State Machine, LangGraph বা Temporal)
2. Agent-রা Shared Memory ব্যবহার করবে, নাকি Message Passing?
3. Runner ও Orchestrator-এর যোগাযোগ: WebSocket, Queue, নাকি Polling?
4. Sandbox-এ Runner কী করতে পারবে, কী পারবে না?
5. Default Autonomy Level কত হবে?
6. Vector DB লাগবে কি না?
7. Cost Limit প্রতি Task-এ, নাকি প্রতি Project-এ?
8. শুধু নিজের জন্য বানাচ্ছেন, নাকি পরে SaaS করবেন?
