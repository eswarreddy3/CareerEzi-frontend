# Frontend — CLAUDE.md

## Architecture

```
frontend/
├── app/
│   ├── (auth)/           # Login + onboarding (no sidebar)
│   │   ├── layout.tsx    # Centered layout
│   │   ├── login/
│   │   └── onboarding/   # 3-step wizard (first_login only) — confetti on complete
│   ├── (dashboard)/      # All protected pages (sidebar layout)
│   │   ├── layout.tsx    # Wraps all pages with Sidebar
│   │   ├── dashboard/    # Student home — animated stat cards
│   │   ├── learn/        # Course library + [courseId] lesson viewer
│   │   ├── practice-mcq/ # MCQ practice — correct/wrong flash effects
│   │   ├── assignments/  # Assignment tracker
│   │   │   └── [id]/
│   │   │       ├── page.tsx      # Timed exam page
│   │   │       └── results/      # Score + confetti + question review
│   │   ├── coding/       # Monaco split-panel IDE
│   │   ├── lab/          # Free code playground
│   │   ├── company-prep/ # Company-wise resources
│   │   ├── domain-programs/ # Domain cards → course roadmap (API-driven)
│   │   ├── jobs/         # Job postings (student view — all colleges)
│   │   ├── feed/         # College social feed + post/[postId] detail
│   │   ├── leaderboard/  # Rankings with podium
│   │   ├── profile/      # Profile + settings tabs
│   │   ├── resume/       # Resume builder + PDF export
│   │   ├── admin/        # College admin dashboard, students, analytics
│   │   └── super-admin/  # Overview, colleges, plans, students, courses, domains, aptitude, coding, jobs
│   ├── globals.css       # Design tokens + utility classes
│   ├── layout.tsx        # Root layout (fonts, Toaster)
│   └── page.tsx          # Public landing page + auth-routing redirect for logged-in users
├── components/
│   ├── ui/               # shadcn components (do not edit)
│   ├── landing/          # Landing-page sections (imported by app/page.tsx)
│   │   ├── site-footer.tsx     # Public footer shared by / and /about (pass onScrollTo on /)
│   │   ├── primitives.tsx      # Shared FadeIn / TiltCard / Orb
│   │   ├── home/               # One file per home-page section: hero, problem, feature-tabs, exams (mini exam), ai-coach (Saarthi), story (mission band + timeline), colleges (slider), gamification (lib/levels), closing (testimonials, CTA, FAQ, contact), parts
│   │   └── capability-grid.tsx # Full shipped-feature inventory, grouped by audience; rows can be ticked into a shortlist that fills the contact form
│   ├── sidebar.tsx       # Role-aware nav, reads from authStore
│   ├── glass-card.tsx    # GlassCard wrapper
│   ├── top-bar.tsx       # Page title + user dropdown
│   ├── data-table.tsx    # Reusable table: search, sortable columns, pagination (client or `server` mode)
│   ├── pagination-bar.tsx # Windowed page buttons + rows-per-page picker
│   ├── sort-button.tsx   # SortButton header, nextSort, compareValues (nulls last)
│   ├── modal-form.tsx    # Dialog wrapper for forms
│   ├── points-burst.tsx  # Animated +N pts overlay (framer-motion)
│   ├── feed/             # College feed: composer, post-card, photos, interview, company-interviews (Company Prep tab), reactions, comments, reports, socials (+ socials-form: the college admin's and super admin's form) (types + API: lib/feed.ts)
│   ├── activity-feed.tsx, course-card.tsx, stats-card.tsx
│   ├── progress-ring.tsx, streak-calendar.tsx
│   └── theme-provider.tsx
├── store/
│   ├── authStore.ts      # Zustand: token, user, setAuth/clearAuth/updateUser
│   └── uiStore.ts        # Zustand: sidebarOpen
├── hooks/
│   ├── useAuth.ts        # isAuthenticated, role, hasRole(role)
│   ├── use-mobile.ts
│   └── use-toast.ts
├── content/
│   └── courses/          # Lesson content files keyed by course.id
│       └── {courseId}.ts # Record<lessonOrder, markdownString> — add content here when creating a course
├── lib/
│   ├── api.ts            # Axios + silent token refresh on 401
│   ├── effects.ts        # fireConfetti / fireSchoolPride / fireStars (canvas-confetti)
│   ├── levels.ts         # Level definitions (points thresholds, colors, names)
│   ├── quotes.ts         # Daily motivational quotes (streak-based)
│   ├── student-report.ts # PDF generation for student performance reports
│   └── utils.ts          # cn() helper
├── middleware.ts          # Edge middleware: protects routes via careerezi_token cookie
└── .env.local             # NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## Routes & Access

| Path | Roles | Status |
|------|-------|--------|
| /login | public | ✅ |
| /onboarding | public (first_login) | ✅ |
| /dashboard | student | ✅ |
| /learn, /learn/[courseId] | student | ✅ |
| /practice-mcq | student | ✅ |
| /assignments, /assignments/[id], /assignments/[id]/results | student | ✅ |
| /coding, /coding/[module], /coding/[module]/[slug] | student | ✅ Topics as plain cards (`components/coding/topic-card.tsx`), each with a small drawing of what it teaches that acts it out on hover (`topic-art.tsx`; one soft colour a card for drawing, tint and progress bar; never fully coloured blocks; the user also turned down a road). Order, "next problem" and "pick one for me" in `lib/coding-topics.ts`: add a new topic's slug there and a drawing. A topic keeps its colour everywhere (`topicColour`). `problem-list.tsx` = roomy rows with columns and a status for each problem (the user wants neither problem cards nor a squeezed list), search and filters for both list pages; `topic-header.tsx` = the slim bar on top of a topic. Monaco workspace |
| /lab | student | ✅ Code Lab |
| /sql, /sql/[slug], /sql/playground | student | ✅ SQL practice: question list (by database, level, topic, status), a three-panel workspace (tables with keys, editor + output, question with expected output, hint, solution after a try) and a free playground. Pieces in `components/sql/` (`schema-panel`, `schema-diagram` = tables and foreign keys drawn as boxes and lines, `result-table`, `sql-editor` = Monaco, Ctrl + Enter runs), API in `lib/sql-practice.ts`. The backend decides right or wrong. Draw react-resizable-panels only once the page has mounted (the playground's `mounted`): drawn on the very first render they throw "No group found for id". `lib/sql-reader.ts` reads the query in the browser as it is typed (nothing is sent): the tables and columns it uses light up in the panel and diagram, and mistakes become hints (underlined in Monaco, listed under the editor). It is only a helper: its errors are ones MySQL also refuses, and when unsure it says nothing. The query map (its own block at the bottom right, next to Output; the Output + map row runs under the tables and editor, full width, hidden and shown with `components/sql/map-panel.tsx`, choice kept in `careerezi-sql-map-hidden`; view in `components/sql/query-map.tsx`, rules in `lib/sql-map.ts`) draws the top-level query's steps in the order MySQL runs them (FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT), keeps the last map faded while the query has errors, and clicking a step selects it in the editor. Two layouts of the same map: List (down) and Flow (left to right, arrows; the choice is kept in localStorage `careerezi-sql-map-view`, listed on /cookies). The diagram's lines open a JOIN card (`joinQuery`) that replaces the editor's query in one undoable step. `SqlEditor` keeps its own text (`defaultValue`) and applies a `value` only when it isn't an echo of its own typing: never make Monaco controlled again, letters typed during a slow render were lost |
| /super-admin/sql | super_admin, staff with `content.sql` | ✅ SQL practice questions (create, edit, run the solution, JSON upload, delete with `content.delete`) and a read-only Databases tab with the diagrams |
| /company-prep | student | ✅ |
| /domain-programs | student | ✅ API-driven |
| /jobs | student | ✅ Jobs (college + global + aggregated) with eligibility, resume match, AI Job Assist; **My applications** tab = application tracker |
| /hackathons | student | ✅ Hackathons from other sites + My hackathons (`lib/hackathons.ts`) |
| /admin/hackathons, /branch-admin/hackathons | college_admin, branch_admin | ✅ Read-only: which students opened or registered (`components/admin/hackathon-applications.tsx`) |
| /feed (`?tab=`, `?topic=`, `?write=interview&company=TCS`), /feed/post/[id] | student, college_admin, branch_admin | ✅ After a write, change kept posts with `changePost` / `reloadFeed` (`lib/feed.ts`) |
| /super-admin/reports | super_admin | ✅ Reported posts, comments and people of all colleges (`components/feed/reports.tsx`), and AI answers |
| /leaderboard | student | ✅ |
| (dashboard and sidebar) | student | ✅ Streak restore after a missed day: `components/streak-restore.tsx`; shows only while the backend makes an offer |
| /notifications | student, college_admin, branch_admin | ✅ Everything behind the bell (`components/notification-bell.tsx`, in the sidebar header; top right on phones). Topics, links and reading: `lib/notifications.ts` |
| /profile | student | ✅ |
| /my-plan | student | ✅ Saarthi's coach page: target, daily path (`components/saarthi/daily-path.tsx`: "Day 6 of 30", one topic a day, more above an hour of study time (`study-time.tsx`, 30 min to 7 h); `path-card.tsx` shows the same chain on the dashboard; its button opens `/my-plan?day=<n>`; `path-route.tsx` draws the days as circles on one winding roadmap line (the user wants the curves) filled up to today, with Saarthi and a ring that travel it to the open day, a trail to the hovered day, a "Play my path" tour and an overview bar to slide through all days, `coach-says.tsx` says what changed and why and lists what was looked at, `agents.tsx` has the agent and colour of each kind of step, the `Dot` circle and the one easing they share (calm motion: no bounce, no floating); all from rules, never a model call; `goal-picker.tsx` = job roles and skills next to drives and companies, `level-check.tsx` = the quiz whose known topics the path skips), plan, readiness. Its links use `/learn/<course>?lesson=<id>` and `/practice-mcq?view=&topic=&subtopic=&page=` |
| /career-profile | student | ✅ Single source of portfolio facts (education, projects, experience, skills, achievements, external certs) + photo upload/crop |
| /resume | student | ✅ |
| /certificates | student | ✅ Fynity certificates list + download |
| /extension | student | ✅ Connect the CareerEzi Autofill browser extension + edit its answers (`lib/autofill.ts`) |
| /u/[username] | public | ✅ Public portfolio (cert chips link to /verify) |
| /u/[username]/resume | public | ✅ Finalized resume in its design + text PDF (only when shared) — `components/public-resume-view.tsx` |
| /verify/[uid] | public | ✅ Certificate authenticity check (QR target) |
| /about | public | ✅ Interactive About page — landing-styled (`components/landing/about-content.tsx`, shares `TopNav` + `SiteFooter`) |
| /privacy, /terms, /cookies | public | ✅ Legal pages (`app/(public)/`, shell in `components/legal-page.tsx`) |
| /admin | college_admin | ✅ |
| /admin/students | college_admin | ✅ |
| /admin/analytics | college_admin | ✅ |
| /admin/readiness, /branch-admin/readiness | college_admin, branch_admin | ✅ Placement readiness (`components/admin/readiness-dashboard.tsx`) |
| /admin/leaderboard, /branch-admin/leaderboard | college_admin, branch_admin | ✅ College leaderboard (`components/admin/college-leaderboard.tsx`) |
| /admin/placements/*, /branch-admin/placements/* (overview, drives, [id], corrections, off-campus, analytics) | college_admin, branch_admin | ✅ One set of pages: the branch-admin routes re-export the admin ones, which read `useAdminScope()` (`lib/admin-scope.ts`) for link base + HOD mode (drives read-only, no branch filter). Academic Records stays college-admin only |
| /super-admin/* | super_admin | ✅ |
| /super-admin/staff | super_admin | ✅ Team: create content creators (role `staff`, tick what each may manage) and exam managers (role `exam_manager`, fixed access) |
| /super-admin/exams, /super-admin/exams/papers/[id], …/preview | super_admin, exam_manager, staff with that permission | ✅ Exam bank: questions, shared passages, paper builder, student preview (`components/exams/`, `lib/exams.ts`). `paperTotals` mirrors the backend's `totals` Question bank: "Make AI versions" of a question, "AI drafts" to compare and approve (`variants-dialog.tsx`). |
| /super-admin/exams/groups/[id] | super_admin, exam_manager | ✅ One paper group: its papers and who has it (`group-page.tsx`; only the super admin can change that). The Papers tab shows groups as cards (`groups-view.tsx`) or all papers in a table (`papers-tab.tsx`, the only view for content creators) |
| /super-admin/exams/new (also /vendor, /admin) | who may conduct | ✅ New exam: choose a paper (`paper-library.tsx`: groups, locked ones too, then papers with sections and topics; "View paper" shows one as a student gets it, without answers). "Conduct this exam" makes a draft and opens conduct/[id] |
| /super-admin/exams (Question bank, "Essays & speaking") | as the exam bank | ✅ Essay and spoken-English questions, marked by AI after the exam (`written-tab.tsx`, `written-question-dialog.tsx`; also used for an exam's own copy). Paper sections of type essay / speaking. Conductors see and change the marks in `student-written.tsx` ("Written answers" in a student's row); students see feedback on their result page. Pack `exam_ai` ("Exam AI marking") in `lib/ai.ts` / `lib/college-access.ts` |
| /super-admin/exams/coding/[id] (also /vendor, /admin; `new` = a new one) | as the papers there | ✅ One coding problem (`problem-editor.tsx`, `problem-tests.tsx`, `lib/exam-code.ts`): function, tests, solution, starter code, "Save and test" |
| /super-admin/exams/conduct/[id] (+ /preview, /results) | super_admin, exam_manager (results: exam_manager only) | ✅ One exam on one page (`exam-editor.tsx`; switch to email the students: scheduled, changed, cancelled, one hour before): paper, students, date and time, rules (ready-made sets, single rules hidden until asked), then schedule, each step saying what is missing. Its own copy of the questions opens in a view of its own. Everything locks when the exam opens (not only when a student starts): then `started-panel.tsx` has what can still change. The closing time can move only while it is open; `close-exam-dialog.tsx` closes it now, for new starts or for everyone |
| /admin/exams, /branch-admin/exams (+ /[id]) | college_admin, branch_admin | ✅ Exam results (`components/exams/exam-results*.tsx`): Report, Questions and Students tabs under one row of filters (branch, section, result) that also apply to the downloads (Excel, PDF with or without names, CSV). The Report tab also has the AI insights card (`report-insights.tsx`, asked for with a button) and the charts in `report-charts.tsx`. `exam-report.tsx`: the words come from the server (`summary`, backend `exam_summary.py`), never write conclusions in the page. Also a student's exam history (`student-history.tsx`), and the all-exams view above the list (`exams-overview.tsx`: stat cards, clickable chart, weakest topics, branches; on /admin/analytics with `recent`, a table of the last exams). The list is cards with status pills (`exam-results-list.tsx`; counts from `phases` in the answer). Updates itself while students write |
| /vendor/exams, /admin/exams, /branch-admin/exams (+ /conduct/[id], /papers/[id]) | vendor, college_admin, branch_admin | ✅ Own exams and papers, as far as the super admin allows (`own-exams.tsx`). Same components as /super-admin/exams; links use `useExamBase()`. The permissions form is `exam-access-form.tsx`, for a HOD on /super-admin/branch-admins. A HOD chooses only sections of their own branch (`AudiencePicker ownBranch`). Lists are cards with status buttons, all made from `card-parts.tsx` (the counts come with the list: `phases`, `statuses`). Tabs for everyone come from `exam-tabs.tsx` (`?tab=`; every kind of question under one question bank). `sections-panel.tsx` is the paper builder: sections, the open one, totals Progress tab: one report over many exams (`exam-progress.tsx`; also for exam managers, never for the super admin); its Download menu and a student's history (`student-history.tsx`) also give report cards, one PDF page per student (`downloadReportCards` in `lib/exams.ts`). |
| /exams, /exams/[id], /exams/[id]/result | student | ✅ Own exams; before an exam: cautions and rules (to be ticked), then a camera/mic check if the exam needs one, then start; result in two tabs: Result (marks, pass/not passed, standing across colleges, a plan with practice links) and My answers (`answer-review.tsx`: one question at a time, by kind, section and number; essays and spoken answers too) Study note written by AI on request, under the result (`study-note.tsx`). |
| /exam/[id] (immersive) | student | ✅ Exam room: a full-height page (header, scrolling question). Previous / Mark / Clear / Next are right below the options or answer; only coding problems have them in a bar at the bottom, so nothing may be fixed over it (the cookie banner is hidden here). `components/exams/room-nav.tsx` has the section tabs, question numbers and submit summary; keys (A–D, ← →, M) work only on questions with options, since leaving a spoken answer ends it. `hooks/use-exam-room.ts` saves answers (browser first, then server, retried) and shows the server's clock; `hooks/use-exam-media.ts` only keeps camera and mic on, nothing is recorded or sent. What is noted about leaving (tab, window, page, full screen) is in the room page and `use-exam-room.ts`; the kinds are explained in the backend's `docs/EXAMS_PLAN.md`. Never use `window.confirm` / `alert` in the room: the browser leaves full screen for them, and the student is noted for it. Coding questions: `coding-question.tsx` (question, code and output in panels that can be resized and hidden on wide screens); `code-editor.tsx` is Monaco with the exam's paste and suggestion settings, and a plain text box when Monaco can't load. Essays and spoken English: `written-question.tsx` (`EssayBox`; `SpeakingTask` turns speech into text with `lib/speech.ts`, one try, `meta.done` when finished). The pre-exam page refuses browsers without speech recognition (Chrome and Edge only) when the exam has spoken answers |
| /super-admin/vendors, /super-admin/vendors/[id] | super_admin | ✅ Vendors: their logins, colleges, and per-college upload permission + student limit |
| /vendor, /vendor/colleges/[id] | vendor | ✅ The vendor's colleges, students + progress, student upload (where allowed), and an Access tab (what the college's students can open, never the plan or price). No placements; college admins are never told a vendor exists |
| /super-admin/courses | super_admin, staff with that permission | ✅ Course management (CRUD: courses, levels, lessons). One screen high from `lg` up: the course list and the open course scroll separately. `components/admin/course-questions.tsx` views, edits and deletes the MCQs of a lesson and the assignment questions of a level; uploads open from it |
| /super-admin/domains | super_admin, staff with that permission | ✅ Domain CRUD + course mapping with ordering |
| /super-admin/aptitude | super_admin, staff with that permission | ✅ Aptitude MCQ upload (CSV bulk import) |
| /super-admin/coding | super_admin, staff with that permission | ✅ Coding problems (CRUD + JSON bulk import) |
| /super-admin/jobs | super_admin | ✅ Job management |

## State Management

- `authStore` — persisted to localStorage (`"careerezi-auth"`). Writes `careerezi_token` cookie for middleware.
- `uiStore` — ephemeral sidebar state.

## Authentication Flow

1. `middleware.ts` checks `careerezi_token` cookie; redirects to `/login` if missing.
2. `app/page.tsx` redirects based on `user.role` and `user.first_login`.
3. First-login → `/onboarding` (3-step) → PATCH `/api/auth/complete-onboarding`.
4. Logout → `clearAuth()` → clears store + cookie → `/login`.
5. Token expiry → `api.ts` intercepts 401, calls `POST /api/auth/refresh`, retries silently.

### Token Lifetimes

| Token | Lifetime |
|-------|----------|
| Access token (JWT) | 1 day |
| Refresh token | 7 days |
| `careerezi_token` cookie | 7 days |

## Role-Based Sidebar Nav

| Role | Nav Items |
|------|-----------|
| `student` | Dashboard, Learn, Practice MCQ, Assignments, Coding, Code Lab, Company Prep, Domain Programs, Jobs, College Feed, Leaderboard, Resume Builder, Profile |
| `college_admin` | Dashboard, Students, Analytics, College Feed |
| `super_admin` | Overview *(standalone)* + 3 collapsible groups — see below |
| `staff` | Only the content pages ticked for them (filtered from `superAdminNav`) |
| `exam_manager` | Exams |
| `vendor` | My Colleges, Exams |

**Staff permissions** live in `lib/permissions.ts` (same keys as the backend, which enforces them): `can(user, key)` to show or hide a control, `outsideOwnPages` for the page guard (every role: admins and vendors open only the pages in `OWN_PAGES`, staff their ticked pages, students everything outside the admin areas), applied by `hooks/usePageAccess.ts` in the `(dashboard)` and `(immersive)` layouts, `homeFor(user)` for every "where does this user land" redirect. Hide whole-item delete buttons behind `can(user, CONTENT_DELETE)`.

**Shared admin pieces**: `components/admin/login-fields.tsx` (password field + copyable login details, for logins the super admin creates), `bulk-upload-dialog.tsx` (student file upload, super admin and vendor), `confirm-dialog.tsx` (one confirmation per page), `text-field.tsx` (label + input + error for react-hook-form).

**Super Admin nav groups** (`components/sidebar.tsx` — `superAdminNav`):

| Group | Items |
|-------|-------|
| People & Colleges | Colleges, Plans, Students, Branch Admins, Team, Vendors |
| Content Management | Courses, Domain Programs, Aptitude Questions, Coding Problems, SQL Practice, Exams |
| Jobs & Feedback | Job Postings, Feedback |

- Groups default open when the active route is inside them; chevron rotates on expand/collapse.
- In collapsed (icon-only) sidebar mode, all items render flat with tooltips — groups do not collapse.

## Design System

`app/globals.css` defines **two themes** — light (`:root`) and dark (`.dark`):

| Token | Light | Dark |
|-------|-------|------|
| `--background` | `#FFFFFF` | `#0C0C0C` |
| `--foreground` | `#09090B` | `#EDEDED` |
| `--card` | `#FAFAFA` | `#161616` |
| `--popover` | `#FFFFFF` | `#1C1C1C` |
| `--primary` | `#4F46E5` (indigo) | `#6366F1` (indigo) |
| `--secondary` | `#F4F4F5` | `#1C1C1C` |
| `--border` | `#E4E4E7` | `#2A2A2A` |
| `--muted-foreground` | `#71717A` | `#888888` |
| `--soft-foreground` | `#52525B` | `#A3A3A3` |

