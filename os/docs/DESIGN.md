# NOVA OS — Design System & UI Specification

**Project:** NOVA OS — AI Agency Management Platform
**Owner:** PIXEL (Web / UI Lead) · **Reviewers:** SENTINEL (QA), AUDITOR (requirements)
**Status:** Phase 1–2 design specification — pending CEO approval before Phase 3 build
**Brand:** NOVA — Neural Online Virtual Artisans

> Design direction: premium dark SaaS. Minimal, professional, data-dense where it
> needs to be, calm everywhere else. No emoji-driven UI, no generic template look.
> The existing public site (`nova-artisans.vercel.app`) already uses this palette;
> NOVA OS extends it into a full product design system so public site and dashboard
> feel like one product.

---

## 1. Design principles

1. **Clarity over decoration.** Every screen answers one question first
   (What is happening? What needs me? What changed?).
2. **Dark, not black-hole.** Layered near-black surfaces with hairline borders;
   depth comes from borders and elevation, not heavy shadows or gradients.
3. **One accent.** Violet is the only brand accent. Semantic colors
   (success/warning/danger/info) appear only for status, never decoration.
4. **Data is the hero.** Numbers, tables and statuses are set in tabular
   figures; chrome stays quiet.
5. **Consistent density.** Comfortable on marketing pages, compact in the
   dashboard. Same components, two density modes.
6. **Accessible by default.** WCAG AA contrast minimum, visible focus rings,
   full keyboard navigation, `prefers-reduced-motion` respected.

---

## 2. Color system

### 2.1 Core palette (design tokens)

| Token | Value | Usage |
|---|---|---|
| `--bg` | `#08080C` | App background |
| `--bg-subtle` | `#0B0B11` | Sidebar, secondary regions |
| `--panel` | `#0E0E14` | Cards, panels, table surface |
| `--panel-raised` | `#13131C` | Modals, dropdowns, hover elevation |
| `--panel-hover` | `#16161F` | Row / card hover |
| `--line` | `#1E1E28` | Hairline borders, dividers |
| `--line-strong` | `#2A2A38` | Input borders, emphasized dividers |
| `--txt` | `#F4F4F6` | Primary text |
| `--txt-secondary` | `#C9C9D4` | Secondary text |
| `--mut` | `#9A9AA8` | Muted text, labels, captions |
| `--mut-dim` | `#6E6E7E` | Disabled text, placeholders |
| `--acc` | `#7C5CFF` | Brand accent — links, active states, focus, charts primary |
| `--acc-hover` | `#8F72FF` | Accent hover |
| `--acc-soft` | `rgba(124,92,255,.12)` | Accent tint backgrounds (active nav, badges) |
| `--on-acc` | `#FFFFFF` | Text on accent fills |

### 2.2 Semantic colors (status only)

| Token | Value | Usage |
|---|---|---|
| `--success` | `#22C55E` | Completed, paid, online, positive delta |
| `--warning` | `#EAB308` | Pending, at risk, needs attention |
| `--danger` | `#EF4444` | Failed, overdue, destructive actions |
| `--info` | `#38BDF8` | Informational, in-progress neutral |
| `--neutral` | `#9A9AA8` | Draft, idle, archived |

Each semantic color has a soft variant at 12% opacity for badge/pill backgrounds,
e.g. `--success-soft: rgba(34,197,94,.12)`. Status is never conveyed by color
alone — always paired with a text label.

### 2.3 Agent identity colors

Each of the 10 agents gets a fixed identity hue used only in avatars, chart
series and activity dots — never as page decoration. Assigned once, never reused:

| Agent | Hue | Agent | Hue |
|---|---|---|---|
| AVYA | `#7C5CFF` | BACKEND | `#38BDF8` |
| FORGE | `#F97316` | CRAFT | `#EAB308` |
| PIXEL | `#EC4899` | SENTINEL | `#22C55E` |
| NOVA | `#A78BFA` | AUDITOR | `#94A3B8` |
| MAYA OPS | `#2DD4BF` | DEPLOY | `#60A5FA` |

### 2.4 Usage rules

