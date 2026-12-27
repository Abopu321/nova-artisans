# NOVA OS — System Architecture (Phase 1)

**Project:** NOVA OS — AI Agency Management Platform
**Agency:** NOVA (Neural Online Virtual Artisans) · CEO Afran · CTO AVYA
**Author:** BACKEND agent · **Status:** Phase 1 proposal — CEO approval required before production changes
**Date:** 2026-12-28

> No secrets, API keys, or credentials are stored in this document or in the repo.
> All secret values live only in Firebase/Vercel environment settings and local `.env` files (never committed).

---

## 1. Goals & Scope

NOVA OS manages the whole agency in one place:

1. Premium public agency website (already live: nova-artisans.vercel.app)
2. Secure admin dashboard
3. Project & task management
4. AI agent management dashboard (10 agents)
5. Agent activity & communication logs
6. Client management & client portal
7. Payroll & token ledger
8. Revenue & expense tracking
9. Analytics & performance reports
10. Notifications & automated workflows
11. Role-based access control (RBAC)
12. Settings & audit logs

**Non-goals (Phase 1):** real money payments/payouts, public sign-up, multi-agency tenancy.
Token payroll is an internal score ledger, not currency.

---

## 2. Existing Infrastructure (inspected)

| Resource | State | Reuse |
|---|---|---|
| Vercel project `nova-artisans` | Live, production | Host NOVA OS frontend (same project, `/app` route) or sibling project `nova-os` |
| GitHub repo `Abopu321/nova-artisans` | Public, main branch | Source of truth; push → deploy |
| Portfolio site (`site/index.html`, `status.html`) | Live, static | Becomes the public website module; status page data moves into DB |
| Agency docs (`AGENCY.md`, `ORG.md`, `BOARD.md`, `comms/`, `agents/`) | Markdown in workspace | Seed data for agents, payroll policy, board, comms channels |
| Firebase (FantasyIssekai project) | In use for game | **Do NOT reuse.** NOVA OS gets its own Firebase project to isolate agency data from game data |
| MAYA bot (Termux) | Running | Later: notification/communication integration via MAYA OPS |

**Decision needed from CEO:** create a new Firebase project for NOVA OS (recommended) vs reuse existing.
Recommendation: **new project** — separate rules, separate blast radius, clean billing/quotas.

---

## 3. System Architecture

```
                        ┌─────────────────────────────────────────┐
  Public visitor ─────► │  Vercel (static frontend)               │
  CEO / team ─────────► │  /            public website            │
  Client ─────────────► │  /app         admin + client portal SPA │
                        │  /status      team status (public-safe) │
                        └──────────────┬──────────────────────────┘
                                       │ Firebase JS SDK (HTTPS/WSS)
                        ┌──────────────▼──────────────────────────┐
                        │  Firebase (new project: nova-os)        │
                        │  ├─ Authentication (email/password)     │
                        │  ├─ Firestore (main database)           │
                        │  ├─ Realtime Database (presence/live)   │
                        │  ├─ Cloud Functions (privileged ops)    │
                        │  └─ Storage (attachments, avatars)      │
                        └──────────────┬──────────────────────────┘
                                       │ webhooks / bot token (server-side only)
                        ┌──────────────▼──────────────────────────┐
                        │  MAYA bot (Termux) — notifications,     │
                        │  Discord announcements (Phase 4)        │
                        └─────────────────────────────────────────┘
```

### 3.1 Frontend
- **Static site on Vercel**, no server to maintain. Public pages are plain HTML/CSS/JS (current portfolio).
- Admin/client app: single-page app under `/app`, vanilla JS modules or a light framework.
  - Recommendation: start vanilla + ES modules (matches existing codebase skills, zero build step,
    deploys by file push). Revisit a framework only if UI complexity demands it — CEO decision.
- Design system: premium dark SaaS, Inter + JetBrains Mono, one violet accent (already established).
- All data access through Firebase SDK; **frontend never holds privileged secrets**
  (Firebase web config is public by design; security comes from rules, not config secrecy).

### 3.2 Backend
- **Firestore** = main database (documents, queries, transactions for payroll).
- **Realtime Database** = only for presence / live agent status / typing-style updates (cheap, low volume).
  If presence is not needed in v1, RTDB can be skipped — keep the design but defer.
