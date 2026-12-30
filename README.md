# Filedrop

A deliberately simple self-hosted file drop: pick a file in the browser, hit upload, get back a link to it. Files are served back for 7 days and then deleted automatically.

This is a small personal tool, not a polished product. It has no accounts, no authentication, no database, and no fancy features — just a client, a tiny API, and a cleanup timer.

---

## How it works

```
Browser (React + Astryx)          Express API (Node 26)          Disk
─────────────────────────         ─────────────────────          ────────
pick a file  ──FormData POST──▶   POST /api/upload
                                  multer saves it as              uploads/
                                  <uuid>.<ext>                     <uuid>.<ext>
             ◀──{ ok, url }───     returns https://…/files/<name>
"Click to copy" link
                                  GET /files/<name> ──────────▶  read + download
                                  7-day cleanup sweep (hourly)
```

- **Client** — Vite + React 19 + TypeScript, UI from Meta's Astryx design system. One page: an Astryx `FileInput` (drag-and-drop dropzone) and an Astryx `Button` whose async `clickAction` does the upload. The returned URL is shown under the button; clicking it copies it to the clipboard (`navigator.clipboard`).
- **Server** — Express 5 + Multer, TypeScript run directly by Node 26 (Node strips the types; no build step). Files are saved under a random UUID + the original extension, so URLs are unguessable and the extension survives. Served back with `Content-Disposition: attachment` so an uploaded `.html` can never execute on the site's origin.
- **Retention** — every file lives 7 days from upload (checks file mtime). A sweep runs at boot and then hourly, deleting anything older. No database: the filesystem *is* the state.

## Repository layout

```
client/    Vite + React + Astryx frontend
  src/pages/Home.tsx     the whole UI + upload logic
  public/favicon.svg     upload icon favicon
server/    Express + Multer API
  index.ts               the whole server
  compose.yaml           docker compose for the API
  uploads/               uploaded files (not committed)
```

## API

### `POST /api/upload`

Multipart form upload, one file, field name **`file`**.

```bash
curl -F file=@photo.jpg http://localhost:3001/api/upload
```

Response:

```json
{ "ok": true, "url": "https://dropserver.example.com/files/3f2a1c4e-….jpg" }
```

Errors are JSON too: `{ "error": "no file" }` with status 400.

### `GET /files/<uuid>.<ext>`

Returns the stored file as an attachment download. The filename is a random UUID plus the original extension — the original filename is not kept.

## Configuration

- **API URL** — `API_URL` at the top of `client/src/pages/Home.tsx` (set it to your API origin, e.g. `https://api.example.com/`). If the client and API are served from the same origin through one reverse proxy, set it to `""` and the client will POST to `/api/upload` relatively.
- **Retention** — `MAX_AGE_MS` in `server/index.ts` (currently 7 days; sweep interval is the `setInterval` near the bottom, currently 1 hour).
- **Max upload size** — `limits.fileSize` in the Multer config in `server/index.ts` (currently 1 GiB).

## Running locally

Server (Node 26 required — it runs `.ts` natively):

```bash
cd server
npm install
node index.ts          # or: node --watch index.ts
# → Listening on 3001
```

Client:

```bash
cd client
npm install
npm run dev            # → http://localhost:5173
```

## Docker (server)

`server/compose.yaml` uses the stock `node:26-alpine` image, mounts the project folder into the container, installs production deps on start, and runs `index.ts`:

```yaml
services:
  filedrop:
    image: node:26-alpine
    container_name: filedrop
    restart: unless-stopped
    working_dir: /app
    command: sh -c "npm install --omit=dev && node index.ts"
    ports:
      - "3001:3001"
    volumes:
      - ./:/app
      - ./uploads:/app/uploads
    environment:
      TZ: America/Chicago
```

The `./uploads:/app/uploads` mount keeps uploaded files across container rebuilds.

## Example deployment behind Caddy

Static client at one name, API at another:

```
filedrop.example.com {
	root * /srv/filedrop        # built client: client/dist copied here
	try_files {path} /index.html
	file_server
	encode zstd gzip
}

api.example.com {
	reverse_proxy 172.17.0.1:3001
}
```

`app.set("trust proxy", 1)` is set in `index.ts` so `req.protocol` reflects `X-Forwarded-Proto` and the returned URL is `https://…` when the client came through Caddy. Building the client: `npm run build` → copy `client/dist/*` to the web root.

## Known limitations

This is intentionally minimal. By design:

- No authentication or access control — anyone who can reach the server can upload, and anyone with a link can download.
- Links are unguessable (random UUIDs) but not secret in any stronger sense.
- A 1 GiB per-file cap and no rate limiting; the 7-day expiry limits how long files stay, not how much can be uploaded.
- No upload progress, no original filenames, no listing/management UI.
- Clients are expected to run the API themselves (or point `API_URL` at one).
- If an upload fails (API down, wrong URL, file over the limit), the button stops spinning and no error message is shown in the UI.

## AI assistance

I used AI as a tutor and pair programmer, not as an autopilot — the point was to learn, not to paste.

**How it was used:**
- Walking through Astryx component docs and props (how a controlled `FileInput` is wired: `value`/`onChange`, the async `changeAction`; why the upload button uses `clickAction` on an Astryx `Button`).
- Explaining TypeScript errors as they came up — the `File | File[] | null` union from `FileInput`, `onChange` setter contravariance, `verbatimModuleSyntax` needing `"type": "module"`, what `<void>` means in a `Promise` type, and why `Array.isArray(files) ? files[0] ?? null : files` is written that way.
- Explaining server-side concepts: what Multer is and how `diskStorage`/`filename`/`cb` work, `app.set("trust proxy", 1)` for `req.protocol` behind Caddy, why the cleanup uses `mtime` and `setInterval`.
- Drafting small snippets (the Express route, the cleanup function, the compose file, this README) and diagnosing runtime issues (the Caddy volume/workspace conflict, the missing `"type": "module"`, the favicon source).

**How it was actually written:**
- Every file here was hand-typed into the editor line by line, not bulk-copied from generated output.
- Each piece was read, questioned, and understood before being kept — a lot of the conversation was "explain this line" and "why", not "write it for me".
- Things were tested in the real environment as they were built: the API with `curl -F file=@…`, the client in the browser (upload, copy link, favicon), the Docker stack via Arcane, and the deployment behind Caddy on a homelab.
- Where AI suggested something wrong or unverified (e.g. an `xstyle={{ minWidth: 0 }}` that StyleX wouldn't accept, or skipping the `res.ok` check), it was caught, corrected, or deliberately left out after weighing the trade-off.

The architecture, feature choices, and final decisions — what to build, what to skip, where to deploy, what to publish — are mine.