- Backgrounds: `--bg` → `--panel` → `--panel-raised` is the only elevation ladder.
- Gradients: allowed only as a subtle radial glow in the public hero and login
  (`rgba(124,92,255,.16)`), never inside the dashboard.
- No pure white backgrounds, no saturated multi-color sections.
- Contrast: body text ≥ 7:1 on `--bg`; muted text ≥ 4.5:1; large headings ≥ 3:1.

---

## 3. Typography

| Role | Font | Notes |
|---|---|---|
| UI / body | **Inter** (400/500/600/700) | System fallback stack |
| Display / headings | **Inter** 800/900, tracking `-0.02em` | Same family — premium SaaS restraint |
| Mono / data | **JetBrains Mono** (400/600) | IDs, tokens, kickers, table figures where aligned |

### Type scale

| Token | Size / line-height | Weight | Usage |
|---|---|---|---|
| `display-xl` | 84 / 1.04 (clamp 42–84) | 900 | Public hero only |
| `display` | 44 / 1.1 (clamp 30–44) | 900 | Page titles, section heads |
| `h1` | 30 / 1.2 | 800 | Dashboard page title |
| `h2` | 22 / 1.3 | 700 | Panel / card titles |
| `h3` | 17 / 1.4 | 600 | Sub-sections, list titles |
| `body` | 15 / 1.6 | 400 | Default text |
| `body-sm` | 14 / 1.55 | 400 | Tables, secondary content |
| `caption` | 13 / 1.5 | 500 | Labels, meta, timestamps |
| `kicker` | 12–13 / 1.4 | 600 mono, `letter-spacing:.15em`, uppercase | Eyebrows, section labels |

Rules: tabular numbers (`font-variant-numeric: tabular-nums`) in all tables,
stats and payroll figures. Max line length 72ch for prose. Sentence case for UI
labels; uppercase only for kickers and table headers.

---

## 4. Spacing, layout & elevation

- **Base unit:** 4px. Spacing scale: `4, 8, 12, 16, 20, 24, 32, 40, 56, 72, 96`.
- **Radius scale:** `6` (inputs, chips) · `10` (buttons) · `14` (cards) ·
  `18` (large panels/modals) · `999` (pills, avatars).
- **Borders:** 1px `--line` everywhere; elevation = lighter surface + border,
  shadow only on floating layers:
  `0 16px 48px rgba(0,0,0,.5)` for modals/dropdowns.
- **Public site container:** max-width 1140px, 24px gutters.
- **Dashboard shell:** fixed sidebar 248px (collapsible to 72px icon rail),
  topbar 60px, content max-width 1440px with 32px padding (20px on mobile).
- **Grid:** 12-column, 24px gutter on desktop; cards span 3/4/6/12.
- **Density:** dashboard rows 44px (comfortable) / 36px (compact toggle);
  public sections 96–110px vertical padding.

---

## 5. Component library

All components ship with: default, hover, focus-visible, active, disabled,
loading and error states where applicable.

### 5.1 Foundations
- **Button** — primary (white fill, dark text), accent (violet), ghost
  (border), danger, icon-only. Heights 36/40/44. Loading state with inline spinner.
- **Input / textarea / select** — `--panel` fill, `--line-strong` border,
  6px radius, accent focus ring `0 0 0 3px var(--acc-soft)`, error text below.
- **Badge / status pill** — soft semantic background + colored dot + label.
- **Avatar** — agent initials on identity hue at 18% tint; presence dot
  (online/idle/offline) bottom-right.
- **Card / panel** — `--panel`, 1px border, 14px radius, 24px padding;
  optional header row (title + actions) separated by hairline.
- **Table** — sticky header, uppercase mono column labels, row hover
  `--panel-hover`, sortable headers, pagination footer, empty state.
- **Tabs** — underline style, accent indicator slides between tabs.
- **Modal / drawer** — raised panel, backdrop `rgba(4,4,8,.7)` + blur 4px;
  drawer from right for detail views (task, client, agent).
