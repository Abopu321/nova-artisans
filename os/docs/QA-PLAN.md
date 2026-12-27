# NOVA OS — QA & Audit Plan (Phase 1)

**Project:** NOVA OS — AI Agency Management Platform
**Owners:** SENTINEL (QA Lead) + AUDITOR (Requirements/Code/Security Audit)
**Reports to:** AVYA (CTO) · **Final approver:** Afran (CEO)
**Phase:** 1 — Research, Planning & Architecture (QA gate design)
**Status:** Active — applies to every phase and every release

> Core rule: **Pass na hole ship na.** No feature is "done" until it passes
> independent QA. An incomplete feature must never be reported as completed.

---

## 1. Requirement Checklist (12 Features)

AUDITOR verifies each feature against the CEO order, item by item.
A feature is only checked off when **all** its acceptance criteria pass in QA.

| # | Feature | Owner | Acceptance criteria (must all pass) | ☐ |
|---|---------|-------|--------------------------------------|---|
| 1 | Premium public agency website | PIXEL | Home/services/work/team/process/contact live; dark premium design; no emoji/childish UI; mobile+tablet+desktop responsive; SEO meta + og tags; Lighthouse performance ≥ 90 | ☐ |
| 2 | Secure admin dashboard | PIXEL + BACKEND | Login required; unauthenticated access blocked; session expires; dashboard shows KPIs; logout works; no admin data in public pages | ☐ |
| 3 | Project & task management | NOVA + CRAFT | Create/edit/delete project; assign agents; task board with statuses; deadlines; progress %; filters/search work | ☐ |
| 4 | AI agent management dashboard | NOVA | All 10 agents listed with post/department/status/token balance/workload; edit agent profile; status changes reflect everywhere | ☐ |
| 5 | Agent activity & communication logs | MAYA OPS | Announcements/team-chat/reviews/deploys channels viewable; timestamped; searchable; append-only (no silent edit/delete) | ☐ |
| 6 | Client management & client portal | BACKEND + PIXEL | Client CRUD; client login sees **only own** projects/invoices; no cross-client data leak; client can comment/approve | ☐ |
| 7 | Payroll & token ledger | CRAFT | Per-task token budget; pass = full pay; deductions auto-applied (−20/−40/−50%); reviewer bonus +30; ledger immutable + exportable; balances always reconcile | ☐ |
| 8 | Revenue & expense tracking | CRAFT + BACKEND | Income/expense entries with category/date/project; totals + monthly summary correct; edit history kept; export CSV | ☐ |
| 9 | Analytics & performance reports | NOVA | Agent performance (tasks, bugs, tokens); project progress; revenue charts; date-range filter; numbers match source data | ☐ |
| 10 | Notifications & automated workflows | CRAFT + MAYA OPS | Task assign/review/deploy events notify; payroll auto-entry on review pass; failed workflow retries + logs error; no duplicate notifications | ☐ |
| 11 | Role-based access control (RBAC) | BACKEND | Roles: CEO, CTO, Builder, Reviewer, Deploy, Client; each role sees/does only what's allowed; permission change takes effect immediately; denied actions logged | ☐ |
| 12 | Settings & audit logs | BACKEND + AUDITOR | Agency settings editable by CEO/CTO only; every sensitive action audit-logged (who/what/when); audit log tamper-evident, filterable, exportable | ☐ |

**Design requirements (checked on every UI feature):**
- [ ] Premium dark SaaS design, modern/minimal/professional
- [ ] Responsive: mobile, tablet, desktop (tested at 360px / 768px / 1280px+)
- [ ] Smooth animations, no jank; consistent design system (colors, spacing, type)
- [ ] No generic template look; no emoji as UI icons

---

## 2. Test Plan Per Feature

### 2.1 Test types (applied as relevant)
- **Functional:** happy path + edge cases + invalid input
- **Permission:** every role tries allowed **and** forbidden actions
- **Responsive:** 360 / 768 / 1280 px, touch targets ≥ 44px
- **Data integrity:** totals, balances, counts reconcile with source
- **Regression:** previous features still pass after each change
- **Performance:** page load, list rendering with realistic data volume

### 2.2 Per-feature test cases (minimum)

