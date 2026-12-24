# Kijk

Learn Dutch, English, and Chinese from YouTube videos with word-by-word synced transcripts, offline dictionary lookups, and numbered playback stops.

## Quick start

```bash
# 1. Install frontend dependencies
cd fe && pnpm install && cd ..

# 2. Start the backend (PocketBase + live reload) and frontend together
mise run dev

# 3. Populate the offline dictionary (en, nl, zh) into PocketBase once the backend has started
mise run dict
```

- Frontend dev server: `http://localhost:5173`
- Backend / PocketBase Admin: `http://127.0.0.1:8090/_/`

## Common tasks

| Command | Description |
| --- | --- |
| `mise run dev` | Run backend (`air`) and frontend (`vite`) together |
| `mise run be` / `mise run be-run` | Run Go/PocketBase backend (with or without `air`) |
| `mise run fe` / `mise run fe-build` | Run frontend dev server or build static assets into `be/pb_public` |
| `mise run dict` | Download open-licensed dictionaries and populate `dictionary_entries` in `be/pb_data/data.db` |
| `mise run test` | Run Go and Vitest unit tests |
| `mise run check` | Run `go vet`, `go test`, `svelte-check`, and `vitest` |

## Default SU login

- User: `a@b.c`
- Pass: `123456789`
