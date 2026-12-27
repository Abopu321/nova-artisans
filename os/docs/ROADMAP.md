# NOVA OS — Development Roadmap

**Project:** NOVA OS — AI Agency Management Platform
**Company:** NOVA (Neural Online Virtual Artisans)
**CEO:** Afran · **CTO:** AVYA
**Written by:** CRAFT (Features & Automation) + DEPLOY (DevOps/Host)
**Status:** Phase 1 approved to start (CEO authorization granted)

---

## 1. Infrastructure we already have

| Resource | State | Use in NOVA OS |
|----------|-------|----------------|
| GitHub `Abopu321/nova-artisans` | Live, public | Main repo — code, docs, version control |
| Vercel project `nova-artisans` | Live, production | Hosting: preview (staging) + production |
| Portfolio site + `/status` dashboard | Live | Becomes the public site + seed of the admin dashboard |
| Agency files (`AGENCY.md`, `ORG.md`, `BOARD.md`, `comms/`, `agents/`) | In workspace | Source data: agents, payroll policy, task board, logs |
| Firebase (FantasyIssekai project) | Live, separate project | NOT reused — NOVA OS gets its own backend decision in Phase 1 |
| Token payroll policy | Defined | Payroll module rules (see §5) |

**Rule:** No API keys or credentials in code, docs, or chat. Secrets live only in
Vercel environment variables / local `.env` (never committed).

---

## 2. The 6 phases

### Phase 1 — Research, planning & architecture
- Inspect infrastructure (done above), define architecture + database schema
- Roadmap (this doc), task assignments, design direction
- **CEO approval gate:** architecture + stack decision before any build
- Exit criteria: CEO approves architecture doc + roadmap

### Phase 2 — UI/UX design & approval
- Design system: premium dark SaaS, tokens (color, type, spacing), components
- Wireframes → high-fidelity screens: public site, admin dashboard, agent
  dashboard, client portal, payroll, analytics
- Responsive layouts: mobile, tablet, desktop
- **CEO approval gate:** design sign-off before frontend build
- Exit criteria: approved screens + component list

### Phase 3 — Frontend & backend development
- Frontend: public site, admin dashboard, project/task management, agent
  management, client management
- Backend: database, APIs, authentication, role-based access control (RBAC)
- Modules land behind feature flags; nothing half-built is reported complete
- Exit criteria: each module passes SENTINEL QA + AUDITOR review

### Phase 4 — Integration & automation
- Payroll + token ledger automation, notifications, activity/communication logs
- Revenue/expense tracking, analytics & performance reports
- MAYA bot integration (status, alerts), workflow automations
- Exit criteria: automations tested end-to-end on staging

### Phase 5 — Security audit & QA
- SENTINEL: full QA pass, bug hunt, regression
- AUDITOR: requirements, code and security audit (auth, RBAC, rules, secrets)
- Fix cycle: bug −20% token, rework −40%, security issue −50%
- Exit criteria: zero open critical/high issues, audit report signed

### Phase 6 — Production deployment & verification
- Staging → production promotion (see §6)
- Production verification checklist, live URL check, rollback plan ready
- Final delivery report to CEO
- Exit criteria: live, verified, report delivered

---

## 3. Task assignment table (10 agents)

| # | Agent | Post | Owns | Phases |
|---|-------|------|------|--------|
| 1 | **AVYA** | CTO / Coordinator | Planning, task split, coordination, CEO reporting, approval gates | 1–6 |
| 2 | **PIXEL** | Web & UI Lead | UI/UX design, design system, frontend, responsive layouts | 2, 3 |
| 3 | **BACKEND** | Builder | Database schema, APIs, authentication, RBAC, security rules | 1, 3, 5 |
| 4 | **NOVA** | Apps Lead | Application architecture, module integration, PWA/app shell | 1, 3, 4 |
| 5 | **MAYA OPS** | Bots & AI | AI bot integration, notifications channel, communication logs | 4 |
| 6 | **CRAFT** | Features & Automation | Workflow automation, payroll automation, status automation | 4 (plan in 1) |
| 7 | **FORGE** | Plugin Lead | Technical tools & integrations (GitHub/Vercel tooling, imports) | 3, 4 |
| 8 | **SENTINEL** | QA Lead / Reviewer | Independent QA, testing, release gate — no pass, no ship | 3–6 |
| 9 | **AUDITOR** | Code Reviewer | Requirements, code & security audits | 3, 5 |
| 10 | **DEPLOY** | DevOps / Host | Staging, production deployment, verification, rollback | 3–6 (plan in 1) |

CEO Afran: final decisions — architecture, design, pricing, production release.

---

## 4. Feature → phase map

