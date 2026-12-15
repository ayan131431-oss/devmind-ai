# DevMind AI — Product Requirements Document (PRD) v1.1

> **ভিত্তি:** [IDEA.md](./IDEA.md) এবং [Architecture.md](./Architecture.md)
> **v1.1 পরিবর্তন:** Database সিদ্ধান্ত স্পষ্ট করা, Deploy ও Auth-এর FR যোগ, Security শক্তিশালী করা, Success Metric পরিমাপযোগ্য করা, Milestone ঠিক করা, Scope/Risk/Open Questions যোগ।
> **চিহ্ন:** `[প্রস্তাবিত]` মানে ডিফল্ট মান আমি প্রস্তাব করেছি, আপনি নিশ্চিত বা পরিবর্তন করবেন।

---

## ১. Product Vision ও Problem Statement

### ১.১ সমস্যা
Requirement বোঝা, Architecture ডিজাইন, Code লেখা, Test, Debug ও Review ম্যানুয়ালি করতে প্রচুর সময় লাগে। সাধারণ AI Coding Tool শুধু Code Suggest করে; পুরো Lifecycle (Plan → Test → Code → Debug → PR → Deploy) নিরাপদ ও নিয়ন্ত্রিতভাবে চালাতে পারে না।

### ১.২ সমাধান
**DevMind AI** একটি **Multi-Agent AI Software Development Team**। ব্যবহারকারী Requirement দেবেন, Agent Team ধাপে ধাপে কাজ করবে। **মানুষের Approval ছাড়া কোনো Code Merge বা Deploy হবে না।**

### ১.৩ Non-Goals (এই Product যা করবে না)
- Human Developer-কে সম্পূর্ণ প্রতিস্থাপন করা
- Approval ছাড়া Production-এ Deploy
- প্রথম Release-এ সব Language/Framework সাপোর্ট
- প্রথম Release-এ Mobile App ও Enterprise SSO

---

## ২. Target Users

| অগ্রাধিকার | User | নোট |
|---|---|---|
| **Primary (M1-M3)** | Solo Developer / Indie Hacker | MVP এদের জন্য বানানো হবে |
| Secondary | Engineering Team / Startup | M3 থেকে |
| Future | Enterprise / SaaS | M4, আলাদা Requirement লাগবে |

---

## ৩. Scope (প্রথম Release)

- **Repository Host:** শুধু GitHub `[প্রস্তাবিত]`; GitLab/Bitbucket পরে
- **Supported Stack:** TypeScript/Node.js Project দিয়ে শুরু `[প্রস্তাবিত]`; পরে Python ইত্যাদি
- **AI Provider Key:** User নিজের API Key দেবে (BYOK) `[প্রস্তাবিত]`
- **Task Size:** একটি Feature বা Bug Fix, ছোট থেকে মাঝারি আকারের

---

## ৪. Functional Requirements (FR)

### FR-1: Authentication ও Authorization *(নতুন)*
- Login, Session/Token, Password বা OAuth।
- প্রতিটি API Request-এ `organization_id` অনুযায়ী Access Check।
- Role: Owner, Developer, Viewer (পূর্ণ RBAC M4-এ, কিন্তু মৌলিক Auth **M1-এ**)।

### FR-2: Organization, Project ও Repository Management
- প্রতিটি Project ও Task-এ `organization_id` থাকবে (সব জায়গায় একই নাম: `organization_id`)।
- User GitHub Repository সংযুক্ত করবেন; প্রতি Task-এ আলাদা Branch তৈরি হবে।
- একই Repository-তে একাধিক Task একসাথে চললে প্রতিটি আলাদা Worktree/Branch-এ চলবে; Merge Conflict হলে Task থেমে User-কে জানাবে।

### FR-3: Requirement Clarification ও Planning
- **Clarifier Agent:** অস্পষ্ট Requirement-এ প্রশ্ন করবে (সর্বোচ্চ ৫টি প্রশ্ন প্রতি রাউন্ডে, সর্বোচ্চ ২ রাউন্ড `[প্রস্তাবিত]`)। উত্তর না এলে Assumption লিখে User-এর কাছে নিশ্চিত করবে।
- **Acceptance Criteria** তৈরি হবে এবং প্রতিটি Task-এ **Definition of Done** থাকবে।
- **Architect Agent:** Codebase বুঝে File Plan ও Sub-task তৈরি করবে।
- Requirement ও Plan-এর Version সংরক্ষিত থাকবে।

