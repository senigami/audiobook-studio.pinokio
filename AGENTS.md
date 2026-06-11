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
