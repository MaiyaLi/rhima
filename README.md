<div align="center">
  <img src="public/assets/rhima_symbol_transparent.png" alt="Rhima" width="140" />
  <h1>Rhima</h1>
  <p><em>A private, offline-first personal recordkeeping application for managing possessions, money, borrowing, lending, and documents.</em></p>
</div>

Rhima helps you keep track of the things that matter in everyday life—what you own, what you've lent or borrowed, who it's with, and your personal financial records—all stored locally with optional PIN protection.

---

## Features

- **Dashboard & Quick Actions** — See a summary of your records at a glance and add new entries quickly from the central action sheet.
- **Money & Payment Records** — Log income, expenses, and payment records to stay on top of personal finances.
- **Inventory & Possessions** — Catalog personal items, track details, and adjust quantities over time.
- **Borrow & Lend Tracking** — Record items or money borrowed from or lent to others, and mark them as returned when settled.
- **People Directory** — Organize contacts linked to your lending, borrowing, and financial records.
- **Documents** — Upload, store, and browse personal documents alongside your records.
- **Calendar & Reports** — View upcoming due dates and activity on a calendar, and review summary reports.
- **Global Search & PIN Lock** — Find any record across categories with universal search, and secure the app behind a local PIN lock.
- **Offline-First & Mobile Ready** — Designed for private local use on web and Android via Capacitor.

### Screenshots

| Dashboard | Money | Inventory | Records Hub |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/home.png" alt="Rhima Dashboard" width="190" /> | <img src="docs/screenshots/money.png" alt="Rhima Money" width="190" /> | <img src="docs/screenshots/inventory.png" alt="Rhima Inventory" width="190" /> | <img src="docs/screenshots/records.png" alt="Rhima Records Hub" width="190" /> |

### Brand & Mobile Assets

| App Symbol | Android Launcher | Android Splash |
| :---: | :---: | :---: |
| <img src="public/assets/rhima_symbol_clean.png" alt="Rhima Symbol" width="96" /> | <img src="android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png" alt="Rhima Android Icon" width="96" /> | <img src="android/app/src/main/res/drawable/splash.png" alt="Rhima Splash" width="160" /> |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS
- **UI & Motion:** Lucide React, Motion, Canvas Confetti
- **Mobile:** Capacitor (Android)

---

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- npm

### Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. *(Optional)* Copy `.env.example` to `.env.local` if you need custom environment variables:
   ```bash
   cp .env.example .env.local
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

### Build & Android Sync

```bash
npm run build
npx cap sync android
```