### Semantic Color Tokens — "change only globals.css" pattern

All UI state colors are defined as semantic tokens in `globals.css` under `@theme inline`, which makes Tailwind generate utilities like `text-success`, `bg-warning/10`, `border-danger/30` automatically. **To change any semantic color globally, edit only `globals.css` — no component changes needed.**

| Token | Semantic meaning | Tailwind utilities |
|-------|-----------------|-------------------|
| `--success` | Correct / active / pass | `text-success`, `bg-success/10`, `border-success/30` |
| `--warning` | Amber / caution / unsaved / salary | `text-warning`, `bg-warning/15`, `fill-warning` |
| `--danger` | Error / delete / inactive / fail | `text-danger`, `bg-danger/10`, `border-danger/30` |
| `--coding` | Purple / programming / blog / HR | `text-coding`, `bg-coding/10`, `border-coding/20` |
| `--streak` | Orange / streak flame / 3rd place | `text-streak`, `bg-streak/10` |
| `--coral` | Pink accent | `text-coral`, `bg-coral/15` |

**Badge/chip shorthand utility classes** (defined in `globals.css`):
- `.chip` — base pill (border, rounded-full, px/py, text-xs, font-medium)
- `.chip-primary`, `.chip-success`, `.chip-warning`, `.chip-danger`, `.chip-coding`, `.chip-streak` — color variants
- `.chip-neutral` — grey pill (secondary bg, soft text, border token). **Never use a bare `.chip`**: its border has no colour, so it draws a hard text-coloured outline in light mode.
- `text-soft-foreground` — secondary text that must stay readable on white (job cards, meta lines, reasons). `text-muted-foreground` is for tertiary text only (counts, hints, icons) — it reads washed-out on the light theme.

