# StudySprint — Smart Study Planner

A local-first study tracking and spaced-repetition analytics web application built for students preparing for exams and self-paced courses. StudySprint combines session logging, confidence tracking, rolling 7-day goal analytics, and automated revision alerts in a zero-backend dashboard.

- **Live App:** `[PASTE YOUR VERCEL LIVE URL HERE]`
- **Event:** IAIB 2026 Buildathon Submission

---

## Key Features (`F1–F6` & Enhancements)

- **F1 — Log Study Session with Strict Validation:** Record study date, subject (predefined list with color indicators or validated custom subject), duration (`25m`, `45m`, `60m` quick-presets or custom minutes capped at `720` per session and `1440` per calendar day), and confidence rating (`1–5`). Rejects empty fields, invalid characters, and impossible durations with inline error messages.
- **F2 — Instant `localStorage` Persistence:** All study entries and weekly hour targets persist locally in the browser (`localStorage`), surviving page reloads and offline sessions with zero login or external database required.
- **F3 — Live Edit & Delete Ledger:** View saved sessions sorted newest-first in the **Saved Study History** ledger, edit any entry inline with full validation, or delete records with instant recalculation across all KPI cards, charts, and alerts.
- **F4 — Real-Time Search & Multi-Filter Controls:** Filter study logs dynamically by subject/rating search text, subject dropdown, or start/end date range, with one-click filter reset.
- **F5 — Rolling 7-Day Goal, Confidence Analytics & Charts:**
  - Tracks total hours studied across a rolling 7-day window (`today` through `today - 6 days`) against an editable weekly target (default `7` hours) with overflow-clamped progress bar.
  - Identifies the **Weakest Subject** based on lowest average recorded confidence (`1–5`) alongside total hours logged.
  - Visualizes **Study Time per Subject** via interactive **Bar Chart** and **Donut Chart** views across `All Time` or `Last 7 Days`.
- **F6 — Automated Smart Revision Alerts:**
  - **Weekly Target Gap:** Live deficit calculation showing exact remaining hours needed to hit the 7-day goal, switching automatically to a completion state once reached.
  - **Subject Inactivity Alert:** Flags any tracked subject not revised in **3 or more days** with a direct `Revise [Subject]` quick-action button that pre-selects the subject in the log form.
- **Additional Enhancements:**
  - **Study Streak Counter:** Tracks consecutive active study days dynamically from logged history.
  - **Interactive Intro Canvas:** Dedicated landing view introducing the workflow before entering the dashboard.
  - **Responsive Mobile Layout (`375px+`):** Adaptive card stacking, mobile history cards, and accessible frosted-glass controls.

---

## Screenshots

| Desktop Dashboard | Mobile View (`375px`) |
| :---: | :---: |
| ![Desktop Dashboard](screenshots/desktop-dashboard.png) | ![Mobile Dashboard](screenshots/mobile-dashboard.png) |

---

## Run Locally

**Prerequisites:** Node.js (v18 or newer) — **no API keys or environment variables required**.

1. Clone the repository:
   ```bash
   git clone [https://github.com/kautsagarwal/studysprint-planner.git](https://github.com/kautsagarwal/studysprint-planner.git)
   cd studysprint-planner
   