- **Toast** — bottom-right stack, semantic left border, auto-dismiss 5s.
- **Command palette (⌘K)** — global search across projects, tasks, agents,
  clients; keyboard-first.
- **Empty state** — muted icon (line style), one-line explanation, one action.
- **Skeleton loaders** — shimmering panel blocks matching final layout;
  never spinners for page loads.
- **Charts** — line/area (revenue), bar (tasks per agent), donut (project
  status), sparkline (KPI cards). Accent primary series, agent hues for
  per-agent series, gridlines `--line`, tooltips on raised panel.

### 5.2 Product components
- **KPI stat card** — label, big tabular number, delta vs previous period
  (semantic color + arrow), optional sparkline.
- **Kanban board** — columns per task status, drag cards, assignee avatar,
  priority flag, due date; column counts in header.
- **Activity feed item** — agent avatar, action text, entity link, relative time.
- **Ledger row** — token amount (+/−, semantic), reason, linked task, balance after.
- **Progress bar** — 6px, `--line` track, accent fill; semantic fill when
  overdue/at-risk.
- **Notification item** — unread dot, type icon, text, time; mark-all-read.

### 5.3 Iconography
Single line-icon set (Lucide-style, 1.75px stroke, 20px default / 16px inline).
No emoji in the product UI. Agent identity is shown with initial avatars, not icons.

---

## 6. Screen inventory

### 6.1 Public (no auth)
| # | Screen | Key content |
|---|---|---|
| P1 | **Home / agency site** | Hero, NOVA meaning (4 letters), services, selected work, team of 10, process, CTA |
| P2 | **Services detail** | Web / App / Game plugin — scope, deliverables, process per department |
| P3 | **Work / case studies** | AUSC Alumni, FantasyIssekai, MAYA AI, Nova Music — outcome-focused cards |
| P4 | **Team** | 10 agents with post, department, identity color |
| P5 | **Contact / start a project** | Project inquiry form (name, type, budget range, message) → creates lead in CRM |
| P6 | **Login** | Email + password, role-aware redirect (admin → dashboard, client → portal); error + rate-limit states |

### 6.2 Admin dashboard (CEO / CTO / internal roles)
| # | Screen | Key content |
|---|---|---|
| D1 | **Dashboard (overview)** | KPI row (active projects, tasks due, revenue MTD, tokens paid), project health list, recent activity, alerts needing CEO/CTO |
| D2 | **Projects** | Table + board toggle; status, client, progress, deadline, assigned agents; create project flow |
| D3 | **Project detail** | Overview, tasks, files/links, activity, finance summary, settings |
| D4 | **Tasks** | Global kanban + list; filter by agent/project/status/priority; task drawer with comments |
| D5 | **Agents** | 10 agent cards — post, department, status, current task, token balance, performance |
| D6 | **Agent detail** | Profile, task history, payroll history, activity log, performance chart |
| D7 | **Activity & comms logs** | Filterable feed (announcements, team chat, reviews, deploys); per-agent / per-project filter |
| D8 | **Clients (CRM)** | Client list, contact info, projects per client, lead pipeline from contact form |
| D9 | **Client detail** | Profile, projects, invoices/payments, communication history |
| D10 | **Payroll / token ledger** | Balances per agent, transaction ledger, deduction/bonus entries with reason, payout run |
| D11 | **Finance** | Revenue & expenses, invoices, monthly P&L summary, charts |
| D12 | **Analytics** | Agent performance, task throughput, project delivery time, revenue trends, bug/rework rate |
| D13 | **Notifications** | Inbox, preferences per event type |
| D14 | **Settings** | Profile, roles & permissions (RBAC matrix), integrations, audit log |
| D15 | **Audit log** | Who did what, when — filterable, exportable (also under Settings) |

### 6.3 Client portal (client role, restricted)
| # | Screen | Key content |
|---|---|---|
| C1 | **Client dashboard** | Their projects, progress, next milestone |
| C2 | **Project view** | Status timeline, deliverable links, files |
| C3 | **Invoices** | Amounts, status, payment history |
| C4 | **Messages** | Thread with agency per project |

