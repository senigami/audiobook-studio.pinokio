# ADR-0004: The Library Lives In `data/` Beside `app/`

> **TL;DR:** The launcher points the app at a `data/` folder next to `app/` through `AUDIOBOOK_STUDIO_DATA_DIR`, and moves an existing library there once, so Reset (which deletes `app/`) keeps the user's work.

## Status

Accepted (2026-12-25, owner decision on the library move)

## Context

The app stored projects, voices, engine settings and its databases inside its own checkout, so `reset.js` deleting `app/` deleted the user's whole library. The app now reads one variable, `AUDIOBOOK_STUDIO_DATA_DIR`, that becomes the parent of every user-data folder, `state.json` and both databases. Unset, the app keeps its old layout.

## Decision

- `install.js`, `start.js` and `update.js` set `AUDIOBOOK_STUDIO_DATA_DIR` to `<launcher folder>/data` in the shell that runs `app/run.sh` or `app/run.ps1`.
- Before the app runs, `migrate_library.sh` (bash) or `migrate_library.ps1` (PowerShell) moves each library item still in `app/` into `data/`:
  - same-disk rename only (bash compares device numbers; PowerShell uses `[System.IO.Directory]::Move`, which refuses to cross volumes), never a copy;
  - nothing moves if any item already exists in `data/`;
  - a failed move puts every moved item back and exits non-zero, which stops the launcher step;
  - database files count as families (`X.db`, `-wal`, `-shm`, backups): a clash on any member stops the move;
  - it refuses a `data/` that resolves inside `app/`, and on Windows a linked `app\` or `data\` (a file move across volumes would copy on Windows PowerShell 5.1);
  - it skips the move when the app checkout does not read the variable yet, except for Reset (`--for-reset` / `-ForReset`), which is about to delete `app/`; and if the library is already in `data/` while the app is that old, it stops instead of letting the app open an empty or demo library.
- `reset.js` runs the move first and deletes nothing if it fails. `install.js` does the same before replacing an `app/` folder that is not a git checkout.
- No script deletes `data/`.

## Consequences

- Reset and Deep reset keep the library. Removing the launcher from Pinokio still deletes the whole launcher folder, `data/` included.
- The launcher repeats the app's list of user-data items in the two migrate scripts, including folders only Studio 1.x wrote (`chapters`, `audiobooks`, `samples`, `xtts_audio`, `chapters_out`). If the app adds a new top-level user-data item, add it there too.
- Engines installed from the Engines page live in `app/tts_engines/` (code) and are removed by Reset; their settings in `data/plugin_data/` are kept.
- This launcher change must not ship before the app version that reads `AUDIOBOOK_STUDIO_DATA_DIR` is on the app's default branch. The migrate scripts' version check keeps an older app working (its library simply stays in `app/`), but a Reset followed by Install of an older app would show an empty library until the app is updated, because the library is then in `data/`.

## Alternatives considered

- Pinokio's `{{cwd}}` template in the `env` block. The shell sets the variable from its own working folder instead, which needs no template support and is the same folder.
- Copying the library, then deleting the original. Rejected: slow for large libraries and leaves two copies (or none) when it fails part way.
- A menu entry that deletes the library too. Not added: deleting `data/` by hand, or removing the launcher, already does that, and an extra destructive button is a risk with no clear need.