- **Cloud Functions** = privileged operations that must not run in the browser:
  - Creating users / setting custom claims (roles)
  - Payroll settlement & token deductions (atomic, audited)
  - Client portal invite emails
  - Notification dispatch (Discord/MAYA webhook)
  - Scheduled jobs (daily digest, overdue task alerts)
- **Storage** = project attachments, client files, avatars. Access via rules mirroring Firestore RBAC.

### 3.3 Environments
| Env | Frontend | Firebase | Rule |
|---|---|---|---|
| Staging | Vercel preview deployment (per push/PR) | `nova-os-staging` project (or same project, `staging/` prefix — separate project preferred) | Test everything here first |
| Production | nova-artisans.vercel.app | `nova-os` project | Only after QA pass + CEO approval |

No unapproved production changes. Every feature: staging → SENTINEL/AUDITOR review → production.

---

## 4. Database Schema (Firestore)

Conventions:
- IDs: Firestore auto-IDs unless noted. Timestamps: `createdAt`, `updatedAt` (server timestamp).
- Money: integer minor units (poisha/cents) + `currency` field. Tokens: integer.
- Soft delete: `deletedAt: null | timestamp` on user-facing records; hard delete only via Cloud Function.
- Every mutable record carries `createdBy` (uid) for audit.

### 4.1 `users/{uid}` — people who can log in
```
{
  uid, email, displayName, photoUrl,
  role: "ceo" | "cto" | "agent" | "client",
  agentId: string | null,        // links login to an AI agent record (team members)
  clientId: string | null,       // links login to a client record (portal users)
  status: "active" | "invited" | "disabled",
  lastLoginAt, createdAt, updatedAt
}
```
Role is **also** mirrored into Firebase Auth custom claims (`{ role, agentId, clientId }`) —
rules read claims, never trust the document alone. Claims are set only by Cloud Functions.

### 4.2 `agents/{agentId}` — the 10 AI agents (management records, not logins)
```
{
  name: "AVYA" | "FORGE" | ... ,
  post, department, skill, rules,
  status: "ready" | "working" | "review" | "offline",
  currentTaskId: string | null,
  tokenBalance: int,             // denormalized; source of truth = payrollLedger
  stats: { tasksDone, bugsFound, bugsCaused, reviewsDone },
  createdAt, updatedAt
}
```
Seeded from `agents/*.md` charters. `tokenBalance` changes only inside payroll transactions.

### 4.3 `clients/{clientId}`
```
{
  name, company, email, phone, country,
  status: "lead" | "active" | "paused" | "done",
  source, notes,                 // notes: internal only, never shown in portal
  portalUserIds: [uid],          // client portal logins
  createdBy, createdAt, updatedAt, deletedAt
}
```

### 4.4 `projects/{projectId}`
```
{
  name, clientId | null,         // null = internal project (e.g. NOVA OS itself)
  service: "web" | "app" | "plugin" | "bot" | "other",
  status: "planned" | "active" | "review" | "delivered" | "paused" | "cancelled",
  phase: string,                 // e.g. "Phase 2 — UI/UX"
  budget: { amount, currency } | null,
  tokenBudget: int,
  startDate, dueDate, deliveredAt,
  repoUrl, liveUrl, stagingUrl,
  members: [agentId],
  createdBy, createdAt, updatedAt, deletedAt
}
```

### 4.5 `tasks/{taskId}`
```
{
  projectId, title, description,
  status: "todo" | "doing" | "review" | "deploy" | "done" | "blocked",
  assigneeAgentId, reviewerAgentIds: [agentId],
  priority: "low" | "normal" | "high" | "urgent",
  tokenReward: int,              // 100 / 300 / 700 / 1500 per payroll policy
  dueDate, completedAt,
  createdBy, createdAt, updatedAt, deletedAt
}
```
Board columns map 1:1 to `status`. Task completion → payroll entry (see §4.7), never edited by hand.