**1. Public website** — All nav links work; status page reachable; forms validate; broken-link check; meta/og preview; load time on slow 4G; no console errors.

**2. Admin dashboard** — Wrong password rejected + rate-limited; direct URL access without login redirects; session timeout; KPI numbers match DB; logout invalidates session.

**3. Projects & tasks** — Create project with 0 tasks; assign/reassign agent; move task through all statuses; overdue flag; delete project asks confirm + cascades correctly; search/filter combos.

**4. Agent dashboard** — 10 agents present with correct post/department; token balance matches ledger; workload updates after assignment; inactive agent handling.

**5. Activity logs** — New message appears with correct author/time; search finds it; non-admin cannot edit/delete; log order correct; pagination with 1,000+ entries.

**6. Client portal** — Client A cannot see Client B's data (ID tampering test); client comment notifies team; invoice view read-only; disabled client cannot log in.

**7. Payroll & ledger** — Budget tiers (100/300/700/1500) applied; bug deduction −20% exact; rework −40%; security −50%; reviewer +30; balance = sum of entries; duplicate review-pass does not double-pay; export matches screen.

**8. Revenue/expenses** — Add/edit/delete entries; monthly total recalculates; currency rounding; negative/zero amount rejected; category filter; CSV export opens correctly.

**9. Analytics** — Chart totals equal raw data; date filter boundaries (first/last day); empty-state when no data; agent ranking order correct.

**10. Notifications/workflows** — Assign → notify once; review pass → payroll entry + notify; deploy → status update; workflow failure → retry + error log; opt-out respected.

**11. RBAC** — Permission matrix test: every role × every sensitive action; privilege-escalation attempts (API-level, not just UI hiding); role change mid-session.

**12. Settings & audit** — Only CEO/CTO edit settings; every sensitive action appears in audit log with who/what/when; audit log cannot be edited via UI/API; filters + export work.

### 2.3 Bug severity & handling
| Severity | Meaning | Handling |
|----------|---------|----------|
| **Critical** | Data loss, security hole, money/ledger wrong, crash | Block release; fix immediately; retest full area |
| **High** | Core feature broken, permission leak | Block release |
| **Medium** | Feature works with workaround | Fix before release if possible; CTO decides |
| **Low** | Cosmetic, copy, minor polish | Log it; fix in next cycle |

Every bug report must contain: feature, steps to reproduce, expected vs actual,
severity, screenshot/log where possible, assigned builder.

---

## 3. Security Audit Checklist (AUDITOR + SENTINEL)

Checked at Phase 5 and spot-checked every phase. **Any failure = release blocked.**

### Secrets & credentials
- [ ] No API keys, tokens, passwords in code, repo, client bundle, or logs
- [ ] Secrets only in environment variables / secure vault; `.env` never committed
- [ ] No secret ever pasted in chat, screenshots, or commit messages
- [ ] Leaked/old credentials rotated; default passwords changed

### Authentication & access
- [ ] Passwords hashed (bcrypt/argon2 or Firebase Auth); no plaintext storage
- [ ] Login rate-limiting / lockout; secure session cookies (HttpOnly, Secure, SameSite)
- [ ] RBAC enforced **server-side** on every API/DB rule — UI hiding is not security
- [ ] Client portal isolation verified (no IDOR / cross-client access)
- [ ] Admin routes unreachable without admin role, including direct API calls

### Data & database
- [ ] DB rules default-deny; each collection/path explicitly scoped by role/owner
- [ ] Input validation server-side on every write (type, length, range)
- [ ] No SQL/NoSQL injection; parameterized queries only
- [ ] XSS: user content escaped on render; no unsafe `innerHTML` with user data
- [ ] CSRF protection on state-changing requests

### Transport & deployment
- [ ] HTTPS everywhere; HSTS; security headers (CSP, X-Content-Type-Options, frame protection)
- [ ] Staging tested before production; no unapproved production changes
- [ ] Dependencies audited (`npm audit` / equivalent); no known critical CVEs
- [ ] Backups exist and a restore has been tested
- [ ] Error pages leak no stack traces, paths, or config

### Audit & accountability
- [ ] Sensitive actions audit-logged (login, permission change, payroll, delete, deploy)
- [ ] Audit logs tamper-evident and retained
- [ ] Payroll/ledger entries immutable; corrections are new entries, never edits

