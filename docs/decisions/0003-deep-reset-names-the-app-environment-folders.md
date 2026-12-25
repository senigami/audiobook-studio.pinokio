# ADR-0003: Deep Reset Names The App's Environment Folders

> **TL;DR:** `deep_reset.js` lists the app's rebuildable environment folders and the XTTS environment lookup itself. This is a deliberate, small exception to ADR-0001 and ADR-0002.

## Status

Accepted

## Context

Users need a way to clear broken or oversized environments, including the XTTS environment outside the launcher folder, without losing the library that lives inside `app/`. The app's `run.sh` and `run.ps1` have no flag that removes their environments.

Note: this was written when the library was inside `app/`. Since ADR-0004 it lives in `data/`, which Deep reset does not touch either.

## Decision

`deep_reset.js` removes `app/venv`, `app/.pinokio-python311`, `app/frontend/node_modules`, `env/`, and the XTTS environment found by the same lookup as the run scripts (`XTTS_ENV_DIR`, else `TTS_ENV_DIR`, else `~/xtts-env`). It deletes the XTTS environment only when it holds a `pyvenv.cfg` and is not the home folder.

## Consequences

- If the app renames an environment folder or changes the XTTS lookup, this script must change with it.
- Rebuilding stays in the app's own setup (`--setup-only` / `-SetupOnly`), so ADR-0002 still holds for setup.

## Alternatives considered

- An upstream `run.sh --clean-envs` / `run.ps1 -CleanEnvs` that the launcher calls. Cleaner, and the preferred replacement if the app adds one.
- Deleting `app/` as part of Deep reset. Rejected: it deletes the user's library.