### FR-4: Multi-Agent Execution ও Core Loop
- প্রতিটি Agent (`Coder`, `QA`, `Debug`, `Reviewer`, `Security`) একটি **Bounded Loop (Task → Plan → Tool Call → Observe → Retry)** অনুসরণ করবে।
- Input/Output **Zod Schema** দিয়ে Strict JSON-এ Validate হবে।
- Workflow State **PostgreSQL**-এ Save থাকবে; Restart-এর পর Resume করা যাবে।
- Limit পার হলে Task থেমে `needs_human` অবস্থায় যাবে এবং User-কে জানাবে।

### FR-5: Test-First ও Git-Native Workflow
- Code লেখার আগে **QA Agent** Test লিখবে।
- Test Fail করলে **Debug Agent** ঠিক করবে (সর্বোচ্চ ৩-৫ বার Retry)।
- যে Test নিজেই ভুল, সেটি Debug Agent ঠিক করতে পারবে না: Test Agent-কে Feedback দিয়ে Test সংশোধন হবে, তবে Acceptance Criteria বদলানো যাবে না।
- কাজ শেষে অটো Commit ও **Pull Request**; **Reviewer Agent** PR-এ Comment দেবে।
- CI Result PR-এর সাথে যুক্ত থাকবে।

### FR-6: Human-in-the-loop Approval ও Autonomy Levels
- **Level 0:** প্রতিটি Step-এ Approval
- **Level 1 (Default):** Merge ও Deploy-এর আগে
- **Level 2:** শুধু Deploy-এর আগে (Merge স্বয়ংক্রিয়, তাই Protected Branch ও CI Pass বাধ্যতামূলক)
- **Approval Screen:** Code Diff, "কেন করা হয়েছে" ব্যাখ্যা, Test Result, Coverage, Risk Score।
- **Risk Score হিসাব:** Diff-এর আকার, কোন ধরনের File বদলেছে (Auth, Payment, Migration, Config), Test Coverage, Security Scan Result, Retry সংখ্যা `[প্রস্তাবিত]`; Low/Medium/High হিসেবে দেখানো হবে।
- **M1-এ Dashboard না থাকলে** Approval API ও CLI/সাধারণ Page দিয়ে চলবে।

### FR-7: Sandboxed Runner (Local ও Cloud)
- Code ও Command সরাসরি Main Project-এ নয়, **Git Worktree + Docker Sandbox**-এ চলবে।
- **Local Runner** (User-এর PC) ও **Cloud Runner** (VPS) **WebSocket**-এ Orchestrator-এর সাথে যুক্ত হবে।
- Runner-এর পরিচয় যাচাই (Token/mTLS), প্রতিটি Job Sign করা এবং Runner শুধু নির্ধারিত Project Folder-এ কাজ করবে।

### FR-8: Multi-Model Routing ও Fallback
- OpenAI, Claude ও Gemini-র মধ্যে কাজ ভাগ হবে (Routing Policy Configurable)।
- Provider Down বা Rate Limit হলে Fallback Chain-এ অন্য Provider।
- Fallback-এ Model বদলালে Trace-এ তা Record হবে।

### FR-9: Repository Intelligence ও Memory *(নতুন, আগে শুধু NFR-এ ছিল)*
- Repository Index: File Tree, Symbol Map, Embedding Search (`pgvector`)।
- Project Memory: Architecture Decision, Coding Convention, পুরনো Bug-এর শিক্ষা।
- Agent কাজের আগে প্রাসঙ্গিক Context Retrieve করবে, পুরো Repo নয়।

### FR-10: Deployment *(নতুন, আগে কোনো FR ছিল না)*
- Deploy Target (যেমন Docker VPS / Cloud Platform) Project-এ Configure করা যাবে। `[Open Question #3]`
- সবসময় আগে **Staging**, **Health Check** Pass হলে তারপর Production Approval।
- Database Migration-এর জন্য আলাদা Approval ও Rollback Plan; Destructive Change-এ Extra Warning।
- Deploy ব্যর্থ হলে স্বয়ংক্রিয় বা এক-ক্লিক Rollback।

### FR-11: Dashboard ও Observability
- Task-এর Live Status, Agent Step Trace (Prompt, Response, Tool Call, Cost, Time), Token Usage, Cost, Audit Log।
- যেকোনো Run **Replay** করা যাবে।

### FR-12: Evaluation ও Prompt Versioning *(নতুন)*
- ১০-২০টি Benchmark Task সংরক্ষিত থাকবে, Model/Prompt বদলালে চালানো যাবে।
- Prompt গুলো Version করা থাকবে ও Rollback করা যাবে।

---

## ৫. Non-Functional Requirements (NFR)