Usage: `<Badge className="chip chip-success">Active</Badge>`

> **Never use hardcoded Tailwind color classes** like `text-emerald-400`, `bg-amber-500/10`, `border-red-500/30`, `text-violet-400` for semantic UI states — use the tokens above instead.

**Intentionally hardcoded colors** (do NOT replace with semantic tokens):
- Terminal emulator UI: traffic light dots (`bg-red-500/70`, `bg-green-500/70`), output text (`text-emerald-400`, `text-green-300`, `text-red-300`), code block header bg (`bg-[#161b22]`, `bg-[#040810]`)
- Per-language IDE colors in lab: Python=green, JS=yellow, C++=blue, Java=orange, HTML=red — these represent language brand identities
- `DOMAIN_THEME` hex values in `domain-programs/page.tsx` — per-domain design identities
- Color palette picker options in `super-admin/courses` and `super-admin/domains` — these are the actual palette choices being presented to admins
- Medal badge contrast text: `text-amber-900`, `text-orange-900` — contrast text on gold/bronze badges
- Gradient darker stops: `to-yellow-500`, `to-orange-500` in leaderboard podium — gradient depth variants

> Always use CSS variable tokens (`bg-card`, `bg-popover`, `text-foreground`, `border-border`, etc.) — **never hardcode hex colors** like `bg-[#0F1628]` in components, as they break light mode.

