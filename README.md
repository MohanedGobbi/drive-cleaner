# Drive Cleaner

A Windows app that scans your drives, shows what's using space, and helps you reclaim it safely.

- **Scan any folder or drive** to see a size breakdown by folder, with categories like games, dev dependencies, and media flagged automatically.
- **Find duplicate files** using a multi-pass content hash (size, then partial hash, then full SHA-256) — not just filename or size matching.
- **AI-suggested recommendations** (optional): point it at a Gemini API key and it will suggest which large folders are safe to move or delete, with a plain-language reason for each.
- **Nothing is ever silently destroyed**: deletions go through the Windows Recycle Bin, and moving a folder to another drive leaves an NTFS junction behind so shortcuts and installs keep working.

## Requirements

- Windows 10 or 11
- [Python 3.10+](https://www.python.org/downloads/)
- [Node.js 18+](https://nodejs.org/)

## Quick start

Clone the repo, then from the project root just run:

```bash
start.bat
```

This will:
1. Install frontend dependencies (`npm install`) if they aren't already installed
2. Create a Python virtual environment and install backend dependencies if needed
3. Start the frontend dev server and the backend API together

Once it's running, open **http://localhost:5173** in your browser.

## Manual setup

If you'd rather run each part yourself:

**Backend**

```bash
python -m venv venv
venv\Scripts\activate
pip install -r backend\requirements.txt
uvicorn backend.main:app --reload
```

The backend runs on `http://localhost:8000`.

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and talks to the backend over `http://localhost:8000` and a WebSocket at `ws://localhost:8000/ws`.

## Configuration

AI recommendations and scan behavior are configured through environment variables. Copy the example file and fill in what you need:

```bash
copy backend\.env.example backend\.env
```

| Variable | Description | Default |
|---|---|---|
| `GEMINI_API_KEY` | Enables AI-suggested recommendations. Get one from [Google AI Studio](https://aistudio.google.com/apikey). Leave blank to skip this feature. | *(none)* |
| `MAX_SCAN_DEPTH` | How many folder levels deep a scan walks. | `6` |
| `EXCLUDED_PATHS` | Comma-separated paths that are never scanned (e.g. system folders). | `C:\Windows,C:\Program Files,C:\Program Files (x86)` |
| `MIN_DUPLICATE_SIZE` | Minimum file size (in bytes) considered when searching for duplicates. | `1048576` (1 MB) |

Restart the backend after changing `.env` — values are read once at startup.

## Usage

1. **Drives** — see an overview of all connected drives and how full they are.
2. **Scan** — enter a folder path (e.g. `C:\Users\yourname`) and start a scan. Results show the largest folders, sorted by size, with category tags for anything the app recognizes (games, dev dependencies, media, etc.). Click a folder row to expand its contents.
3. **Duplicates** — enter a folder path and search for duplicate files. Groups of identical files are shown together with the newest copy flagged, so you can decide what to keep.
4. **Settings** — view how the scanner and AI features are currently configured.

## Project structure

```
backend/    FastAPI service — scanning, duplicate detection, AI analysis, file operations
frontend/   React + Vite app
start.bat   Installs dependencies (first run only) and starts both services
```

## Tech stack

- **Backend:** Python, FastAPI, WebSockets, `send2trash`, `psutil`, Google Gemini API
- **Frontend:** React, Vite

## A note on safety

This tool can move and delete real files. Deletions are sent to the Recycle Bin (recoverable), and moves are implemented as a relocation plus an NTFS junction, so nothing at the original path actually breaks. Even so, review recommendations before acting on them, and keep backups of anything irreplaceable.
