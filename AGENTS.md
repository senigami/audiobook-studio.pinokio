# Agent Instructions

Read this file and `README.md` before changing launcher behavior. Use `docs/decisions/` for durable Architecture Decision Records when a launcher choice should be preserved for future maintainers.

This repository is a Pinokio launcher wrapper for Audiobook Studio. Keep launcher scripts in the repository root and keep the cloned upstream application under `app/`.

For launcher work, follow Pinokio conventions:
- Use `pinokio.js` as the UI/menu authority.
- Use relative `path` values in `shell.run`.
- Keep server launchers `daemon: true`.
- Capture the web URL from `shell.run` output and set it with `local.set` for `pinokio.js`.
- Prefer delegating app setup and startup to upstream `app/run.sh` and `app/run.ps1` instead of duplicating dependency logic here.

Local planning/spec files may exist for agent continuity, but only durable repo guidance and decision records should be committed.

Facts that are easy to get wrong:
- The user's library (projects, voices, engine settings, database files) lives in `data/` beside `app/` (ADR-0004). Every launcher command that runs the app sets `AUDIOBOOK_STUDIO_DATA_DIR` to `data/` and runs `migrate_library.sh` / `migrate_library.ps1` first, which moves a library still inside `app/` by same-disk rename only, never overwrites, and undoes every move if one fails. Nothing may delete `app/` without running that move first and stopping if it fails (`reset.js`, and `install.js` when it replaces a broken `app/`). No script deletes `data/`. Keep the item list in the two migrate scripts the same.
- The XTTS environment lives outside the wrapper (`XTTS_ENV_DIR`, else `TTS_ENV_DIR`, else `~/xtts-env`), the same lookup as `run.sh` and `run.ps1`. Keep the scripts in step with that lookup.
- `version` in `pinokio.js` is the Pinokio script schema version (the minimum Pinokio that may run the launcher), not a launcher release number.
- `install.js` clones the app's default branch with no `--branch`, so `update.js` can fast-forward with `git merge --ff-only @{u}`. Do not pin a tag there: a tag checkout has no upstream to update from.
- Pinokio runs launcher commands in `bash` on macOS and Linux and in `cmd.exe` on Windows (which then starts PowerShell). Inside the Windows `-Command "..."` strings, use single quotes only and avoid `%`.
- `start.js` reads the URL only from uvicorn's "Uvicorn running on" line. Do not add an "Application startup complete" fallback: uvicorn prints that line before it binds the port, so the step would finish even when the port is taken and the bind fails.