Utility classes:
- `.glass-card` — card background + blur
- `.teal-glow` — `box-shadow: 0 0 20px rgba(0,212,200,0.3)`
- `.gradient-text` — teal gradient on text
- `.flame-pulse` — animated flame icon

**Fonts**: `font-sans` = Plus Jakarta Sans, `font-serif` = Outfit, `font-mono` = JetBrains Mono.

## Animation & Effects

- `framer-motion` — page/card entrance animations, stagger effects, sidebar logo hover/tap spring animation
- `canvas-confetti` via `lib/effects.ts` — celebration effects:
  - `fireConfetti()` — general burst (assignments ≥50%)
  - `fireSchoolPride()` — side cannons (assignments ≥80%, onboarding complete)
  - `fireStars()` — star burst (lesson complete, MCQ correct)
- `PointsBurst` component — spring-animated `+N pts` overlay

## Patterns for New Pages

- Use `GlassCard` for all card containers.
- Use `Avatar` + `AvatarFallback` (shadcn) for user avatars — never raw divs.
- Use `toast` from `"sonner"` (not shadcn toast) for all notifications.
- Use `react-hook-form` + `zod` for all forms.
- Show `Skeleton` from shadcn during loading, not spinners (except full-page).
- Use `DataTable` component for any tabular data with search/pagination.
- Use `ModalForm` component for any create/edit dialogs.
- Monaco editor (`@monaco-editor/react`) must be dynamically imported: `dynamic(() => import("@monaco-editor/react"), { ssr: false })`.
- Post/blog type accent: teal gradient for posts, purple→pink for blogs.
- Wrap page entry elements in `motion.div` from framer-motion for entrance animations.
- **Custom modal pattern** (used in super-admin pages that build their own modals instead of using `ModalForm`):
  - Overlay: `fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto`
  - Panel: `w-full max-w-lg bg-popover border border-border rounded-2xl shadow-2xl my-auto flex flex-col max-h-[calc(100vh-1.5rem)] sm:max-h-[90vh]`
  - Header: add `flex-shrink-0` so it stays pinned while the body scrolls
  - Body: add `overflow-y-auto` so long forms scroll inside the panel
  - Use `grid-cols-1 sm:grid-cols-2` for two-column field rows (never plain `grid-cols-2` inside modals)

