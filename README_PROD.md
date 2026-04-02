# Shikamaru Production Deployment

This document covers Shikamaru deployment after the Cornucopia flow was moved into its own repository.

## Prerequisites

- Node.js and npm are available on the build/deploy server
- This repository has already been cloned
- The `cornucopia` repository is also available at `widget_documentation/cornucopia`
- Flutter SDK is available if the build server also rebuilds the widget documentation

## Asset Preparation

Make sure the Cornucopia assets are built and synced before building the Shikamaru frontend:

```bash
bash scripts/setup-shikamaru.sh
```

If your CI pipeline already cloned the `cornucopia` repository, the minimum steps are:

```bash
npm install
cd widget_documentation/cornucopia
flutter pub get
flutter build web
cd ../..
npm run sync:cornucopia:web
npm run build
```

The `flutter build web` output is then published by Shikamaru from `public/widget-doc`.

## Build

```bash
npm run build
```

The frontend output will be generated in `dist/`.

## Running the Server

Shikamaru runs the Hono API from `server/index.js`.

```bash
PORT=8787 node server/index.js
```

Optional environment variables:

- `PORT`: port server API
- `SHIKAMARU_DB_PATH`: override path SQLite file

Example:

```bash
PORT=8787 SHIKAMARU_DB_PATH=/var/lib/shikamaru/shikamaru.sqlite node server/index.js
```

## Deployment Notes

- Run `npm run sync:cornucopia:web` every time there is a new `cornucopia` build
- If the frontend is served separately from the API, make sure `/api` points to the Hono server
- If the frontend is served as a static build, make sure `/widget-doc/*` is also published from the Shikamaru build output
- `widget_documentation/cornucopia` is intentionally ignored by this git repository and is not committed
