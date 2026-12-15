# DevMind AI — API Specification

> **ভিত্তি:** [Architecture.md](file:///d:/DevMind%20AI/Architecture.md), [Prd.md](file:///d:/DevMind%20AI/Prd.md) এবং [database_schema.md](file:///d:/DevMind%20AI/database_schema.md)

---

## ১. সাধারণ নিয়মাবলি (Conventions)

- **Base URL:** `https://api.devmind.ai/v1` (Local: `http://localhost:4000/v1`)
- **Authentication:** `Authorization: Bearer <JWT_TOKEN>`
- **Multi-tenancy:** প্রতিটি রিকোয়েস্টে JWT থেকে `organization_id` ভেরিফাই করা হবে।
- **Validation:** সব Request Body **Zod** দিয়ে ভ্যালিডেট হবে।

### Standard Error Response
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input payload",
    "details": [{ "field": "requirement", "issue": "Required" }]
  }
}
```

---

## ২. REST API Endpoints

### ২.১ Auth & Organization
| Method | Endpoint | কাজ |
|---|---|---|
| `POST` | `/auth/register` | নতুন Organization ও Admin User তৈরি |
| `POST` | `/auth/login` | Email/Password দিয়ে JWT টোকেন নেওয়া |
| `GET` | `/orgs/me` | বর্তমান Organization ও User তথ্য দেখা |

### ২.২ Projects & Repositories
| Method | Endpoint | কাজ |
|---|---|---|
| `POST` | `/projects` | নতুন Project তৈরি (`name`, `autonomy_level`, `cost_limit_usd`) |
| `GET` | `/projects` | অর্গানাইজেশনের সব Project তালিকা |
| `POST` | `/projects/:id/repos` | Git Repository কানেক্ট করা (`provider`, `repo_url`, `default_branch`) |

### ২.৩ Tasks & Workflows
| Method | Endpoint | কাজ |
|---|---|---|
| `POST` | `/tasks` | নতুন Requirement দিয়ে Task ও Workflow শুরু করা |
| `GET` | `/tasks/:id` | Task-এর বর্তমান স্ট্যাটাস, Acceptance Criteria ও Workflow দেখা |
| `POST` | `/tasks/:id/clarify` | Clarifier Agent-এর প্রশ্নের উত্তর দেওয়া |
| `GET` | `/workflows/:id/steps` | প্রতিটি Agent Step-এর Input, Output ও Tool Call দেখা |

**Example: `POST /tasks`**
```json
// Request
{
  "projectId": "uuid",
  "title": "Add JWT Auth",
  "requirement": "Express API-তে JWT login ও middleware যোগ করো"
}

// Response (201 Created)
{
  "taskId": "uuid",
  "workflowId": "uuid",
  "status": "running",
  "currentState": "CLARIFY"
}
```

### ২.৪ Human-in-the-loop Approvals
| Method | Endpoint | কাজ |
|---|---|---|
| `GET` | `/approvals/pending` | পেন্ডিং থাকা সব Approval রিকোয়েস্ট দেখা |
| `POST` | `/approvals/:id/decide` | কোড Merge বা Deploy-এ `approved` / `rejected` সিদ্ধান্ত দেওয়া |

**Example: `POST /approvals/:id/decide`**
```json
// Request
{
  "decision": "approved",
  "comment": "Diff এবং Test Result ঠিক আছে।"
}
```

### ২.৫ Deployments
| Method | Endpoint | কাজ |
|---|---|---|
| `POST` | `/workflows/:id/deploy` | `staging` অথবা `production`-এ Deploy শুরু করা |
| `POST` | `/deployments/:id/rollback` | সমস্যা হলে আগের ভার্সনে Rollback করা |

### ২.৬ Observability & Evals
| Method | Endpoint | কাজ |
|---|---|---|
| `GET` | `/workflows/:id/traces` | Agent-এর ধাপগুলোর Trace ও Latency দেখা |
| `GET` | `/workflows/:id/usage` | Token ও Cost (`model_usage`) হিসাব দেখা |
| `POST` | `/evals/run` | Benchmark Task সেট চালানো |

---

## ৩. WebSocket Protocol (Orchestrator ↔ Runner)

Local ও Cloud Runner-গুলো Orchestrator-এর সাথে **WebSocket** (`wss://api.devmind.ai/ws/runner?token=<RUNNER_TOKEN>`) দিয়ে যুক্ত থাকবে।

| Event Name | দিক (Direction) | Payload |
|---|---|---|
| `JOB_ASSIGNED` | Orchestrator → Runner | `{ jobId, workflowId, repoUrl, branch, commands, signature }` |
| `JOB_LOG` | Runner → Orchestrator | `{ jobId, stream: "stdout" \| "stderr", chunk }` |
| `JOB_RESULT` | Runner → Orchestrator | `{ jobId, exitCode, diff, testSummary }` |
| `HEARTBEAT` | Runner ↔ Orchestrator | `{ runnerId, timestamp }` |