## API Layer

`lib/api.ts` — Axios instance:
- `baseURL` = `NEXT_PUBLIC_API_URL` (`http://localhost:5000/api`)
- Default header: `Content-Type: application/json`
- Request interceptor: attaches `Authorization: Bearer <token>`; **automatically deletes `Content-Type` when payload is `FormData`** so the browser sets the correct `multipart/form-data; boundary=...` header for file uploads
- Response interceptor: on 401, attempts silent refresh via `POST /auth/refresh`; on refresh failure, clears auth and redirects to `/login`
- **File upload rule**: always pass a `FormData` object directly to `api.post()` — do NOT manually set `Content-Type: multipart/form-data` (the interceptor handles it)

## Key Rules

- **Landing page claims must stay true.** `components/landing/capability-grid.tsx` is the public inventory of shipped features — every entry maps to a real route. When you ship or remove a student/admin surface, update that list (the headline count is computed from it, so it self-corrects). `home/ai-coach.tsx` mirrors `lib/ai.ts`; if the AI contract changes, change the copy too. `home/exams.tsx` mirrors the exam features; never mention internal roles (vendors, exam managers, content creators) on public pages.
- Landing accent colours use `text-<hue>-600 dark:text-<hue>-400` — the bare `-400` shades fail contrast on the light theme.
- **Home page look**: white by default with the original logo; a sun/moon button in the nav (`TopNav landing=… onToggleLook`) switches to a dark navy look with the light logo (`public/careerezi_logo_ink.png`). It is the public pages' own setting (`hooks/use-home-look.ts`, localStorage `careerezi-home-look`), apart from the app theme; the sign-in pages (`app/(auth)/layout.tsx`: login, forgot / reset password, activate) use it too, onboarding does not. Tokens: `.landing-home` and `.landing-home.landing-dark` in `globals.css`; the light wrapper also has `pf-force-light`, the dark one `dark`. Sections use the normal tokens plus `brand-teal` / `brand-orange` / `brand-gold` / `bg-brand-raised`; code mockups use `.brand-code` (dark in both). Rules for new sections: flat surfaces (no glass, glows or tilt), a motion of their own, something the visitor can do, and check both looks. Every interactive section also plays itself: `useAutoPlay` + `useTick` in `home/parts.tsx` (runs while on screen, stops for 8 s after a click or key, off for reduced motion). Never auto-tick the capability shortlist: it must be the visitor's own choice.
- Tailwind v4 syntax: use `@import 'tailwindcss'` not `@tailwind` directives.
- `next.config.mjs` has `typescript.ignoreBuildErrors: true` — TS errors won't fail the build but should still be fixed.
- The Sidebar reads role from the auth store directly — no props needed.
- Sidebar logo uses `/careerezi_logo.png` (single file, no theme variants) at 60px height with a framer-motion spring hover/tap animation. Header row is `h-20` (80px) to fit.
- `components/logo.tsx` is a simple `<img>` wrapper around `/careerezi_logo.png` — no theme switching logic. `showText` prop controls sizing only (height-constrained vs square).
- Favicon and Apple touch icon in `app/layout.tsx` also point to `/careerezi_logo.png`.
- Feed posts are college-scoped: backend filters by `user.college_id` automatically.
- Domain programs page is fully API-driven — no mock data.
- Job postings are **global** (posted by super_admin, visible to every college) or **college-scoped** (posted by a college/branch admin, visible to that college only), shown alongside aggregated job-board listings.
- Assignment "Review" button routes directly to `/assignments/[id]/results` (not through the exam page).

## Legal & consent

- Operator details, contact emails and `TERMS_VERSION` live **only** in `lib/legal.ts` — never inline them in page copy.
- Legal pages must describe what the code actually does. When you add a data field, a third-party processor (e.g. a new AI/email provider) or a new browser-storage key, update `/privacy` (data + processor tables) and `/cookies` (storage table).
- Onboarding requires the consent checkbox; the backend rejects `complete-onboarding` without `accept_terms: true`. Bump `TERMS_VERSION` on material changes.
- Google Analytics loads only after opt-in via `components/cookie-consent.tsx` — never add tracking scripts directly to `app/layout.tsx`.
- New public routes must also be added to `PUBLIC_ROUTES` in `proxy.ts`.

## Autofill extension

- `/extension` (`app/(dashboard)/extension/page.tsx`, client in `lib/autofill.ts`) detects the extension (`careerezi:ping`), connects it (`POST /autofill/session` → `chrome.runtime.sendMessage(id, careerezi:connect)`) and edits `autofill_prefs`. Works only in Chromium browsers on an origin listed in the extension's `externally_connectable` (set by its build).
- **Saved answers** (`components/extension/saved-answers.tsx`, `fetchSavedAnswers` / `updateSavedAnswer` / `deleteSavedAnswer`): answers the student saved from a form through the extension's "Save this answer for next time". The page only lists, edits (`ModalForm`) and deletes them; saving happens in the extension. Backend `app/services/autofill_answers.py` refuses sensitive and company-specific ones and has the final say.
- **From the extension's job panel**, "Improve my resume for this job" opens `/resume?tab=ats&from=extension`; the resume page collects the job from the extension (`takeExtensionJob` → `careerezi:takeJob`, once) instead of sessionStorage — `job_id` (`ext-…`) when the posting is in our feed, else its text in the JD box.
- **Resume copies** (`lib/resume-copies.ts`): the builder (`/resume`) calls `useResumeCopies` (`hooks/use-resume-copies.ts`), which keeps a rendered copy of each builder resume on the server (`PUT /student/resume/copies`, only resumes whose `contentKey` changed, 3 s after edits settle), and `/extension` calls `syncResumeCopies` on load — the extension's resume picker attaches and scores those. Keep both calls if the pages are restructured.
- **Telling the extension** (`lib/autofill.ts`, fire and forget): `refreshExtension()` (`careerezi:refresh`) after resume copies, finalize/unfinalize, prefs or saved-answer changes, so its picker and answers update at once; `notifyExtensionApply()` (`careerezi:applyClicked`) right after Apply's `window.open` on `/jobs` and `/jobs/[id]`, so the employer form is scored against that job and its fill joins the same tracker row. Call both after any new Apply / resume-changing path.
- **Reports** (`/super-admin/autofill`, `fetchAutofillReports`): "This page didn't fill properly" clicks from the extension, grouped by site; "Mark as fixed" resolves the whole site. The extension's AI answers and drafts are described in the privacy policy (§2.2 and the OpenAI row): update it when what is sent changes.
- Env: `NEXT_PUBLIC_CAREEREZI_EXTENSION_IDS` (comma-separated extension IDs — store ID and/or an unpacked dev ID) and `NEXT_PUBLIC_CAREEREZI_EXTENSION_URL` (store listing, shows "Add to browser"). Without IDs the page says the extension isn't installed.
- Add it to `components/landing/capability-grid.tsx` once the store listing is live (landing claims must stay true).