### NFR-1: Security ও Guardrails
- **Secret Isolation:** `.env`, API Key, Token কখনো AI Context-এ যাবে না। Secret Vault ব্যবহার হবে।
- **Secret Scanning:** AI-এর Output, Log ও Commit-এ Secret Pattern স্ক্যান করে ব্লক করা হবে।
- **Prompt Injection Mitigation:** Repo, Web ও Tool Output-কে "Data" হিসেবে ধরা হবে, "Instruction" হিসেবে নয়। (সম্পূর্ণ প্রতিরোধ সম্ভব নয়, তাই Permission Tier ও Approval দ্বিতীয় স্তর।)
- **Allowlist-first Command Policy:** শুধু অনুমোদিত Command চলবে (`npm test`, `git diff` ইত্যাদি)। `rm -rf`, `git push --force`, `DROP TABLE` ইত্যাদি Block তালিকা শুধু অতিরিক্ত স্তর, কারণ Block তালিকা একা এড়ানো সহজ।
- **Sandbox Hardening:** Non-root User, CPU/Memory/Time Limit, Docker Socket Mount নয়, Read-only Root FS যেখানে সম্ভব।
- **Network Allowlist:** Sandbox থেকে শুধু অনুমোদিত Domain (যেমন Package Registry)।
- **Permission Tier:** Read-only → Write → Run Command → Deploy।
- **Audit Log:** সব Action Append-only আকারে Record।
- **API Protection:** Rate Limiting, Input Validation (Zod), Security Header।

### NFR-2: Reliability ও Data Integrity
- **PostgreSQL (`pgvector` + `JSONB`)**, ACID Transaction।
- Database Backup ও Restore Procedure।
- প্রতি Task-এ **Max Retry (৩-৫), Max Token, Time Limit ও Cost Limit** `[প্রস্তাবিত ডিফল্ট: Retry ৪, Time ৩০ মিনিট, Cost $২ প্রতি Task; আপনি ঠিক করবেন]`।
- Cost Limit প্রতি Task ও প্রতি Project/মাস দুই স্তরে।

### NFR-3: Deploy Safety
- Production Deploy-এর আগে Staging + Health Check বাধ্যতামূলক।
- Migration-এর জন্য আলাদা Human Approval ও Rollback Plan।

### NFR-4: Performance ও Availability *(নতুন)*
- Dashboard Page Load ও API Response-এর লক্ষ্য মান নির্ধারণ করতে হবে `[Open Question]`।
- Agent Run দীর্ঘ হয়, তাই Background Job হিসেবে চলবে ও Progress Stream হবে।
- Orchestrator Restart-এ কোনো Task হারাবে না।

### NFR-5: Privacy ও Compliance *(নতুন)*
- User-এর Code কোন Provider-এ যাচ্ছে তা User-কে স্পষ্ট জানানো।
- Customer Code AI Training-এ ব্যবহার হবে না (Provider-এর API Policy যাচাই করে নিশ্চিত করতে হবে)।
- Data Retention Policy ও Trace/Log মুছে ফেলার ব্যবস্থা।
- AI-এর লেখা Code-এর License ঝুঁকি ও Dependency License Check বিবেচনা করা।

---

## ৬. Success Metrics (KPIs)

| Metric | কীভাবে মাপা হবে | লক্ষ্য |
|---|---|---|
| Task Completion Rate | নির্দিষ্ট Benchmark Set (ন্যূনতম ২০টি, বিভিন্ন কঠিনতা), যেখানে Acceptance Criteria Pass করে | ≥ ৮০% (M1-এ ≥ ৫০% `[প্রস্তাবিত]`) |
| First-pass Test Rate | প্রথম চেষ্টায় Test Pass করা Task-এর শতাংশ | ≥ ৬০% |
| Within-2-tries Test Rate | ২য় চেষ্টা পর্যন্ত | ≥ ৮০% |
| Approval Acceptance Rate | User যত PR বিনা পরিবর্তনে Approve করেন | Baseline নিয়ে লক্ষ্য ঠিক হবে |
| Cost per Task | Trace থেকে মাপা | Cost Limit-এর নিচে, গড় লক্ষ্য নির্ধারণ হবে |
| Time per Task | শুরু থেকে PR পর্যন্ত | Baseline নিয়ে নির্ধারণ |
| Secret Leak | Secret Scanner-এর Detection ও Red-team Test | ০ ঘটনা; Release-এর আগে Test বাধ্যতামূলক |
| Escalation Rate | `needs_human` হওয়া Task-এর শতাংশ | পর্যবেক্ষণ |
| Rollback Rate | Deploy-এর পর Rollback | পর্যবেক্ষণ |

---

## ৭. Out of Scope (M1 MVP-এর জন্য)

