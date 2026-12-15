# DevMind AI — PRD Analysis

> **ভূমিকা:** Senior Product Analyst + Business Analyst  
> **বিশ্লেষিত ডকুমেন্ট:** [Prd.md](file:///d:/DevMind%20AI/Prd.md), [Architecture.md](file:///d:/DevMind%20AI/Architecture.md), [IDEA.md](file:///d:/DevMind%20AI/IDEA.md)

---

## ১. Project Summary
**DevMind AI** হলো একটি **Multi-Agent AI Software Development Team** প্ল্যাটফর্ম। এটি ব্যবহারকারীর দেওয়া Requirement থেকে শুরু করে Clarify, Architecture Plan, Test-first কোডিং, Debug, Code Review, Security Scan এবং Staging → Production Deploy পর্যন্ত পুরো সফটওয়্যার ডেভেলপমেন্ট লাইফসাইকেল অটোমেট করে—তবে **মানুষের Approval ছাড়া কোনো কিছুই Merge বা Deploy হয় না**।

---

## ২. Goals (Business & Product Goals)
1. **End-to-End Automation:** ম্যানুয়াল কোডিং, টেস্টিং ও ডিবাগিংয়ের সময় কমানো।
2. **Human-Controlled Safety:** Autonomy Level (0, 1, 2) এবং Sandbox-এর মাধ্যমে নিরাপদ কোড এক্সিকিউশন নিশ্চিত করা।
3. **Model Independence:** OpenAI, Claude ও Gemini-র মধ্যে Smart Routing ও Fallback রেখে Vendor Lock-in কমানো।
4. **Measurable Quality:** Benchmark Task-এ ≥ ৮০% Completion Rate ও Cost Limit-এর ভেতরে কাজ শেষ করা।
5. **SaaS Readiness (ভবিষ্যৎ):** Multi-tenant (`organization_id`) ভিত্তির ওপর দাঁড়িয়ে ভবিষ্যতে RBAC ও Billing যুক্ত করা।

---

## ৩. Actors (সিস্টেমের সাথে যুক্ত সব পক্ষ)

| Actor | ধরন | ভূমিকা |
|---|---|---|
| **Developer / User** | Human | Requirement দেয়, Clarifier-এর প্রশ্নের উত্তর দেয়, Diff দেখে Approve/Reject করে |
| **Organization Admin** | Human | Autonomy Level, Cost Limit, Policy ও Team Member ম্যানেজ করে |
| **AI Agents (Team)** | System / AI | Clarifier, Architect, Coder, QA, Debug, Reviewer, Security |
| **Orchestrator** | System | Task ভাগ করা, State Machine চালানো, Model Routing ও Retry নিয়ন্ত্রণ |
| **Sandboxed Runner** | System | Local PC বা Cloud VPS-এ Docker + Git Worktree-তে কোড ও টেস্ট চালায় |
| **External LLM Providers** | External | OpenAI, Anthropic (Claude), Google (Gemini) |
| **Git Provider (GitHub/GitLab)** | External | Branch, Commit, PR তৈরি ও CI Status প্রদান |

---

## ৪. User Types (ব্যবহারকারীর ধরন)

1. **Solo Developer / Indie Hacker:** দ্রুত ফিচার ও বাগ ফিক্স করতে চায় (M1-এর প্রধান ইউজার)।
2. **Startup / Engineering Team:** PR Review, Test Generation ও রুটিন ডেভেলপমেন্ট অটোমেট করতে চায়।
3. **Enterprise / SaaS Customer (M4):** Strict RBAC, Audit Log, Data Isolation ও Cost Governance চায়।

---

## ৫. Functional Requirements (সারসংক্ষেপ ও বিশ্লেষণ)

- **FR-1 (Org & Project):** Multi-tenant `organization_id`, Git Repo কানেকশন, প্রতি Task-এ আলাদা Branch।
- **FR-2 (Clarify & Plan):** Clarifier প্রশ্ন করে Acceptance Criteria বানায়; Architect ফাইল প্ল্যান দেয়।
- **FR-3 (Agent Core Loop):** Bounded Loop (`Plan → Tool → Observe → Retry`), Zod JSON Validation, Durable State।
- **FR-4 (Test-first & Git):** আগে Test, পরে Code, ফেল করলে Debug, শেষে Auto PR + AI Review।
- **FR-5 & FR-6 (Approval & Autonomy):** Level 0/1/2 অনুযায়ী Approval; Diff, Explanation, Test Result ও Risk Score প্রদর্শন।
- **FR-7 (Sandboxed Runner):** Local/Cloud Runner, WebSocket যোগাযোগ, Docker + Git Worktree।
- **FR-8 (Multi-Model Router):** OpenAI/Claude/Gemini Routing ও Fallback।
- **FR-9 (Repo Intelligence & Memory):** `pgvector` Embedding Search, File Tree, Symbol Map।
- **FR-10 (Deployment):** Staging → Health Check → Production Approval → Auto/One-click Rollback।
- **FR-11 & FR-12 (Observability & Evals):** Trace, Replay, Cost Tracking, Prompt Versioning ও Benchmark Eval।

---

## ৬. Non-Functional Requirements (NFR)

- **Security:** Secret Isolation (AI Context-এ Secret নয়), Secret Scanning, Prompt Injection Mitigation, Allowlist-first Command Policy, Sandbox Hardening, Network Allowlist।
- **Reliability:** PostgreSQL (`pgvector` + `JSONB`) ACID Transaction, Orchestrator Restart-এ কাজ না হারানো।
- **Bounded Execution:** প্রতি Task-এ Max Retry (৩-৫), Max Token, Time Limit ও Cost Limit।
- **Performance & Availability:** Background Job-এ দীর্ঘ Agent Run ও Live Progress Stream।
- **Privacy & Compliance:** Customer Code AI Training-এ ব্যবহার না হওয়া, Data Retention Policy ও License Check।

---

## ৭. Business Rules (ব্যবসায়িক নিয়মাবলি)

1. **No Unapproved Merge/Deploy:** মানুষের Approval ছাড়া কোনো কোড Main Branch-এ Merge বা Production-এ Deploy হবে না।
2. **Test-First Rule:** কোড লেখার আগে QA Agent-কে অবশ্যই টেস্ট লিখতে হবে।
3. **Staging Before Production:** Production Deploy-এর আগে Staging Deploy ও Health Check পাস করা বাধ্যতামূলক।
4. **Migration Separation:** Database Schema Migration-এর জন্য সাধারণ কোড Deploy-এর চেয়ে আলাদা Approval লাগবে।
5. **Hard Cost & Retry Cap:** নির্ধারিত Cost Limit বা Retry Limit (৩-৫ বার) পার হলে Agent স্বয়ংক্রিয়ভাবে থেমে `needs_human` স্ট্যাটাসে যাবে।
6. **Tenant Isolation:** এক Organization-এর কোনো ডেটা, Memory বা Trace অন্য Organization দেখতে পাবে না।

---

## ৮. Assumptions (অনুমানসমূহ)

1. ব্যবহারকারীর কাছে অন্তত একটি LLM Provider-এর (OpenAI/Claude/Gemini) বৈধ API Key আছে।
2. প্রজেক্টের কোডবেস Git-এ হোস্ট করা (GitHub/GitLab) এবং তাতে Automated Test চালানোর ব্যবস্থা আছে।
3. Local Runner ব্যবহার করলে ব্যবহারকারীর মেশিনে Docker ও Git ইনস্টল করা আছে।
4. PostgreSQL 16+ (`pgvector` সহ) ডেটাবেস হিসেবে ব্যবহার করা হচ্ছে।

---

## ৯. Missing Requirements (PRD-তে যা এখনো অস্পষ্ট বা অনুপস্থিত)

বিশ্লেষণ করে নিচের গ্যাপগুলো পাওয়া গেছে, যা ডেভেলপমেন্টের আগে বা M1/M2-তে ঠিক করা দরকার:

1. **Onboarding & Repo Setup Flow:** প্রথমবার ব্যবহারকারী কীভাবে GitHub OAuth বা PAT দিয়ে Repo কানেক্ট করবেন এবং `.env` / Secret Vault-এ কী দেবেন তার ধাপগুলো অস্পষ্ট।
2. **Notification & Escalation Channel:** Agent যখন `needs_human` অবস্থায় আটকে যাবে বা Approval চাইবে, তখন ইউজার কীভাবে নোটিফিকেশন পাবেন (Email, Slack, Webhook, নাকি শুধু Dashboard)?
3. **Concurrency & Conflict Resolution:** একই প্রজেক্টে একসাথে একাধিক Task চললে (Parallel Workflows) Git Merge Conflict কীভাবে হ্যান্ডেল হবে তা উল্লেখ নেই।
4. **Error & Timeout Recovery UX:** Runner হঠাৎ Disconnect হলে বা Docker Crash করলে ইউজার কীভাবে তা Retry বা Cancel করবেন তার স্পষ্ট নিয়ম নেই।
5. **API Rate Limit & Quota Handling:** ইউজার-লেভেল বা Org-লেভেল API Rate Limit ও Concurrent Task Limit (যেমন একসাথে কয়টি Agent চলবে) নির্ধারিত নেই।
6. **Open Questions-এর চূড়ান্ত সিদ্ধান্ত:** [Prd.md](file:///d:/DevMind%20AI/Prd.md)-এর ৯ নম্বর সেকশনের Workflow Engine (BullMQ vs Temporal), Deploy Target ও প্রথম Supported Language-এর সিদ্ধান্ত এখনো বাকি।