### 4.6 `activityLogs/{logId}` — agent activity & communication
```
{
  type: "announcement" | "team-chat" | "review" | "deploy" | "task" | "system",
  channel: "announcements" | "team-chat" | "reviews" | "deploys",
  authorAgentId | null, authorUid | null,
  projectId | null, taskId | null,
  message, meta: { ... },        // small structured extras (links, verdicts)
  createdAt                      // append-only: no update/delete from clients
}
```
Mirrors today's `comms/*.md` channels. Append-only by rules.

### 4.7 `payrollLedger/{entryId}` — token ledger (append-only)
```
{
  agentId, taskId | null, projectId | null,
  type: "reward" | "deduction" | "bonus" | "adjustment",
  amount: int,                   // signed: + reward/bonus, − deduction
  reason: string,                // e.g. "Bug found in review (−20%)"
  balanceAfter: int,             // snapshot after applying
  approvedBy: uid,               // CTO/CEO
  createdAt                      // append-only; corrections = new adjustment entry
}
```
Written **only** by Cloud Function inside a transaction that also updates
`agents/{id}.tokenBalance` and `agents/{id}.stats`. Policy (from AGENCY.md):
reward 100/300/700/1500 · bug −20% · rework −40% · security −50% · reviewer bug bonus +30 ·
deploy success +100 · CTO fee 10% of project tokens.

### 4.8 `transactions/{txId}` — revenue & expenses (real money)
```
{
  kind: "revenue" | "expense",
  category: string,              // "client-payment", "hosting", "domain", "tools", ...
  amount, currency,              // minor units
  projectId | null, clientId | null,
  note, date,                    // business date (may differ from createdAt)
  createdBy, createdAt, updatedAt, deletedAt
}
```
CEO/CTO only. Clients never see this collection.

### 4.9 `notifications/{notifId}`
```
{
  audience: { type: "user" | "role" | "agent", id: string },
  title, body, link,
  read: bool, readAt,
  createdAt
}
```
Created by Cloud Functions / automation (CRAFT workflows). In-app bell + optional Discord via MAYA.

### 4.10 `auditLogs/{logId}` — security audit (append-only)
```
{
  actorUid, actorRole, action,   // "project.create", "payroll.deduct", "user.roleChange", ...
  targetType, targetId,
  before: {...} | null, after: {...} | null,   // redacted, no secrets
  ip | null, userAgent | null,   // when available via Cloud Function
  createdAt
}
```
Written by Cloud Functions for privileged actions and by rules-validated client writes where feasible.
Readable by CEO/CTO only. Never editable.

### 4.11 `settings/{docId}` — agency settings
```
settings/agency   { name, tagline, contactEmail, discordUrl, githubUrl, websiteUrl }
settings/payroll  { tiers: {small:100, medium:300, large:700, milestone:1500},
                    deductions: {bug:0.2, rework:0.4, security:0.5},
                    reviewerBonus:30, deployBonus:100, ctoFeeRate:0.1 }
settings/services { packages: [ {name, service, priceFrom, currency, features[]} ] }
```
Public website reads only `settings/agency` + `settings/services` (read-only public).

### 4.12 RTDB (optional, presence only)
```
presence/{agentId} = { status, currentTask, updatedAt }
```
Public status page may read a sanitized `publicStatus` node written by Cloud Function —
never raw internal data.

### 4.13 Indexes (initial)
- `tasks`: (projectId, status), (assigneeAgentId, status), (status, dueDate)
- `projects`: (clientId, status), (status, updatedAt)
- `payrollLedger`: (agentId, createdAt)
- `activityLogs`: (channel, createdAt), (projectId, createdAt)
- `transactions`: (kind, date), (projectId, date)
- `notifications`: (audience.id, read, createdAt)
- `auditLogs`: (actorUid, createdAt), (targetType, targetId, createdAt)

---

## 5. Authentication & RBAC

### 5.1 Auth
- Firebase Authentication, **email/password** to start (Google sign-in optional later).
- **No public sign-up.** Accounts are created/invited by CEO/CTO via Cloud Function
  (`inviteUser`) which sets custom claims and sends a password-set link.
- Password policy: Firebase default + CEO guidance; MFA recommended for CEO/CTO accounts.
- Session: Firebase ID tokens (1h, auto-refresh). Disabled users lose access via claim/status check in rules + token revocation by Function.

