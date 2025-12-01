# FE-Envirolytics

Front-end for **Envirolytics** – an environmental analytics and monitoring platform that helps agencies and communities track conditions, explore forecasts, and generate reports for decision-making.

This app is built with **React**, **TypeScript**, and **Vite** for a fast, modern development experience.

---

## 📂 Project Structure

```text
src/
├── app/                      # Application shell & entry
│   ├── App.tsx              # Root layout + navigation
│   └── main.tsx             # React entry point
├── api/                      # API clients and data access layer
├── assets/                   # Static assets (logos, images, SVGs)
├── components/               # Shared, reusable UI components
├── features/                 # Feature-based modules (pages + logic)
│   ├── account/             # User profile & account settings
│   ├── agencies/            # Agency / contact management
│   ├── campaign/            # Campaign & activity management
│   ├── dashboard/           # Main dashboard views
│   ├── feedback/            # Feedback viewing / moderation
│   ├── forecast/            # Forecast & what-if scenario views
│   └── reports/             # Report generation views
├── lib/                      # Utilities, helpers, and shared logic
├── types/                    # Global TypeScript types & DTOs
├── index.css                 # Global styles
└── App.css                   # App-level layout & sidebar styles
````

---

## 🚀 Getting Started

### Prerequisites

* **Node.js** ≥ 16 (recommended: latest LTS)
* **npm** or **yarn** (examples below use npm)

### Installation

Install project dependencies:

```bash
npm install
```

### Development

Start the development server with hot module replacement (HMR):

```bash
npm run dev
```

By default, the app runs at: `http://localhost:5173`

### Production Build

Create an optimized production build:

```bash
npm run build
```

### Preview Production Build

Serve the built assets locally for verification:

```bash
npm run preview
```

### Linting

Run ESLint to check code quality:

```bash
npm run lint
```

---

## 🛠 Tech Stack

* **React** – Component-based UI
* **TypeScript** – Static typing for safer refactors
* **Vite** – Lightning-fast dev server & bundler
* **ESLint** – Linting and style checks
* **CSS** – Custom styling for layout and theme

---

## 📦 Available Scripts

| Command           | Description                  |
| ----------------- | ---------------------------- |
| `npm run dev`     | Start development server     |
| `npm run build`   | Build the app for production |
| `npm run preview` | Preview the production build |
| `npm run lint`    | Run ESLint over the codebase |

---

## 🔧 Project Highlights

* Feature-based folder structure aligned with Envirolytics domains
  (Dashboard, Forecast, Campaign, Agencies, Feedback, Reports, Account)
* Modular, reusable components for charts, layouts, and forms
* TypeScript-first codebase for clarity and maintainability
* HMR-enabled development via Vite for quick UI iteration
* Ready to integrate with Envirolytics backend services (API layer scaffolded)

---


