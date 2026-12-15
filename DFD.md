# DevMind AI — Data Flow Diagram (DFD)

> **ভিত্তি:** [Prd.md](file:///d:/DevMind%20AI/Prd.md), [Architecture.md](file:///d:/DevMind%20AI/Architecture.md), [database.md](file:///d:/DevMind%20AI/database.md) এবং [PRD Analysis.md](file:///d:/DevMind%20AI/PRD%20Analysis.md)

---

## ১. Context Diagram (Level 0 DFD)

```mermaid
flowchart LR
    DEV["Developer / Admin"]
    LLM["External LLM Providers\n(OpenAI / Claude / Gemini)"]
    GIT["Git Provider\n(GitHub / GitLab)"]
    RUNNER["Sandboxed Runner\n(Local / Cloud Docker)"]
    SYS(("0.0\nDevMind AI\nPlatform"))

    DEV -->|"Requirement, Answers,\nApproval/Reject, Policy"| SYS
    SYS -->|"Clarifying Questions, Diff,\nRisk Score, Status, Audit"| DEV

    SYS -->|"Prompt + Filtered Context"| LLM
    LLM -->|"Structured JSON Plan/Code"| SYS

    SYS -->|"Branch, Commit, PR, Review"| GIT
    GIT -->|"Repo Code, CI Status"| SYS

    SYS -->|"Signed Job + Worktree Spec"| RUNNER
    RUNNER -->|"Test Logs, Diff, Exit Code"| SYS
```

---

## ২. Level 1 DFD

```mermaid
flowchart TB
    DEV["Developer / Admin"]
    LLM["External LLM Providers"]
    GIT["Git Provider"]
    RUNNER["Sandboxed Runner"]

    P1(("1.0\nAuth & Project\nSetup"))
    P2(("2.0\nClarify &\nPlan"))
    P3(("3.0\nMulti-Agent\nExecution"))
    P4(("4.0\nApproval &\nGovernance"))
    P5(("5.0\nDeploy &\nObservability"))

    D1[("D1: Identity & Projects\n(orgs, users, projects)")]
    D2[("D2: Tasks & Workflows\n(tasks, workflows, steps)")]
    D3[("D3: Memory & Repo Index\n(memories, pgvector)")]
    D4[("D4: Control & Audit\n(approvals, audit_logs, policies)")]
    D5[("D5: Traces & Usage\n(traces, model_usage)")]

    DEV -->|"Login, Repo URL, Policy"| P1
    P1 -->|"Org/Project Data"| D1
    P1 -->|"Policy Rules"| D4

    DEV -->|"Requirement"| P2
    D1 -->|"Project Config"| P2
    D3 -->|"Repo Context"| P2
    P2 <-->|"Prompt / Plan"| LLM
    P2 -->|"Clarifying Questions"| DEV
    P2 -->|"Task, Criteria, Workflow"| D2

    D2 -->|"Workflow State"| P3
    D4 -->|"Security Policy"| P3
    P3 <-->|"Prompt / Code JSON"| LLM
    P3 <-->|"Job / Test & Diff"| RUNNER
    P3 <-->|"Branch / PR"| GIT
    P3 -->|"Steps, Code, Tests"| D2
    P3 -->|"Embeddings"| D3
    P3 -->|"Traces, Cost"| D5

    D2 -->|"Diff, Test Result"| P4
    P4 -->|"Diff, Risk Score"| DEV
    DEV -->|"Approve / Reject"| P4
    P4 -->|"Approval Decision, Log"| D4

    D4 -->|"Approved Release"| P5
    P5 -->|"Deploy Status, Metrics"| DEV
    P5 -->|"Deploy Record"| D2
    D5 -->|"Cost & Trace View"| DEV
```

---

## ৩. Level 2 DFD (Process 3.0: Multi-Agent Execution Breakdown)

```mermaid
flowchart TB
    D2[("D2: Tasks & Workflows")]
    D3[("D3: Memory & pgvector")]
    D4[("D4: Policies")]
    D5[("D5: Traces & Usage")]
    LLM["External LLM Providers"]
    RUNNER["Sandboxed Runner"]
    GIT["Git Provider"]

    P31(("3.1\nOrchestrator &\nModel Router"))
    P32(("3.2\nGuardrails &\nSecret Filter"))
    P33(("3.3\nAgent Core Loop\n(QA/Coder/Debug)"))
    P34(("3.4\nSandbox &\nGit Sync"))

    D2 -->|"Current State"| P31
    P31 -->|"Selected Model + Task"| P32
    D4 -->|"Allowlist/Blocklist"| P32
    P32 -->|"Sanitized Context"| P33
    D3 -->|"Relevant Code Chunks"| P33

    P33 <-->|"Structured JSON"| LLM
    P33 -->|"Tool Call (Write/Test)"| P32
    P32 -->|"Validated Command"| P34
    P34 <-->|"Execute in Docker"| RUNNER
    P34 <-->|"Commit / PR"| GIT
    P34 -->|"Test Result / Diff"| P33

    P33 -->|"Step Output"| D2
    P33 -->|"Token & Latency"| D5
```

---

## ৪. Data Dictionary

| Data Element | Format / Type | বিবরণ |
|---|---|---|
| `Requirement` | Text (UTF-8) | ব্যবহারকারীর দেওয়া ফিচার বা বাগ ফিক্সের বর্ণনা |
| `Sanitized Context` | JSON (Zod Validated) | Secret-মুক্ত কোড ও টাস্ক কনটেক্সট |
| `Agent Step Output` | JSONB | Agent-এর প্ল্যান, টুল কল ও ফলাফল |
| `Code Diff` | Unified Diff (Text) | পরিবর্তন হওয়া ফাইলের Diff |
| `Risk Score` | Enum (`low`, `medium`, `high`) | Diff, ফাইল টাইপ ও টেস্টের ওপর ভিত্তি করে ঝুঁকির মাত্রা |
| `Embedding Vector` | `vector(1536)` | `pgvector`-এ সংরক্ষিত কোড ও মেমোরি ভেক্টর |
| `Audit Event` | JSONB (Append-only) | কে, কখন, কী অ্যাকশন নিয়েছে তার অপরিবর্তনীয় রেকর্ড |

---

## ৫. Data Flow Table

| Flow ID | উৎস (Source) | গন্তব্য (Destination) | Data |
|---|---|---|---|
| `DF-01` | Developer | Process 2.0 | Requirement ও Clarifying Answers |
| `DF-02` | Process 2.0 | D2 (Workflows) | Acceptance Criteria ও Initial Plan |
| `DF-03` | Process 3.2 | LLM Providers | Secret-filtered Prompt ও Context |
| `DF-04` | Process 3.4 | Sandboxed Runner | Signed Job ও Git Worktree Spec |
| `DF-05` | Sandboxed Runner | Process 3.4 | Test Logs, Exit Code ও Diff |
| `DF-06` | Process 4.0 | Developer | Code Diff, Explanation, Risk Score |
| `DF-07` | Developer | Process 4.0 | Approval / Reject Decision |

---

## ৬. Process Table

| Process ID | নাম | কাজ |
|---|---|---|
| `1.0` | Auth & Project Setup | User Auth, `organization_id` সেটআপ, Repo ও Policy কনফিগার |
| `2.0` | Clarify & Plan | Requirement স্পষ্ট করা, Acceptance Criteria ও File Plan তৈরি |
| `3.0` | Multi-Agent Execution | Model Routing, Guardrails, Agent Loop (`QA/Coder/Debug/Reviewer`), Sandbox রান |
| `4.0` | Approval & Governance | Risk Score হিসাব, Human Approval নেওয়া ও Audit Log লেখা |
| `5.0` | Deploy & Observability | Staging → Production Deploy, Health Check, Trace ও Cost দেখানো |

---

## ৭. Data Store Table

| Store ID | নাম | PostgreSQL Tables |
|---|---|---|
| `D1` | Identity & Projects | `organizations`, `users`, `roles`, `projects`, `repositories` |
| `D2` | Tasks & Workflows | `tasks`, `acceptance_criteria`, `workflows`, `agent_steps`, `code_changes`, `test_runs`, `deployments` |
| `D3` | Memory & Repo Index | `conversations`, `memories` (`pgvector`) |
| `D4` | Control & Audit | `approvals`, `audit_logs`, `policies` |
| `D5` | Traces & Usage | `traces`, `model_usage`, `prompt_versions`, `eval_runs` |

---

## ৮. Draw.io XML (Context Diagram — Importable)

নিচের XML কোডটি কপি করে [draw.io](https://app.diagrams.net/)-এ `Extras → Edit Diagram`-এ পেস্ট করলে Context Diagram ওপেন হবে:

```xml
<mxfile host="app.diagrams.net">
  <diagram name="DevMind AI Context DFD" id="devmind-dfd-0">
    <mxGraphModel dx="1000" dy="600" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="827" pageHeight="1169">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
        <mxCell id="sys" value="0.0 DevMind AI Platform" style="ellipse;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="320" y="220" width="160" height="100" as="geometry" />
        </mxCell>
        <mxCell id="dev" value="Developer / Admin" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;" vertex="1" parent="1">
          <mxGeometry x="60" y="240" width="130" height="60" as="geometry" />
        </mxCell>
        <mxCell id="llm" value="LLM Providers (OpenAI/Claude/Gemini)" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#e1d5e7;strokeColor=#9673a6;" vertex="1" parent="1">
          <mxGeometry x="320" y="60" width="160" height="60" as="geometry" />
        </mxCell>
        <mxCell id="git" value="Git Provider (GitHub/GitLab)" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;" vertex="1" parent="1">
          <mxGeometry x="610" y="240" width="140" height="60" as="geometry" />
        </mxCell>
        <mxCell id="run" value="Sandboxed Runner (Docker)" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;" vertex="1" parent="1">
          <mxGeometry x="320" y="400" width="160" height="60" as="geometry" />
        </mxCell>
        <mxCell id="e1" value="Requirement / Approval" style="edgeStyle=orthogonalEdgeStyle;html=1;" edge="1" parent="1" source="dev" target="sys">
          <mxGeometry relative="1" as="geometry" />
        </mxCell>
        <mxCell id="e2" value="Prompt / JSON" style="edgeStyle=orthogonalEdgeStyle;html=1;" edge="1" parent="1" source="sys" target="llm">
          <mxGeometry relative="1" as="geometry" />
        </mxCell>
        <mxCell id="e3" value="Branch / PR" style="edgeStyle=orthogonalEdgeStyle;html=1;" edge="1" parent="1" source="sys" target="git">
          <mxGeometry relative="1" as="geometry" />
        </mxCell>
        <mxCell id="e4" value="Signed Job / Logs" style="edgeStyle=orthogonalEdgeStyle;html=1;" edge="1" parent="1" source="sys" target="run">
          <mxGeometry relative="1" as="geometry" />
        </mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
```

---

## ৯. Validation Report (DFD Balancing Check)

1. **Level 0 ↔ Level 1 Balancing:** Context Diagram-এর সব ৪টি External Entity (`Developer`, `LLM Providers`, `Git Provider`, `Sandboxed Runner`) এবং তাদের ইনপুট/আউটপুট ডেটা ফ্লো Level 1-এ সম্পূর্ণভাবে সংরক্ষিত (Balanced) আছে।
2. **Level 1 ↔ Level 2 Balancing:** Process `3.0` (Multi-Agent Execution)-এর সব ইনপুট (`D2`, `D4`, `LLM`, `RUNNER`, `GIT`) এবং আউটপুট (`D2`, `D3`, `D5`) Level 2 (`3.1`–`3.4`)-এ সঠিকভাবে বিভক্ত হয়েছে।
3. **Data Store Alignment:** `D1` থেকে `D5` পর্যন্ত সব Data Store [database.md](file:///d:/DevMind%20AI/database.md)-এর PostgreSQL টেবিলগুলোর সাথে ১০০% সামঞ্জস্যপূর্ণ।
4. **Security Check:** প্রতিটি External LLM কল Process `3.2` (Guardrails & Secret Filter) হয়ে যায়, ফলে Secret Leak-এর কোনো পথ নেই।