### 5.2 Roles
| Role | Who | Can |
|---|---|---|
| `ceo` | Afran | Everything, incl. finance, role changes, settings, delete |
| `cto` | AVYA (and any human delegate) | Projects, tasks, agents, payroll approval, clients, logs; not role changes of CEO |
| `agent` | Team member login linked to an agent record | Own tasks, activity logs, own payroll view, project read |
| `client` | Client portal login | Own projects/tasks (read + comment), own invoices/files; nothing internal |

### 5.3 Permission matrix (summary)
| Collection | ceo | cto | agent | client | public |
|---|---|---|---|---|---|
| users | RW | R (no role edit) | R self | R self | — |
| agents | RW | RW | R | — | sanitized status only |
| clients | RW | RW | R (assigned projects) | R self (no notes) | — |
| projects | RW | RW | R (member) | R (own) | — |
| tasks | RW | RW | RW (own status) | R (own project) | — |
| activityLogs | R + append | R + append | R + append | — | — |
| payrollLedger | R (write via Function) | R (approve via Function) | R own | — | — |
| transactions | RW | R | — | — | — |
| notifications | R own/all | R own | R own | R own | — |
| auditLogs | R | R | — | — | — |
| settings | RW | RW | R | R public docs | R public docs |

RW = read/write through rules-validated client calls unless noted. Payroll and claims are Function-only writes.

---

## 6. API Surface

Two layers: (A) direct Firestore access guarded by security rules (CRUD + realtime),
(B) Cloud Functions (HTTPS callable) for privileged/atomic operations.

### 6.1 Callable Cloud Functions
| Function | Caller | Purpose |
|---|---|---|
| `inviteUser({email, role, agentId?, clientId?})` | ceo/cto | Create account, set claims, send invite |
| `setUserRole({uid, role})` | ceo | Change role + claims, audit-logged |
| `disableUser({uid})` | ceo/cto | Disable login, revoke tokens |
| `completeTask({taskId, verdict})` | cto/ceo | Mark done, run payroll reward in transaction |
| `applyPayroll({agentId, type, amount, reason, taskId?})` | cto/ceo | Deduction/bonus/adjustment, atomic balance update |
| `reviewVerdict({taskId, pass, issues[]})` | reviewer/cto | Record review, auto-deduction + reviewer bonus |
| `notify({audience, title, body, link})` | system/cto | Create notifications, optional Discord dispatch |
| `clientPortalInvite({clientId, email})` | ceo/cto | Client account + claim linking |
| `dailyDigest()` (scheduled) | system | Overdue tasks, pending reviews, summary notification |
| `publishPublicStatus()` (scheduled/on-change) | system | Write sanitized status for public page |

### 6.2 Client-side data operations (rules-guarded)
- Projects/tasks/clients CRUD (role-scoped), board drag → `tasks.status` update
- Activity log append + channel subscriptions (realtime)
- Analytics: client-side aggregation for v1 (counts, sums by month/agent);
  move to scheduled Function rollups (`statsDaily/{date}`) when volume grows
- Settings read (public docs) for website; write CEO/CTO only

### 6.3 Integrations (Phase 4)
- MAYA/Discord: webhook from Cloud Function (URL in Functions config/secret manager, never in repo)
- GitHub: link repos to projects (read-only metadata first)
- Vercel: deployment status per project (read-only token in Functions secrets)

---

## 7. Security Rules (design)

Principles: deny by default · claims-based roles · validate shape & types on every write ·
append-only ledgers/logs · no client writes to payroll/audit/claims · secrets never in code or DB docs.