শুরুতে **M1 (MVP)**-তে নিচের বিষয়গুলো থাকবে **না**, যাতে দ্রুত Core Agent তৈরি করা যায়:
- **Billing & Subscription:** কোনো পেমেন্ট গেটওয়ে বা সাবস্ক্রিপশন সিস্টেম।
- **Full SaaS RBAC:** জটিল Role/Permission ম্যানেজমেন্ট (শুরুতে শুধু Basic Auth ও `organization_id` থাকবে)।
- **Multi-region Cloud Runner:** একাধিক রিজিয়নে অটো-স্কেলিং ক্লাউড রানার।
- **Full Web Dashboard:** জটিল UI/Analytics চার্ট (শুরুতে CLI বা সহজ Approval API-তেই চলবে)।

---

## ৮. Release Milestones (সংশোধিত) ও Acceptance Criteria

| Milestone | অন্তর্ভুক্ত | লক্ষ্য | Acceptance Criteria (Done Criteria) |
|---|---|---|---|
| **M1: Core Engine (MVP)** | Phase 0 + 1; FR-1 (মৌলিক Auth), FR-3, FR-4 (একটি Coding Agent), FR-6 (API/CLI Approval), NFR-1 মৌলিক | একটি Single Coding Agent দিয়ে ছোট Feature, Approval সহ, End-to-End | - TypeScript, Zod, Logging ও Basic Auth চালু<br>- একটি Coding Agent `Task → Plan → Tool → Observe` লুপে একটি ফাইল তৈরি করে টেস্ট পাস করাতে পারবে এবং API/CLI-তে Approval নেবে |
| **M2: Durable & Safe** | Phase 2 + 3; FR-2, FR-5, FR-7, FR-8 | PostgreSQL State, Multi-Model Router, Docker Sandbox, Auto PR | - PostgreSQL-এ Workflow State সেভ ও Resume হবে<br>- কোড Docker Sandbox + Git Worktree-তে চলে অটো PR তৈরি করবে<br>- অন্তত ২টি Model-এর মধ্যে Fallback কাজ করবে |
| **M3: Full Multi-Agent** | Phase 4 + 5; FR-9, FR-11, FR-12 | সব Specialist Agent, `pgvector` Memory, Observability, Evals | - Clarifier → Architect → QA → Coder → Debug → Reviewer পুরো ফ্লো চলবে<br>- ন্যূনতম ২০টি Benchmark Task-এ ৮০%+ সফলতা ও Cost/Trace লগ থাকবে |
| **M4: Production & SaaS** | Phase 6 + 7; FR-10, পূর্ণ RBAC, Billing | Dashboard UI, Staging → Production, RBAC | - Dashboard থেকে Diff দেখে Approve/Reject করা যাবে<br>- Staging Health Check-এর পর Production-এ নিরাপদ Deploy হবে |

**বদল কেন:** আগের M1-এ "Single Agent" বলা থাকলেও FR-এ সব Agent ছিল, আর Approval-এর UI M4-তে থাকায় M1-এ Approval দেওয়ার উপায় ছিল না।

---

## ৮. Risks ও Mitigation *(নতুন)*

| Risk | Mitigation |
|---|---|
| AI ভুল বা অসম্পূর্ণ Code লেখে | Test-first, Reviewer, Human Approval |
| Prompt Injection | Permission Tier, Data/Instruction আলাদা, Approval |
| Local Runner-এ ক্ষতিকর Command | Allowlist, Sandbox, Job Signing |
| Cost বেড়ে যাওয়া | Per-task ও Per-project Limit, Cheap-model Routing |
| Provider Down/Policy বদল | Fallback Chain, Adapter Pattern |
| Scope বড় হয়ে যাওয়া | Milestone অনুযায়ী ছোট ধাপ |

---

## ৯. Open Questions (সিদ্ধান্ত দরকার)

1. **Database:** MongoDB (Starter v0.1) থেকে PostgreSQL-এ যাবেন কি না? এই PRD PostgreSQL ধরেছে, তাই Starter-এর Model পুনরায় লিখতে হবে।
2. Workflow Engine: BullMQ, Temporal নাকি LangGraph?
3. Deploy Target কী? (VPS + Docker, নাকি Cloud Platform)
4. প্রথম Release-এ কোন Language/Framework সাপোর্ট?
5. শুধু নিজের জন্য, নাকি পরে SaaS? (M4 নির্ভর করে)
6. Cost, Time ও Retry-র চূড়ান্ত ডিফল্ট মান কত?
7. Performance লক্ষ্য (Response Time, একসাথে কয়টি Task)?
