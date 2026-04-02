# Shikamaru

Local dashboard for reading the `vembrace` repository, storing coverage snapshots in SQLite, and serving the Cornucopia web build from a separate repository.

## Stack

- Vite + React
- Tailwind CSS
- Hono
- SQLite
- Flutter web build from the `cornucopia` repository

## Updated Flow

`cornucopia` is no longer part of this repository. It must be cloned separately into:

```bash
widget_documentation/cornucopia
```

The `flutter build web` output from that repository is then copied into:

```bash
public/widget-doc
```

Shikamaru loads the widget documentation from `/widget-doc/index.html`.

## Setup

Run the setup script from this repository root:

```bash
bash scripts/setup-shikamaru.sh
```

This script will:

- run `npm install`
- clone `git@github.com:mataharibiz/cornucopia.git` into `widget_documentation/cornucopia` if it does not exist yet
- run `flutter pub get`
- run `flutter build web`
- sync the web build output into `public/widget-doc`

If the `cornucopia` repository already exists, the script skips `git clone` and continues with the next steps.

## Local Development

```bash
npm run dev
```

Default ports:

- API: `http://127.0.0.1:8787`
- Web: `http://127.0.0.1:5174`

If you need a different port or database path:

```powershell
$env:PORT='8791'
$env:SHIKAMARU_DB_PATH='D:\Kerja\newVembrace\shikamaru\.data\shikamaru-dev.sqlite'
node server/index.js
```

## Cornucopia Sync

If you only need to re-copy an existing Flutter web build:

```bash
npm run sync:cornucopia:web
```

This command reads files from `widget_documentation/cornucopia/build/web` and copies them into `public/widget-doc`, including the base href patch for the `/widget-doc/` path.

## Scanning the Vembrace Repository

It is still recommended to run the sync flow from the `vembrace` repository, not from this repository. The script in `vembrace` scans the repo and sends the snapshot to Shikamaru.

```powershell
cd D:\Kerja\newVembrace\vembrace
python scripts/sync_local_test_analytics.py
```

If the dashboard repository lives in a different location:

```powershell
$env:SHIKAMARU_ROOT='D:\Kerja\newVembrace\shikamaru'
python scripts/sync_local_test_analytics.py
```

If you want to send the report directly to a dashboard URL:

```powershell
$env:SHIKAMARU_URL='http://127.0.0.1:5174'
python scripts/sync_local_test_analytics.py
```

Example for a deployed environment:

```powershell
$env:SHIKAMARU_URL='https://shikamaru.example.com'
python scripts/sync_local_test_analytics.py
```

## Endpoint

- `POST /api/scan`
  Body: `{ "repoRoot": "D:\\Kerja\\newVembrace\\vembrace" }`
- `POST /api/reports`
  Body: scanner report JSON from the `vembrace` Python script
- `POST /api/events`
  Body: `{ "eventType": "widget.test.finished", "subject": "widgets/common/button.dart", "payload": { ... } }`
- `GET /api/overview`
- `GET /api/files`
- `GET /api/events`