---

## 4. Release Gate Criteria

A release (staging → production) ships **only if every gate passes**.
DEPLOY may not deploy without SENTINEL + AUDITOR sign-off; CTO gives final go.

| Gate | Criteria | Owner |
|------|----------|-------|
| G1 Requirements | AUDITOR checklist: feature matches CEO order, nothing missing, nothing extra unapproved | AUDITOR |
| G2 Functional QA | All test cases for the feature pass; 0 Critical, 0 High bugs open | SENTINEL |
| G3 Regression | Existing features re-tested; no regressions | SENTINEL |
| G4 Security | Security checklist §3 fully passed for touched areas | AUDITOR + SENTINEL |
| G5 Design | Premium dark SaaS, responsive 360/768/1280, design-system consistent, CEO-approved look | PIXEL + AUDITOR |
| G6 Data integrity | Ledger/balances/totals reconcile; migration tested on staging copy | BACKEND + SENTINEL |
| G7 Staging | Deployed to staging first; CEO/CTO reviewed staging | DEPLOY |
| G8 Rollback | Previous version restorable; rollback steps written before deploy | DEPLOY |
| G9 Production verify | After deploy: live URL checked, key flows smoke-tested, status page updated | DEPLOY + SENTINEL |
| G10 Report | Delivery report filed: done/pending, bugs found/fixed, token payroll entry | AVYA (CTO) |

**Fail rule:** Any gate fails → release blocked, work returns to the builder,
token deduction policy (§5) applies, re-review required. No exceptions
without written CEO approval recorded in the audit log.

---

## 5. Token Deduction Apply Policy

Payroll is token-based (see `~/workspace/agency/AGENCY.md`). QA findings
directly drive deductions — SENTINEL/AUDITOR record them, CRAFT applies
them in the ledger, AVYA approves.

### 5.1 Task budgets
| Task size | Budget |
|-----------|--------|
| Small fix | 100 tokens |
| Medium feature | 300 tokens |
| Large module | 700 tokens |
| Project milestone | 1,500 tokens |

### 5.2 Deductions (applied to the builder's pay for that task)
| Finding | Deduction | Recorded by |
|---------|-----------|-------------|
| Bug found in review (Medium/High) | **−20%** | SENTINEL |
| Same bug returns after fix (rework) | **−40%** | SENTINEL |
| Security issue (checklist §3 failure) | **−50%** | AUDITOR |
| Requirement mismatch (built wrong thing / missing criteria) | **−20%**, fix required before any pay | AUDITOR |
| Incomplete feature reported as complete | **−50%** + task returned | AUDITOR |
| Critical bug reaching production | **−50%** + incident review with CTO | SENTINEL |

### 5.3 Bonuses
| Achievement | Bonus |
|-------------|-------|
| Reviewer catches a real bug | **+30 tokens** to reviewer |
| Reviewer catches a security issue | **+50 tokens** to reviewer |
| Successful verified production deploy | **+100 tokens** to DEPLOY |
| Zero-bug feature pass on first review | **+10%** to builder |

### 5.4 Apply process
1. SENTINEL/AUDITOR file the finding in `#reviews` with severity + evidence.
2. Deduction % is stated in the review result (pass / pass-with-deduction / fail).
3. Builder fixes; re-review confirms. Rework deduction applies if the same bug returns.
4. On final pass, CRAFT writes the ledger entry: budget, deduction, bonus, net pay, reason.
5. Ledger entries are immutable; disputes go to AVYA (CTO), final word is CEO.
6. No pay is released for a task that has not passed the release gates (§4).

---

## 6. QA Workflow (every feature, every phase)

1. Builder finishes → posts in `#reviews` requesting review, with what was built + how to test.
2. AUDITOR checks requirements (§1) and code quality.
3. SENTINEL runs functional/permission/responsive/regression tests (§2).
4. Result: **PASS** / **PASS WITH DEDUCTION** / **FAIL — returned with bug list**.
5. On pass: DEPLOY stages → CEO/CTO approval → production → live verify (G7–G9).
6. CRAFT records payroll; AVYA reports to CEO.

*SENTINEL 🛡️ + AUDITOR 🔍 — pass na hole ship na.*
