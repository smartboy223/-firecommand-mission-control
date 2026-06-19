# Setup on a New PC

## Folder Layout

- `start.bat` stays in the project root.
- `app/` contains the runnable web app, backend simulator, package files, source code, and build config.
- `docs/` contains setup notes and project documentation.

## Windows Quick Start

1. Copy the full `firecommand-mission-control` folder to the new PC.
2. Install Node.js 20 LTS or newer from https://nodejs.org/.
3. Double-click `start.bat`.
4. The app opens at `http://localhost:3000`.

`start.bat` automatically enters `app/`, installs dependencies if `app/node_modules` is missing, and starts the dev server.

## Manual Start

```powershell
cd app
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Notes

- No API keys or `.env` files are required.
- `app/node_modules/` can be deleted before copying to reduce folder size; `start.bat` will reinstall it.
- `app/dist/` is generated output and can also be rebuilt with `npm run build`.
