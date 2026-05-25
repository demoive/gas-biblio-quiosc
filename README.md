# Biblioteca Quiosc

Google Apps Script web app that lets children check library books in and out from a tablet kiosk, while the librarian continues to manage everything in the same Google Sheet.

## Architecture

```
ePergam (Generalitat) ──→ Drive (XLS file) ──→ ?action=catalog ──→ tablet IndexedDB
                                                                         ↓
tablet kiosk (WebAppMain.html) ─────────────── ?action=checkout/return ──→ transaccions sheet
                                               ?action=students&q= ──→ estudiants sheet
```

- **No `catàleg` sheet.** The Drive XLS is the catalog source of truth. The `?action=catalog` endpoint parses it on demand via a server-side Drive XLS→Sheets conversion (no vendored parser).
- **Append-friendly transactions.** Each loan is one row: `DATA_PRESTEC` filled on checkout, `DATA_RETORN` filled on return. The librarian can edit either column directly.
- **No real authentication.** The web app is `ANYONE_ANONYMOUS`. Students identify with a name typeahead + 3-emoji PIN. The PIN is stored as a plain string in the `estudiants` sheet.

---

## Sheets

### `estudiants`
| Column | Description |
|--------|-------------|
| `ID_ESTUDIANT` | Auto-derived key: `{CLASSE}-{NOM}` (e.g. `4A-MARIA`). Collisions get a trailing index: `4A-MARIA-2`. |
| `NOM` | First name |
| `COGNOM` | Last name |
| `NIVELL` | Grade level (P3…P6, 1r…6è) |
| `CLASSE` | Class letter (A, B, C…) |
| `EMOJI_PIN` | 3-emoji sequence, e.g. `🐱🌈🦊`. Order matters. |
| `BAIXA` | `TRUE` = student has left. Rows with `BAIXA = TRUE` are invisible to the app. |

### `transaccions`
| Column | Description |
|--------|-------------|
| `ID_TRANSACCIO` | `T-{row_number}` at creation time, e.g. `T-17` |
| `ID_LLIBRE` | `NUMERO` from the ePergam catalog |
| `ID_ESTUDIANT` | FK → `estudiants.ID_ESTUDIANT` |
| `DATA_PRESTEC` | Checkout timestamp |
| `DATA_RETORN` | Return timestamp. Empty = still checked out. |
| `VALORACIÓ` | Optional star rating (future use) |
| `RESSENYA` | Optional review text (future use) |

Book availability is derived at runtime: if the last row for a given `ID_LLIBRE` has `DATA_RETORN` empty, the book is checked out. The librarian can force-return a book by filling `DATA_RETORN` directly.

---

## API Endpoints

All endpoints use `doGet` with `?action=` query parameters (no `doPost` — GAS redirects POST to login even on anonymous deployments).

| URL | Description |
|-----|-------------|
| `/exec` | Serves the kiosk SPA (`WebAppMain.html`) |
| `/exec?action=catalog` | Full catalog JSON from Drive XLS (for IndexedDB seeding) |
| `/exec?action=students&q=mar` | Student typeahead (min 2 chars). Never includes `EMOJI_PIN`. |
| `/exec?action=status&bookId=<NUMERO>` | `{ disponible, estudiant?, data? }` |
| `/exec?action=checkout&bookId=<id>&studentId=<id>&pin=🐱🌈🦊` | Check out a book |
| `/exec?action=return&bookId=<id>&studentId=<id>&pin=🐱🌈🦊` | Return a book |

All JSON responses: `{ success: boolean, message?: string, data?: any }`.

---

## File Reference

| File | Purpose |
|------|---------|
| `appsscript.json` | Manifest: scopes, Drive API v3, webapp config |
| `CONFIG.js` | Global config + `setupConfiguration()` + `resetTriggers()` |
| `Database.js` | Sheet read/write: students, transactions |
| `Api.js` | Business logic: catalog, student search, checkout, return |
| `WebApp.js` | HTTP entry point: `doGet` router + `jsonOut_` |
| `FetchCatalog.js` | ePergam XLS fetch (`fetchAndSaveEpergamXls_`) + Drive parse (`readCatalogFromDrive_`) |
| `Triggers.js` | Time-based trigger handler (`triggerOnCronUpdateCatalog`) |
| `Code.js` | `onOpen` menu + `showLibraryUI` + `syncCatalogManual` |
| `LibraryUI.html` | Admin sidebar (kept for future back-office operations) |
| `WebAppMain.html` | Kiosk SPA — to be implemented |

---

## Setup

### 1. Script Properties

Run `setupConfiguration()` from the GAS editor (menu: **Biblioteca → Configuració…**). It will prompt for:

| Property | Description |
|----------|-------------|
| `EPERGAM_SCHOOL_ID` | School code used in the ePergam URL, e.g. `08038260` |
| `GOOGLE_DRIVE_FILE_ID` | Drive file ID of the XLS catalog (create a placeholder file first) |
| `SPREADSHEET_ID` | ID of the Google Spreadsheet containing `estudiants` and `transaccions` |

### 2. Sheets

Create the `estudiants` and `transaccions` sheets in the spreadsheet with the exact column headers listed above. The first row of each sheet is the header row.

### 3. Trigger

Run `resetTriggers()` from the GAS editor. This creates a daily trigger at 03:00 Europe/Madrid that saves the latest ePergam XLS to Drive.

### 4. Deploy

Deploy as a web app:
- Execute as: **Me**
- Who has access: **Anyone**

Copy the `/exec` URL — this is the kiosk URL to open on the tablet.

---

## Catalog Sync

The catalog XLS is fetched from ePergam once per day by the cron trigger and saved to the configured Drive file. The librarian can also trigger a manual sync from the **Biblioteca** menu → **Sincronitzar catàleg**.

When `?action=catalog` is called (tablet IndexedDB refresh), the script downloads the XLS blob from Drive, converts it to a temporary Sheets file via the Drive API (server-side BIFF8 parsing, no library needed), reads the 5 relevant columns (`NUMERO`, `TITOL`, `AUTOR`, `NIVELL`, `ESTAT`), and deletes the temporary file.

---

## Development

```bash
clasp login
clasp clone <scriptId>   # or clasp pull to sync
clasp push               # push local → remote
clasp open               # open in web editor
clasp logs               # view execution logs
```