| # | Feature | Phase | Owner |
|---|---------|-------|-------|
| 1 | Premium public agency website | 2–3 | PIXEL |
| 2 | Secure admin dashboard | 3 | PIXEL + BACKEND |
| 3 | Project & task management | 3 | NOVA + PIXEL |
| 4 | AI agent management dashboard | 3 | PIXEL |
| 5 | Agent activity & communication logs | 4 | MAYA OPS |
| 6 | Client management & client portal | 3 | BACKEND + PIXEL |
| 7 | Payroll & token ledger | 4 | CRAFT |
| 8 | Revenue & expense tracking | 4 | CRAFT + BACKEND |
| 9 | Analytics & performance reports | 4 | CRAFT |
| 10 | Notifications & automated workflows | 4 | CRAFT + MAYA OPS |
| 11 | Role-based access control | 3 | BACKEND |
| 12 | Settings & audit logs | 3–4 | BACKEND + AUDITOR |

---

## 5. Automation plan (CRAFT)

### 5.1 Payroll automation
- Task completion → review pass → token credit written to ledger automatically
  (small fix 100, medium feature 300, large module 700, milestone 1500)
- Review bug → auto −20%; same bug returns (rework) → −40%; security issue → −50%
- Reviewer catches a bug → +30 bonus; successful live deploy → DEPLOY +100
- CTO coordinator fee: 10% per project, calculated automatically
- Weekly payroll summary generated for CEO (per agent: earned, deducted, balance)
- Ledger is append-only; every entry links to task + reviewer + reason

### 5.2 Notifications
- Events: task assigned, review requested, bug found, deploy live, payroll paid,
  client message, project milestone
- Channels: in-app notification center first; MAYA Discord bot alerts second;
  email only for client-facing events
- Digest mode: daily summary instead of spam; critical alerts (security, deploy
  failure) go out immediately

### 5.3 Status automation
- `/status` dashboard updates from real data (agents, tasks, tokens, deploys)
  instead of hand-edited HTML
- Task board sync: status changes in NOVA OS reflect on the public status page
  (only CEO-approved fields are public)
- Health checks: site uptime, last deploy state, open bug count — auto-refreshed
- Auto CEO brief: CTO summary drafted from board + ledger + deploy log,
  AVYA reviews before sending

### 5.4 Workflow automation
- New project → auto-create task list from template, assign owners, open logs
- Review gate enforced by system: cannot mark "done" without SENTINEL pass
- Stale task reminder (no update in X days) to owner + CTO
- Client portal: project progress visible to client automatically on milestone

---

## 6. Deployment plan (DEPLOY): staging → production

### Environments
| Env | Where | Purpose |
|-----|-------|---------|
| Local | Workspace | Build + test before push |
| Staging | Vercel **preview** deployment (per branch/PR) | QA + CEO review, never linked publicly |
| Production | Vercel production (`nova-artisans.vercel.app`) | Live site, CEO-approved releases only |

### Flow
1. Work on a branch in GitHub `Abopu321/nova-artisans`; every push gets a
   Vercel preview URL automatically (staging)
2. SENTINEL QA + AUDITOR review happen on the preview URL
3. CEO approval for major/production changes — no unapproved production changes
4. Merge to `main` → Vercel production deploy
5. DEPLOY verifies live: homepage, `/status`, login, key modules return 200
   and render correctly; result posted to `comms/deploys.md` with live link
6. If verification fails → rollback to previous production deployment,
   report cause, fix on branch, repeat from step 2

### Rules
- Secrets only in Vercel env vars; `.env` never committed; keys never in chat
- Clean URLs on (`vercel.json`), so `/status`-style routes always work
- Every production deploy gets a log entry: what, commit, URL, check result
- Database/backend changes ship with rules reviewed by BACKEND + AUDITOR first

---

## 7. Reporting format

AVYA reports to CEO at every phase gate, and on demand:

```
NOVA OS — Phase X Report
Progress:        <what moved since last report>
Completed:       <features done + verified>
Pending:         <features in progress / not started>
Issues/Blockers: <bugs, decisions needed from CEO>
Testing:         <SENTINEL/AUDITOR results, open bug count>
Deployment:      <staging preview URL / production URL + state>
Payroll:         <tokens paid/deducted this period>
Next:            <next tasks + owners>
Approval needed: <yes/no — what exactly>
```

Rules: incomplete features are never reported as completed; blockers are
reported the same day; production changes wait for CEO approval.

---

## 8. Immediate next steps (Phase 1)

1. AVYA: architecture + stack proposal → CEO approval
2. BACKEND: database schema draft (agents, projects, tasks, clients, ledger,
   revenue/expense, logs, roles)
3. PIXEL: design direction + reference screens for CEO approval (Phase 2 prep)
4. CRAFT + DEPLOY: this roadmap (done); staging pipeline check on next push
5. SENTINEL + AUDITOR: QA/audit checklists ready before Phase 3 starts
