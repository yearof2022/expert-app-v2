# Previewing `platform_v_5.jsx`

This repository only contains the main dashboard component. To spin up a working preview you will need to provide a React tooling stack locally because the execution environment used for this change does not allow downloading npm packages (registry access returns HTTP 403).

## Local preview steps

1. Make sure you have Node.js 18+ installed.
2. Run `npm install` to pull the dependencies listed in `package.json`.
3. Create a minimal Vite entry point (for example `src/main.tsx`) that renders the default export from `platform_v_5.jsx` and mount it onto an element in `index.html`.
4. Start the dev server with `npm run dev` and open the shown URL.

> **Note**
> During development here we attempted to install the dependencies, but the registry responded with `403 Forbidden` (see terminal log in this commit). Because of that limitation we were unable to launch the dev server or capture a screenshot directly inside this workspace.

If you already have an existing React host shell, you can alternatively import the component there and reuse its local storage–backed data model for the demonstration.