## Career Profile

- `/career-profile` is where students enter education, projects, experience, skills, achievements and outside certificates. The resume builder and the public page **read** this data; never add a second form for the same facts.
- The forms are shared: `components/career-profile/item-forms.tsx` (`ItemDialog`, `AboutDialog`) and `skills-editor.tsx`. Reuse them anywhere a student edits these facts (the resume builder included). Types + API helpers: `lib/career-profile.ts`. Field rules mirror `SECTIONS` in the backend `app/services/career_profile.py`, which has the final say.
- The public page (`components/public-profile-view.tsx`) renders the same data. It must import only pure modules — `lib/ym.ts` (dates) and `lib/career-profile-labels.ts` (labels) — never `lib/career-profile.ts` at runtime, which pulls in the logged-in API client. Section show/hide, order and the page design live on `/career-profile/customize`; the backend removes hidden sections from the payload.
- **Portfolio design** is a fixed spec (`lib/portfolio-design.ts`: layout, accent, heading font, mode, banner, section_order) validated by the backend (`career_profile.DESIGN_OPTIONS`) and applied by `PublicProfileView` through `.pf-accent-*` / `.pf-heading-*` classes in `globals.css`. Never let students (or the future AI designer) inject HTML/CSS — add a new option to the spec instead.
- **Portfolio theme `mode`**: `auto` follows the visitor's CareerEzi theme (default dark), `dark` adds `.dark`, `light` adds `.pf-force-light` — which re-applies the `:root` light tokens and is excluded from the `dark:` variant (`@custom-variant dark` in `globals.css`) and from `.dark …` rules. Any new `.dark .x` rule in `globals.css` needs `:not(.pf-force-light *)` too.
- The resume builder (`/resume`) is built the same way: `lib/resume.ts` merges the Career Profile with the resume's stored choices (`buildResumeData`) into the `ResumeData` the templates (`components/resume/templates.tsx`) render; `components/resume/resume-editor.tsx` is the left panel. Opening a shared form with `resume={…}` adds an **Only this resume** button that records a per-field override (`withOverride`) instead of saving to the profile. Never give the resume builder its own copy of profile facts.
- **Resume PDFs are always real text.** `ats` downloads from the backend (`/student/resume/pdf`, one click); every designed template downloads via the browser's "Save as PDF" (`window.print()` on `#resume-print-area`, which is portalled into `<body>` — see `@media print` in `globals.css`). Never bring back the html2canvas screenshot export: it produced image-only PDFs that ATS software reads as empty. `TEMPLATE_LAYOUT` in `lib/resume.ts` (ats / single / two) drives the download label and must match `TEMPLATE_LAYOUT` in backend `resume_ats.py`, which scores layouts 16 / 14 / 10.
- **Rules for resume templates (ATS text layer)** — every new template must follow them; verify with `pdftotext` on a print-to-PDF:
  - icons as SVG (lucide), never emoji or symbol glyphs — those become stray characters;
  - `letterSpacing` at most `0.05em` — wider tracking splits headings into letters ("S U M M A RY");
  - no `position: relative/absolute` wrapper around text (decorations only) — positioned elements are written to the PDF out of order;
  - standard headings (Summary, Experience, Education, Projects, Skills…), the initials placeholder marked `resume-initials`;
  - contact details through `components/resume/links.tsx` (`contactItems` / `ResumeLink` / `hrefOf`): LinkedIn and GitHub print as the words "LinkedIn" / "GitHub" linked to the full URL, email links to `mailto:`, and a value that isn't a web address is shown as plain text, never linked (same rule as `_href` in backend `resume_pdf.py`). Projects use `ProjectLinks` ("Live Demo" + "GitHub"/"Source Code" from `live_url` / `repo_url`) and certificates `CertLink` ("Certificate" → credential URL, or the CareerEzi `/verify/<uid>` page for our own certificates) — mirrored by `_project_links` / `cert_line` in `resume_pdf.py`;
  - render ONE sheet (`width: 794, minHeight: 1123`) and leave page breaks to `components/resume/paged.tsx` (`<PagedResume>`, used by the builder preview, the public page and both print copies): it moves any block crossing an A4 edge to the next page (fixed 40px top / 36px bottom page margins) and stretches the sheet to whole pages. Keep entries as normal-flow blocks (no `position`/float around text, no fixed heights) so it can find them; when printing, a moved block becomes a forced break via `[data-page-start]` in `globals.css`.
