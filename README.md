# Eduscorium: Plan & Study Smart

Eduscorium is a local-first study planner and focus workspace built for students preparing for exams and self-paced courses. It combines session logging, confidence tracking, rolling 7-day goal analytics, automated revision alerts, and a built-in focus workspace in a zero-backend dashboard.

* **Live App:** https://eduscorium.vercel.app
* **Event:** IAIB 2026 Buildathon Submission

## Key Features (F1 to F6 & Extras)

* **F1: Log Study Session with Strict Validation:** Record the study date, subject (predefined list with color indicators or a validated custom subject), duration (25m, 45m, or 60m quick presets, or custom minutes capped at 720 per session and 1440 per calendar day), and confidence rating (1 to 5). Rejects empty fields, invalid characters, and impossible durations with inline error messages, and glides saved entries into the history ledger.
* **F2: Instant `localStorage` Persistence:** Study entries, weekly targets, and focus notes persist locally in the browser (`eduscorium_` keys with `try/catch` guards), surviving page reloads and offline sessions without any login or external database.
* **F3: Live Edit, Delete & Undo Ledger:** View saved sessions sorted newest first inside **Saved Study History**, edit any entry inline with full validation, or delete records with instant recalculation across KPI cards, charts, and alerts. Includes a 5-second Undo toast for accidental deletions.
* **F4: Real-Time Search & Multi-Filter Controls:** Filter study logs dynamically by subject or rating search text, subject dropdown, or start and end date range, with one-click filter reset.
* **F5: Rolling 7-Day Goal, Confidence Analytics & Charts:** Tracks total hours studied across a rolling 7-day window against an editable weekly target (default 7 hours) with an overflow-clamped progress bar, identifies the **Weakest Subject** based on lowest average confidence alongside total hours logged, and switches between interactive **Bar Chart** and **Donut Chart** views across `All Time` or `Last 7 Days`.
* **F6: Automated Smart Alerts:** Tracks the live weekly target gap (switching to a completion state once hit) and flags any subject not revised in 3 or more days with a quick `Revise [Subject]` action that pre-selects it in the log form.
* **Focus & Notes Workspace:** Dedicated tab with a Pomodoro focus timer (25m Focus / 5m Break), post-session self-audit, 5-bar mastery signal selector (1 to 5), and smart digital notes.
* **Additional Enhancements:** Study streak counter, clean baseline Intro view, and responsive layouts across desktop and simulated 375px mobile viewports.

## Tools & Libraries Used

* **Runtime & UI:** `react` (^19.0.1), `react-dom` (^19.0.1)
* **Build & Dev Server:** `vite` (^8.3.0), `@vitejs/plugin-react` (^6.1.1), `typescript` (^7.0.2), `tsx` (^4.21.0), `esbuild` (^0.25.0)
* **Styling:** `tailwindcss` (^4.3.3), `@tailwindcss/vite` (^4.3.3), `autoprefixer` (^10.4.21)
* **Charts, Icons & Motion:** `recharts` (^3.11.3), `lucide-react` (^0.546.0), `motion` (^12.23.24)
* **AI & Server Utilities (in `package.json`):** `@google/genai` (^2.4.0), `express` (^4.21.2), `dotenv` (^17.2.3)
* **Storage & Hosting:** Browser `localStorage`, GitHub, Vercel

## Screenshots

|||
| :---: | :---: |
| **Desktop View 1** | **Desktop View 2** |
| <img height="320" alt="ScreenShotPC1" src="https://github.com/user-attachments/assets/691169b7-1f9a-40b2-8d7e-4dd3d8d9e031" /> | <img height="320" alt="ScreenShotPC2" src="https://github.com/user-attachments/assets/61a3e9f7-a5ec-4ee2-8307-940d33bc7ed7" /> |
| **Desktop View 3** | **Desktop View 4** |
| <img height="320" alt="SreenShotPC3" src="https://github.com/user-attachments/assets/797f4f54-76b3-4074-99d0-33ae46373327" /> | <img height="320" alt="ScreenShotPC4" src="https://github.com/user-attachments/assets/40565e89-b710-4060-9775-c5f634cba8cd" /> |

| Mobile 1 | Mobile 2 | Mobile 3 | Mobile 4 |
| :---: | :---: | :---: | :---: |
| <img height="420" alt="ScreenShotM1" src="https://github.com/user-attachments/assets/473195ca-76e5-4b3c-b2c2-aa01868e5afd" /> | <img height="420" alt="ScreenShotM2" src="https://github.com/user-attachments/assets/968718a8-9b2e-48c0-97b9-5c2e983aea02" /> | <img height="420" alt="ScreenShotM3" src="https://github.com/user-attachments/assets/1b957011-b99c-4069-9eea-bbbdfcb3aff8" /> | <img height="420" alt="ScreenShotM4" src="https://github.com/user-attachments/assets/12db2815-7cd5-498d-bf55-f853a935f62f" /> |
## Run Locally

**Prerequisites:** Node.js (v18 or newer). No API keys or environment variables are required for the core local-first planner.

1. Clone the repository:
   ```bash
   git clone [https://github.com/kautsagarwal/studysprint-planner.git](https://github.com/kautsagarwal/studysprint-planner.git)
   cd studysprint-planner

---