Firestore rules sketch (illustrative — final rules get SENTINEL/AUDITOR review + emulator tests):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    function signedIn() { return request.auth != null; }
    function role() { return request.auth.token.role; }
    function isCeo() { return signedIn() && role() == 'ceo'; }
    function isCto() { return signedIn() && role() == 'cto'; }
    function isStaff() { return isCeo() || isCto(); }
    function isAgent() { return signedIn() && role() == 'agent'; }
    function isClient() { return signedIn() && role() == 'client'; }

    match /users/{uid} {
      allow read: if isStaff() || request.auth.uid == uid;
      allow write: if isCeo();              // role/claims via Functions only
    }
    match /agents/{id} {
      allow read: if isStaff() || isAgent();
      allow write: if isStaff()
        && request.resource.data.tokenBalance == resource.data.tokenBalance; // balance: Function-only
    }
    match /clients/{id} {
      allow read: if isStaff()
        || (isClient() && request.auth.token.clientId == id);
      allow write: if isStaff();
    }
    match /projects/{id} {
      allow read: if isStaff() || isAgent()
        || (isClient() && resource.data.clientId == request.auth.token.clientId);
      allow write: if isStaff();
    }
    match /tasks/{id} {
      allow read: if isStaff() || isAgent();   // client task read via project check in final rules
      allow create, delete: if isStaff();
      allow update: if isStaff()
        || (isAgent() && resource.data.assigneeAgentId == request.auth.token.agentId
            && request.resource.data.diff(resource.data).affectedKeys()
                 .hasOnly(['status','updatedAt']));
    }
    match /activityLogs/{id} {
      allow read: if isStaff() || isAgent();
      allow create: if isStaff() || isAgent();
      allow update, delete: if false;          // append-only
    }
    match /payrollLedger/{id} {
      allow read: if isStaff()
        || (isAgent() && resource.data.agentId == request.auth.token.agentId);
      allow write: if false;                   // Cloud Functions only
    }
    match /transactions/{id} {
      allow read: if isStaff();
      allow write: if isCeo();
    }
    match /notifications/{id} {
      allow read, update: if signedIn()
        && resource.data.audience.id == request.auth.uid;  // mark-read only in final rules
      allow create, delete: if false;          // Functions only
    }
    match /auditLogs/{id} {
      allow read: if isStaff();
      allow write: if false;                   // Functions only
    }
    match /settings/{id} {
      allow read: if id in ['agency','services'] || isStaff();
      allow write: if isStaff();
    }
    match /{document=**} { allow read, write: if false; }
  }
}
```

Additional hardening:
- **App Check** on Firestore/Functions to block non-app traffic.
- Field validation in rules (types, string lengths, enum values, amount ranges) — final rules expand the sketch.
- Storage rules mirror the same role checks; client files under `clients/{clientId}/...`.
- Rate limiting: callable Functions check caller role + basic throttling; Firebase quotas monitored.
- Backups: scheduled Firestore export to Storage bucket (daily), restore tested on staging.
- Audit: every privileged Function writes `auditLogs`; role changes and payroll are always audited.
- Secrets: Functions secrets / Vercel env only. `.env*` gitignored. Repo is public — assume everything committed is world-readable.

---

## 8. Roadmap Mapping (who builds what)

| Phase | BACKEND deliverables | Partners |
|---|---|---|
| 1 Research/architecture | This document, schema, rules design | AVYA coordination, AUDITOR review |
| 2 UI/UX | Data contracts per screen (fields, queries) | PIXEL design, NOVA architecture |
| 3 Development | Firebase project setup, rules + emulator tests, Functions, seed data | PIXEL frontend, FORGE tools |
| 4 Integration | MAYA/Discord notify, GitHub/Vercel links | MAYA OPS, CRAFT automation |
| 5 Security/QA | Rules audit fixes, backup/restore test | SENTINEL, AUDITOR |
| 6 Deployment | Production Firebase config, rules publish, verification | DEPLOY |

Task ownership per CEO order: AVYA lead · PIXEL UI/UX+frontend · BACKEND DB/API/auth/security ·
NOVA architecture/integration · MAYA OPS bot/comms · CRAFT workflow/payroll automation ·
FORGE tools/integrations · SENTINEL QA · AUDITOR audits · DEPLOY release.

---

## 9. Open Decisions for CEO

1. **New Firebase project for NOVA OS** (recommended) vs reuse — needs CEO approval to create.
2. **Frontend approach:** vanilla JS modules (recommended start) vs framework.
3. **Same Vercel project** (`/app` on nova-artisans) vs separate `nova-os` project/subdomain.
4. **Client portal in v1** or Phase 2 after internal dashboard proves out?
5. **Pricing/packages data** for `settings/services` (CEO sets prices).
6. **Contact channels** (Discord/Facebook/email) for public site + notifications.

Nothing production-facing changes until CEO approves Phase 1 → Phase 2.