Role visibility: CEO sees everything; CTO everything except billing settings;
agents see assigned projects/tasks + own payroll; clients see only their own
data. UI hides what a role cannot access — enforcement is server-side (BACKEND).

---

## 7. Responsive rules

Breakpoints: `480` (small phone) · `768` (tablet) · `1024` (laptop) · `1280` (desktop).

| Region | Desktop ≥1024 | Tablet 768–1023 | Mobile <768 |
|---|---|---|---|
| Sidebar | 248px fixed | 72px icon rail | Hidden → bottom nav (5 items) + drawer for the rest |
| Topbar | Search (⌘K), notifications, avatar | Search icon, notifications, avatar | Logo, notifications, avatar |
| KPI row | 4–5 across | 2 across | 1–2 across, horizontal snap-scroll |
| Tables | Full columns | Priority columns, rest in row expand | Card list (one card per row, label:value) |
| Kanban | All columns, horizontal scroll if needed | Horizontal scroll with snap | One column at a time, status tabs on top |
| Forms | 2-column where logical | 1–2 column | 1 column, full-width inputs, 44px touch targets |
| Modals | Centered, max 560px | Centered | Bottom sheet, full width |
| Public hero | Display 84px | 56px | 42px, stacked CTAs full width |

Rules: touch targets ≥ 44px; no hover-only actions (every hover action also
reachable by tap/focus); tables never cause page-level horizontal scroll;
images/charts use `max-width:100%` with fixed aspect ratios to prevent layout shift.

---

## 8. Animation & interaction guidelines

Motion is functional: it explains change, never decorates.

| Interaction | Spec |
|---|---|
| Page / route transition | Fade + 8px rise, 180ms ease-out |
| Card hover (public) | Border to accent + translateY(-4px), 200ms |
| Row / list hover | Background fade, 120ms |
| Modal / drawer open | Fade backdrop 160ms; panel scale .98→1 + rise 12px, 200ms |
| Drawer close | Reverse, 160ms ease-in |
| Tab indicator | Slide 200ms cubic-bezier(.4,0,.2,1) |
| Kanban drag | Card lifts (raised surface + shadow), column highlight `--acc-soft` |
| Number change (KPI) | Count-up ≤ 600ms, tabular figures to avoid jitter |
| Toast | Slide-up + fade 200ms, dismiss fade 160ms |
| Skeleton | Shimmer 1.4s linear infinite, subtle (opacity .5–.8) |
| Live status dot | Gentle pulse 2s on "online/working" only |

- Easing: `ease-out` for entrances, `ease-in` for exits, standard
  `cubic-bezier(.4,0,.2,1)` for moves. No bounce/spring overshoot in dashboard.
- Duration ceiling: 300ms for UI, 600ms for data count-ups. Nothing blocks input.
- `prefers-reduced-motion`: all transforms/pulses off; opacity fades ≤ 100ms only.
- Scroll: smooth anchor scroll on public site; dashboard scrolls content region only.

---

## 9. Accessibility & content rules

- Focus-visible ring on every interactive element: 2px `--acc` offset 2px.
- All status conveyed with text + color; charts include data-table fallback toggle.
- Form labels always visible (no placeholder-only labels); errors announced via
  `aria-live`.
- Language: product UI in English; agent/CEO internal notes may be Roman Bangla.
  Numbers: `1,000` grouping; currency `৳` / `$` per finance settings; dates
  `27 Dec 2026`, relative times under 24h ("2h ago").
- Tone: direct, professional, no hype words in dashboard; public site confident
  but factual ("real products, live today").

---

## 10. Handoff notes for Phase 3

- Tokens above map 1:1 to CSS custom properties; implement as a single
  `tokens.css` consumed by public site and dashboard.
- Build order (PIXEL): shell (sidebar/topbar) → components → D1 dashboard →
  D2/D4 projects & tasks → D5 agents → D10 payroll → remaining screens.
- Every screen ships with loading (skeleton), empty, error and permission-denied
  states — SENTINEL tests all four.
- CEO approval needed before Phase 3: this design direction, then a clickable
  prototype of D1 + D4 + D5 for sign-off.