- **Templates live in `components/resume/templates.tsx`** (`TEMPLATES`, `RENDERERS`) — shared by the builder and the public resume page, so they must stay pure (no API client).
- **Finalized resume** (`lib/final-resume.ts`, backend `app/services/final_resume.py`): "Finalize" in the builder (`components/resume/finalize.tsx`) freezes the rendered resume + template. It is what `/u/<username>/resume` shows (opt-in; email/phone stripped unless the student allows them) and what `/jobs` scores per job (`components/resume-match-dialog.tsx`, always the ATS-template PDF that gets sent). There is ONE final resume; it records the builder `resume_id` it came from. "Changed since finalized" compares `contentKey()` with the stored `content_key` only on that resume — any other resume (e.g. a tailored copy) shows "Make this final" with what it replaces, and the switcher marks the final one. Job badges use `job-matches`, which never calls the AI; jobs are read by AI Job Assist in the background and stored on the job row, and a "Resume match" click reads a job only if nobody has yet. "Improve for this job" hands the job (`{job_id, text}`) to the ATS tab via sessionStorage `careerezi-ats-job` (`/resume?tab=ats`), where it can be tailored in one AI request.
- **Job page** `/jobs/[id]` (`fetchJob` → `GET /jobs/view/<id>`): posting, eligibility, skills, description, and a side column with Apply (tracked + Undo), resume match (auto when the job is already read), **Practise for this job** (mock interview, track `job`, opens `/interview/<uid>`) and the AI writer. Feed card titles link here; `/jobs?tab=applications` opens the tracker.
- **Job alerts**: `components/jobs/job-alerts.tsx` in the filter sidebar saves the current filters as an alert (pushed to the student's phone) and lists/pauses/deletes them; clicking one applies its filters. Admin job forms show a live "N of M students meet these rules" (`fetchEligibleCount`) — notifications go only to eligible students.
- **Jobs page filters**: `components/jobs/job-filters.tsx` — sidebar on desktop, left Sheet on mobile; domain, experience (Internship, Fresher, ≤1/≤2/≤3 yrs, 3+ yrs), job type, work mode, date posted, location, applied / not applied, eligibility (Eligible / Check / Likely ineligible / Not eligible / Not checked — `ELIGIBILITY`, multi-select), source; sort also has "Eligible first" (ranked on the server); every option counts jobs with the other filters applied — counts come from the server's `facets` (`JobFilterPanel facets=…`). Search also matches AI-read skills.
- **Jobs page is server-paginated** (`fetchJobsPage` → `GET /jobs/?page=…`, 12 per page): filtering, facet counts and every sort (incl. Best match) happen on the backend (`job_listing.py`); the page holds only the current page's jobs, so never filter/sort/count `jobs` in the browser again. Filter/sort changes reset to page 1, search is debounced 300 ms, stale requests are aborted. Card descriptions are a 400-char preview — the job page (`/jobs/[id]`) has the full text.
- **Jobs page** (`/jobs`, types + API in `lib/jobs.ts`): each job from `GET /jobs/` carries `eligibility` (backend RULES — `components/jobs/eligibility.tsx` renders the chip and the reason list), `ai_read` and `application`. A `blocking` eligibility (a failed college rule) disables Apply; AI-read hints never block. Apply opens the employer page **synchronously** (popup blockers) and then records the application (`recordApply`), with an Undo toast that deletes it. "Best resume match" sort is done by the backend (stored reads only, free); card badges still come from `job-matches` for the jobs on screen. The **My applications** tab is `components/jobs/application-tracker.tsx` (status, next-step date, notes, add a job applied to elsewhere; `StatusTimeline` shows each application's status history, also in the admin views; Remove only shows when `can_delete` — CareerEzi applications become Withdrawn instead); keep job cards' `application` in sync when the tracker changes. The match dialog shows eligibility and, when `report.ai.available` (pack `job_assist`), `components/jobs/application-writer.tsx` (cover letter / referral ask / recruiter email from the finalized resume). AI errors carry the code in `error` and readable text in `message` — show `message`.
- **Did you apply? + job email**: Apply only opens the employer page, so the click is unconfirmed until the student answers. `components/jobs/apply-check.tsx` stores the click in sessionStorage `careerezi-apply-check` and `ApplyCheckDialog` asks when the tab regains focus (≥ 8 s away); unconfirmed tracker rows ask inline (`ConfirmButtons`). `components/jobs/job-email.tsx` (`useJobEmail` — one fetch per page, refetched on window focus) is `GmailForwardingCard`: the two-step Gmail setup (add the job email as a forwarding address, then a filter with the backend's `filter_query`) and its status (none / code — shows Gmail's code / verified / connected). Students keep applying with their own email. Employer emails forwarded by that filter confirm applications and move statuses on the backend; the **Job inbox** tab (`components/jobs/job-inbox.tsx`) lists them and links unmatched ones — employer HTML is rendered only in a sandboxed `iframe srcDoc` without `allow-scripts`. Everything hides itself when the backend says `enabled: false`.
- **Job sources** (`/super-admin/jobs` → `components/job-aggregator-panel.tsx`): feed filter (India/remote, domain switch + domains IT / Electronics (ECE) / Electrical (EEE) — `DOMAIN_META`, at least one on — max age; never experience), the sources (Adzuna, Jooble, JSearch with keys; Himalayas and SimplifyJobs free) and `components/job-source-companies.tsx` (company careers pages: paste a careers link, Check previews, toggle/remove). Source id `company` shows as "Company careers".
- **Admin job pages** (`/super-admin/jobs`, `/admin/jobs`, `/branch-admin/jobs`) share `components/admin/job-eligibility-fields.tsx` (hard rules: CGPA, backlogs, 10th/12th %, branches, passout batch), `job-applicants-dialog.tsx` (per-job applicants + CSV) and, for college/branch admins, the **Student applications** tab (`student-applications.tsx`, server-paginated). Branch choices come from the college's own list (`useBranches` in `lib/branches.ts`, `GET /branches`) — never hardcode a branch list. Single-branch fields use `components/admin/branch-select.tsx` (`BranchSelect`, `allowNew` only where the backend allows a new branch: super-admin student forms); the bulk upload's 409 `new_branches` is reviewed in `components/admin/new-branches-review.tsx`; super admins rename/merge branches from the Branches button on `/super-admin/colleges` (`college-branches-dialog.tsx`). Call `invalidateBranches()` after anything that can add a branch.
- **Plans and access**: `/super-admin/plans` (list), `/super-admin/plans/<id|new>` and `/super-admin/colleges/<id>/access` share `components/admin/access-editor.tsx` (the tick lists) and `components/admin/editor-page.tsx` (save bar, unsaved-changes guard). A college either uses its plan's access (`follows_plan`) or custom access, and a branch can have its own domains and courses (`branch_access`, the branch picker on the access page); see "Plans" and "Branches" in the backend CLAUDE.md. A new kind of lockable content must be added to the editor, `lib/college-access.ts`, the backend's `ACCESS_FIELDS`, and the vendor's read-only view (`components/vendor/college-access.tsx`, backend `access_view.py`).
- **ATS check tab**: `components/resume/ats-panel.tsx` (API in `lib/resume-ats.ts`); AI cards render only when the report says `ai.available` (unlicensed colleges never see them). "Improve for this job" hands `{job_id, text}` (sessionStorage `careerezi-ats-job`), and the tab matches with the job's stored read. **Tailor** ("Tailor my resume for this job" / "Improve my whole resume" / "Fix with AI" on rewritable check rows) is one `ats-tailor` request reviewed in `components/resume/tailor-review.tsx` (before → after, editable bullets, concise/detailed, live re-score, "Do you have this?" skills); `lib/resume-tailor.ts` (`applyTailor`, pure) turns the choices into resume-only changes, applied as ONE step to this resume or a new copy.
- **Undo / redo** in the builder (`app/(dashboard)/resume/page.tsx`): every resume change goes through `commit()` (snapshots of the whole store, 50 steps; edits within 800 ms merge; `updateDoc(fn, true)` forces its own step — use it for template switches, resets, AI applies). Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y outside text fields. Career Profile edits are not in this history. **Several resumes**: `components/resume/resume-switcher.tsx` (switch / rename / copy / delete, max `MAX_RESUMES` 5); `extra_skills` are resume-only skills printed after the profile's.
- Dates are `'YYYY'` or `'YYYY-MM'` strings. Use `YMInput` and `formatYM`/`formatRange`, never `<input type="month">` (it can't hold year-only and Safari desktop lacks it).
- `components/photo-picker.tsx` uploads a cropped photo or picks a preset. Uploaded avatars are **relative** `/static/uploads/...` paths, so render user photos through `UserAvatar` or `media()` from `lib/public-profile.ts`, never a raw `<img src={user.avatar}>`.

## Key gotchas
- `api.ts` has `Content-Type: application/json` as instance default. The request interceptor deletes it for `FormData` payloads so Flask's `request.files` is populated correctly. If file uploads return "No file provided", check that this interceptor logic is intact.
- **Sticky sidebar in flex layout**: put `lg:sticky lg:top-4` on the column div (direct flex child), NOT on an inner `GlassCard`. Also add `lg:items-start` to the flex row — without it, flex stretches the column to full row height and sticky has nothing to pin against.
- **Tailwind classes stored in the DB** (e.g. `companies.logo_color` gradients) never appear in source, so Tailwind won't generate them. The gradient stops are safelisted with `@source inline(...)` at the top of `globals.css` — extend that list if seed data uses a new colour or shade.
- **Company-prep logos** go through `lib/company-logos.ts`: a local file from `/public/Company_logos` (matched by slug prefix) or else the single-letter fallback. There is no remote logo service — Clearbit's logo API is gone and name-guessed domains showed wrong logos.
- **Company-prep text is Markdown** rendered by `components/rich-text.tsx` (bold/italic/inline code, bullets, numbered lists, fenced code blocks, pipe tables). Keep content within that subset.
- **Admin student lists are server-paginated.** `/admin/students`, `/branch-admin/students` and `/super-admin/students` take `page`, `per_page` (max 100), `sort`, `order`; never fetch "all" students into the browser. Stat cards and filter dropdowns on `/admin/students` come from the response's `stats` / `filter_options`, not from the loaded page. Use `PaginationBar` + `SortButton` (or `DataTable`'s `server` prop) for new lists.
- **Student dashboard loads in parts:** the page shows as soon as `GET /student/dashboard` answers; the leaderboard and jobs cards load on their own (`LoadingCard` until then). Never put them back in one `Promise.all`: the slowest call then holds the whole page.
- **Windowed pagination**: for lists with 1,000+ pages (e.g. aptitude has 10,000+ questions = 2,000 pages), never render all page buttons. Use a sliding window: show page 1, ellipsis, current±delta, ellipsis, last. Rendering 2,000 buttons freezes the UI.
- **Practice MCQ page** (`/practice-mcq`): aptitude left panel uses `aptSidebarOpen` state for mobile collapse. On mobile, selecting a subtopic auto-closes the panel (`if (window.innerWidth < 1024) setAptSidebarOpen(false)`). The `fireStars()` + `answerFeedback` flash is shared between programming and aptitude views — `answerFeedback` state lives at the top of `PracticeMCQContent`.

## Course & Lesson Content Architecture

- **Courses are created via the super-admin UI** (`/super-admin/courses`) — no seed scripts. Super admin creates: course metadata, levels, lessons.
- **Lesson content lives in frontend TS files**, not in the DB. When creating a course with id `java`, create `frontend/content/courses/java.ts` exporting `Record<lessonOrder, markdownString>`, then register it in `frontend/content/index.ts`.
- Student learn page renders content via `renderContent()` — first checks `lesson.content` (DB), then falls back to the TS file text, fetched from `GET /api/lesson-content/<courseId>` (`app/api/lesson-content`). That route asks the backend with the student's token whether the course is open before sending anything.
- **`content/` is server-only.** Never import it from a client component: the whole course text would land in the public JS. `import "server-only"` in `content/index.ts` makes the build fail if that happens.
- `renderContent()` supports: headings (H1/H2/H3), fenced code blocks with language labels, unordered/ordered lists, blockquotes, tables, bold/inline-code, and custom blocks (`:::scenario`, `:::tip`, `:::insight`, `:::challenge`, `:::mistake`).

### MCQ Practice Tab (lesson_id-driven)

- The learn page Practice tab is **fully dynamic**: shown for any course that has levels in the DB (`isModular = course.levels.length > 0`).
- MCQ questions are linked to lessons via the `lesson_id` FK on `mcq_questions`. Upload MCQs per lesson via `POST /super-admin/lessons/<lesson_id>/mcq/upload`.
- The practice tab fetches counts via `GET /mcq/lesson-counts?course_id=X` and questions via `GET /mcq/questions?lesson_id=X`.

### Assignment Tab (level_id-driven)

- Assignments are level-based: `assignment_questions` have a `level_id` FK. Upload CSVs per level via the super-admin courses UI.
- The learn page assignment tab filters `/assignments/list` by `course_id` automatically.
- Assignment router pushes to `/assignments/<level_id>` (integer DB ID, not a string slug).

### Checklist for adding a new course (e.g. `java`)

1. Create course in super-admin UI with id `java` (string slug — used in URL and content file key)
2. Create levels and lessons in super-admin UI
3. Create `frontend/content/courses/java.ts` — `Record<lessonOrder, markdownString>`
4. Register it in `frontend/content/index.ts`
5. Upload MCQs per lesson via `POST /super-admin/lessons/<lesson_id>/mcq/upload`
6. Upload assignment questions per level via the super-admin courses UI (CSV)

#### Adding course content from a Word document (.docx)

See memory file `feedback_course_content_from_docx.md` for the full extraction workflow (XML parsing, lesson splitting, element→markdown conversion, image handling).

### Domain / Aptitude / Coding content management

- Domains: managed via super-admin UI — full CRUD + course mapping with up/down arrow reordering. Domain `id` is a permanent slug set at creation and **cannot be changed**. `bg_color` is auto-derived from `icon_color`. Course mapping uses `PUT /super-admin/domains/<id>/courses` (replaces full mapping atomically).
- Aptitude questions: super-admin UI (`/super-admin/aptitude`) — CSV bulk upload only.
- Running student code (`/coding`, `/lab`): always through `runPractice()` in `lib/practice-run.ts`. It queues the run and polls for the result; do not post to `/coding/run` or `/coding/submit` directly.
- Lesson pictures: put the PNG in `public/`, name the `.png` in the lesson, then run `node scripts/make-webp.mjs` and commit the `.webp` too. `lib/lesson-image.ts` (web) and `lessonImageSmall` (mobile `lib/lessons.ts`) load the `.webp` and fall back to the original. Keep the PNGs: older app versions use them.
- **Kept page data** (`lib/page-data.ts`, TanStack Query): student list pages load with `usePageData(key, load, { error })`. Copies live in the tab's memory: shown at once on the next visit, refreshed in the background after a minute, gone on a browser refresh or logout. Every successful write through `api` drops them, so a new action that gives points needs nothing extra; only writes listed in `HARMLESS` keep them. Work that is saved after its request answered must call `announceMutation()` (see `runPractice`). Used by dashboard, learn, coding (2 pages), jobs, leaderboard. Never for exam pages.
- Leaderboard: `getLeaderboard()` in `lib/leaderboard.ts` (first N + the places around the student); never load the whole college.
- Coding problems: super-admin UI (`/super-admin/coding`) — CRUD form + JSON bulk import. Bulk import upserts by slug. (There is no coding seeder — `seed_coding.py` was removed; recover it from git history if the initial bulk data is needed again.)
