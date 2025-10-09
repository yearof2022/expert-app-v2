# Previewing `platform_v_5.jsx`

A complete Vite workspace is now included so you can run the dashboard locally without any extra scaffolding. The entry point wraps the `platform_v_5.jsx` export and wires up Tailwind CSS, Sonner toasts, and the lightweight UI primitives used throughout the experience.

## Prerequisites
- Node.js 18 or newer
- npm 9 or newer (or another package manager that understands the supplied `package.json`)

## Install & run
```bash
npm install
npm run dev
```
The development server starts on <http://localhost:5173> by default. Any changes to files under `src/` hot-reload automatically.

## Project layout
```
.
├── index.html              # Vite HTML entry that mounts the app
├── platform_v_5.jsx        # Re-exports the main dashboard component
├── src/
│   ├── App.tsx             # Full dashboard implementation
│   ├── main.tsx            # React 18 bootstrap + Sonner Toaster
│   ├── index.css           # Tailwind base layer + dialog helpers
│   └── components/ui/      # Minimal UI primitives used by the app
└── tailwind.config.js      # Tailwind configuration for the preview
```

> **Note**
> The execution environment used to prepare this change still cannot reach the public npm registry (HTTP 403). Running the preview therefore requires installing dependencies on a network that can reach npm.
