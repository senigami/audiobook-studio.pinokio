# ADR-0002: Delegate Setup To Upstream Run Scripts

> **TL;DR:** Use upstream `run.sh` and `run.ps1` for setup and startup instead of recreating dependency orchestration in Pinokio scripts.

## Status

Accepted

## Context

Audiobook Studio setup spans Python environments, XTTS dependencies, frontend build assets, ffmpeg checks, demo content, and Uvicorn startup. The upstream project already has platform scripts for these concerns.

## Decision

The Pinokio launcher calls:

- `bash ./app/run.sh --setup-only` and `bash ./app/run.sh --no-reload` on macOS/Linux.
- `.\app\run.ps1 -SetupOnly` and `.\app\run.ps1 -NoReload` on Windows.

## Consequences

- Pinokio terminal restarts are minimized to phase-level shells.
- Cross-platform details stay close to the app project.
- Launcher validation must include checking that upstream flags still exist.

