#!/usr/bin/env bash
# Move the Audiobook Studio library out of app/ into data/, once.
#
# Run from the launcher folder, before the app starts. The app finds the
# library through AUDIOBOOK_STUDIO_DATA_DIR, which the launcher points at data/.
#
# Safety rules:
#   - Only renames on the same disk. If an item sits on a different disk from
#     data/, nothing is moved (a cross-disk move would be a silent copy).
#   - Never overwrites: if any item already exists in data/, nothing is moved.
#   - If a move fails part way, every item already moved goes back to app/.
#   - Safe to rerun: with nothing left in app/, it does nothing.
#
# --for-reset moves the library even when the app checkout is too old to read
# AUDIOBOOK_STUDIO_DATA_DIR, because Reset is about to delete app/.

set -u

APP_DIR="app"
DATA_DIR="data"
FOR_RESET=0
[ "${1:-}" = "--for-reset" ] && FOR_RESET=1

# What the app writes for the user. Code and environments are not listed.
NAMES="projects voices plugin_data trash uploads reports logs transient xtts_audio chapters_out state.json state.json.corrupt"

exists() { [ -e "$1" ] || [ -L "$1" ]; }

device_of() {
  # GNU stat first, BSD (macOS) stat second. -L follows a link, for data/.
  stat -L -c %d "$1" 2>/dev/null || stat -L -f %d "$1" 2>/dev/null
}

items=()
if [ -d "$APP_DIR" ]; then
  for n in $NAMES; do
    exists "$APP_DIR/$n" && items+=("$n")
  done
  for f in "$APP_DIR"/audiobook_studio.db* "$APP_DIR"/studio.db*; do
    exists "$f" && items+=("${f#"$APP_DIR"/}")
  done
fi

if [ "${#items[@]}" -eq 0 ]; then
  echo "Library folder: $DATA_DIR/ (nothing to move from $APP_DIR/)."
  exit 0
fi

if [ "$FOR_RESET" -eq 0 ] && ! grep -q "AUDIOBOOK_STUDIO_DATA_DIR" "$APP_DIR/app/core/config.py" 2>/dev/null; then
  echo "This version of Audiobook Studio still keeps the library inside $APP_DIR/, so it was not moved. Run Update to get a version that keeps it in $DATA_DIR/."
  exit 0
fi

echo "Moving your library from $APP_DIR/ to $DATA_DIR/ so Reset can no longer delete it: ${items[*]}"

conflicts=()
for n in "${items[@]}"; do
  exists "$DATA_DIR/$n" && conflicts+=("$n")
done
if [ "${#conflicts[@]}" -gt 0 ]; then
  echo "Library move stopped: these are in both $APP_DIR/ and $DATA_DIR/: ${conflicts[*]}"
  echo "Nothing was moved or overwritten. Keep the copy you want (Audiobook Studio uses the one in $DATA_DIR/), move or delete the other by hand, then try again."
  exit 1
fi

created_data=0
if [ -L "$DATA_DIR" ] && [ ! -d "$DATA_DIR" ]; then
  echo "Library move stopped: $DATA_DIR is a link to a folder that does not exist. Nothing was moved."
  exit 1
fi
if ! exists "$DATA_DIR"; then
  mkdir "$DATA_DIR" || { echo "Library move stopped: could not create $DATA_DIR/. Nothing was moved."; exit 1; }
  created_data=1
elif [ ! -d "$DATA_DIR" ]; then
  echo "Library move stopped: $DATA_DIR exists but is not a folder. Nothing was moved."
  exit 1
fi

cleanup_new_data_dir() {
  [ "$created_data" -eq 1 ] && rmdir "$DATA_DIR" 2>/dev/null
  return 0
}

data_dev="$(device_of "$DATA_DIR")"
if [ -z "$data_dev" ]; then
  echo "Library move stopped: could not tell which disk $DATA_DIR/ is on. Nothing was moved."
  cleanup_new_data_dir
  exit 1
fi
for n in "${items[@]}"; do
  [ -L "$APP_DIR/$n" ] && continue  # a link is renamed as a link
  item_dev="$(stat -c %d "$APP_DIR/$n" 2>/dev/null || stat -f %d "$APP_DIR/$n" 2>/dev/null)"
  if [ "$item_dev" != "$data_dev" ]; then
    echo "Library move stopped: $APP_DIR/$n is on a different disk from $DATA_DIR/, and moving it would mean copying. Nothing was moved."
    echo "Move it to $DATA_DIR/$n by hand, then start again."
    cleanup_new_data_dir
    exit 1
  fi
done

moved=()
failed=""
for n in "${items[@]}"; do
  if exists "$DATA_DIR/$n"; then
    failed="$n (it appeared in $DATA_DIR/ during the move)"
    break
  fi
  if mv -- "$APP_DIR/$n" "$DATA_DIR/$n"; then
    moved+=("$n")
  else
    failed="$n"
    break
  fi
done

if [ -z "$failed" ]; then
  echo "Library moved to $DATA_DIR/. Reset now keeps it."
  exit 0
fi

echo "Library move failed at $failed. Putting back what was already moved."
stuck=()
i=$((${#moved[@]} - 1))
while [ "$i" -ge 0 ]; do
  n="${moved[$i]}"
  if exists "$APP_DIR/$n" || ! mv -- "$DATA_DIR/$n" "$APP_DIR/$n"; then
    stuck+=("$n")
  fi
  i=$((i - 1))
done
if [ "${#stuck[@]}" -gt 0 ]; then
  echo "Could not put these back; they are now in $DATA_DIR/ and nothing was deleted: ${stuck[*]}"
  echo "Everything else is still in $APP_DIR/. Move the listed items back to $APP_DIR/ by hand, or ask for help, before starting."
else
  echo "Everything is back in $APP_DIR/ where it was. Nothing was deleted."
  cleanup_new_data_dir
fi
exit 1
