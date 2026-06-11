# ADR-0001: Thin Wrapper Around Upstream

> **TL;DR:** Keep this repository as a Pinokio wrapper that clones and runs the main Audiobook Studio repository.

## Status

Accepted

## Context

Audiobook Studio application code lives in `https://github.com/senigami/audiobook-studio`. This repository contains only Pinokio launcher scripts, README assets, and metadata.

## Decision

The launcher clones the main app into `app/` and treats that directory as generated runtime state. Launcher changes should not duplicate app internals or make persistent edits inside the cloned app.

## Consequences

- The launcher stays small and easy to audit.
- App updates come from upstream Git history.
- Launcher behavior depends on upstream scripts preserving their documented flags.

