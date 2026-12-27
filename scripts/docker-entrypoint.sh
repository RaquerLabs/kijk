#!/bin/sh
set -eu

DATA_DIR="/app/be/pb_data"
DB_PATH="$DATA_DIR/data.db"

# Ensure PocketBase database and schema migrations are up to date
/app/be/kijk migrate up --dir="$DATA_DIR"

# Auto-seed the offline en/nl/zh dictionary once if dictionary_entries is empty
if [ "${KIJK_AUTO_SEED:-1}" = "1" ]; then
  COUNT="$(
    python3 -c 'import sqlite3, sys; c = sqlite3.connect(sys.argv[1]); print(c.execute("SELECT COUNT(*) FROM dictionary_entries").fetchone()[0])' "$DB_PATH" 2>/dev/null || echo 0
  )"
  if [ "$COUNT" = "0" ]; then
    echo "[kijk] dictionary_entries is empty — seeding offline dictionaries (en, nl, zh) in background..."
    (
      if python3 /app/scripts/build_dictionary.py; then
        echo "[kijk] offline dictionary seed complete."
      else
        echo "[kijk] offline dictionary seed failed; will retry on next deploy/restart." >&2
      fi
    ) &
  else
    echo "[kijk] offline dictionary already seeded ($COUNT entries) — skipping."
  fi
fi

exec /app/be/kijk serve --http=0.0.0.0:8090 --dir="$DATA_DIR"
