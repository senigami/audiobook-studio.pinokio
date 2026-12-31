# Release review: Pinokio path for Audiobook Studio 2.0

Date: 2026-12-25. Scope: this launcher at `0b690b0` plus the review commits listed in section 5, and the app's install path at `senigami/audiobook-studio` `studio-2.0` `0600c028` (read only).

Checked against Pinokio 7.1.15: the Gepeto skill, `PINOKIO.md`, the 86 example launchers, and the kernel source inside the installed app (`pinokiod` 7.1.15: `kernel/shells.js`, `kernel/shell.js`, `kernel/api/index.js`, `kernel/loader.js`).

Severity: **blocker** = settle before the release, **should** = fix soon, **nice** = small gain. Every item says whether it was applied here or is a proposal. App-repo items are proposals only.

## 1. Summary

| Severity | Count | Applied here | Proposal | No change needed |
|---|---|---|---|---|
| blocker | 1 | 0 | 1 | 0 |
| should | 8 | 1 | 7 | 0 |
| nice | 14 | 4 | 8 | 2 |

What holds up well: the library move (both scripts behaved the same in 9 cases each, see section 4), the subshell rule, Update's refusal paths, the Deep reset guards, no secrets, relative paths everywhere, and every Windows command fits inside `cmd.exe`'s 8191 character line limit (longest is Update at 2270).

The three things most worth the owner's time: B1 (a Mac without Python 3.11 probably cannot install), S1 (Windows failures are not detected) and S3 (the demo restore can overwrite a database).

## 2. Findings

### Blocker

**B1. A machine without Python 3.11 or newer on PATH probably cannot install.** Proposal, app repo.
- Where: app `run.sh:103-152,328-329`, `run.ps1:212-257,522-528`.
- What: Pinokio's own Python is 3.10.15, so `pick_python` fails and setup falls back to `conda create -p .pinokio-python311 python=3.11`. On this Mac that fails: Pinokio's conda (25.5.1) cannot load its libmamba solver (`Symbol not found: __ZNSt3__16__itoa8__u64toaEyPc`) and stops with `CondaValueError`. Checked with `conda create --dry-run`. The same dry run with `CONDA_SOLVER=classic` solves. Tonight's install passed only because Homebrew's `python3.11` is on PATH.
- UNVERIFIED: whether every Pinokio 7.1.15 Mac has the broken solver, or only this one. Windows and Linux not checked.
- Fix: in the bootstrap, try Pinokio's bundled `uv` first (`uv venv --python 3.11`; uv 0.13.9 ships in `bin/miniconda/bin`), and retry conda with `CONDA_SOLVER=classic` when the first `conda create` fails. Launcher stopgap if the app cannot change in time: add `CONDA_SOLVER: "classic"` to the `env` block of `install.js`, `start.js` and `update.js`. Not applied, because it also slows machines where libmamba works and was not run in Pinokio.
- Release check: one Install on a machine with no system Python 3.11.

### Should

**S1. On Windows a failed step is not detected.** Proposal.
- Where: `install.js:31,36`, `start.js:38,44`.
- What: only the bash command is wrapped to print `Stopped (exit code N).`. The Windows command is not, and PowerShell's `exit 1` prints nothing. So after a failed Install on Windows the `when` test is true and Start runs anyway. A failed Start reaches the prompt with no event, and `local.set` then reads `input.event[1]` of nothing. A failure that prints `Error:` (the app's `Fail`) is still caught by Pinokio's built-in handler; a refused library move, a failed clone or a `throw` is not.
- Fix (UNVERIFIED, needs a Windows run): append `` || echo Stopped (exit ^code 1).`` after the closing quote of each Windows command. The caret keeps the typed command from matching the pattern; `cmd.exe` prints the line without it.

**S2. Update never updates the launcher itself.** Applied 2026-12-31 (issue 3).
- Where: `update.js:53-64`. Gepeto: "a script to update the launcher AND the app". 82 of 83 example `update.js` files start with a `git pull` step in the launcher folder.
- What: launcher fixes only reach people who reinstall. The launcher on `main` today has the same gap, so current 1.x users who click Update will get the 2.0 app with the old launcher: no `data/` folder, and the old Reset still deletes their library.
- Fix: add a first step `{ method: "shell.run", params: { message: "git pull" } }`. Not applied: the running script stays the old one in memory while `migrate_library.sh` on disk is new, and that mix was not run in Pinokio. Also tell 1.x users in the release notes to update the launcher (or reinstall) before they rely on Reset.

**S3. The demo restore can overwrite an existing database.** Proposal, app repo.
- Where: app `app/domain/demo_bundle.py:22-28,61-74`, `run.sh:292-324`; the launcher sends `AUDIOBOOK_STUDIO_INSTALL_DEMO=1` on every Install, Start and Update (`install.js:29`, `start.js:35`, `update.js:59`).
- What: "restore needed" means `projects/` and `voices/` are both empty. The database is not looked at, and the restore writes `audiobook_studio.db` over whatever is there and deletes its `-wal`, `-shm` and `-journal` files. It triggers when a user has deleted every project and voice, when `PROJECTS_DIR` and `VOICES_DIR` point somewhere else, or for a 1.x library with no voices.
- Fix (app): report "library present" when `audiobook_studio.db` or `state.json` exists and is not empty, and refuse to write over a database. Launcher option, owner's call: send `1` only from Install and `0` from Start and Update (it must be `0`, not unset: unset makes `run.sh` ask a question in a terminal that takes no input).

**S4. `npm install` may edit `package-lock.json`, and Update then refuses to run.** Proposal, app repo.
- Where: app `run.sh:258`, `run.ps1:424`; `update.js:19-20,36-37`.
- What: Update stops when a tracked file in `app/` has changed. `npm install` is allowed to rewrite the lock file; `npm ci` never does and is faster.
- UNVERIFIED: it did not happen on macOS tonight. Not checked with Pinokio's npm on Windows or Linux.
- Fix: `npm ci` when `package-lock.json` exists.

**S5. Install fails outright where XTTS cannot be installed.** Proposal, app repo.
- Where: app `run.sh:335-338`, `run.ps1:534-537`, `tts_engines/tts_xtts/requirements.txt` (`torch>=2.10.0`).
- What: with `--setup-only`, an XTTS environment failure is fatal, so Install stops. Start treats the same failure as a warning, then retries the pip install on every launch. Nothing declares which platforms are supported (Gepeto rule 4).
- UNVERIFIED: no Intel Mac here. From memory, PyTorch stopped publishing Intel Mac wheels long before 2.10.
- Fix: make the XTTS failure a warning in setup as well and let the Engines page show "needs setup", or state the supported platforms in the README.

**S6. Any `error:` text stops Install or Start, even when the command worked.** Proposal.
- Where: Pinokio `kernel/shells.js:356-366`, `kernel/api/index.js:1118-1150`; affects `install.js:24-34`, `start.js:30-47`.
- What: Pinokio adds `/error:/i` and `/errno /i` as break handlers to every `shell.run`. One such line anywhere in the setup or boot output (pip prints `ERROR: pip's dependency resolver ...` in some environments) ends the script on the error screen. For Start that means the server is up but the menu never gets its button.
- Fix for `start.js` only: add `{ event: "/error:/i", break: false }`. Success is already the uvicorn line and failure the Stopped line, and `errno` (port in use) still breaks. UNVERIFIED in Pinokio.

**S7. README had no API section.** Applied (`484d8d9`).
- Gepeto requires "API documentation ... (Javascript, Python, and Curl)". Added a short section for `/api/v1/tts` with the three examples and a pointer to the reference the app serves.

**S8. The app listens on every network interface.** Proposal, owner's call.
- Where: app `run.sh:9`, `run.ps1:9`; `start.js:21-22`. Gepeto: "Always try to find a way to launch servers at 127.0.0.1".
- What: this is deliberate in the app, which refuses writes from other machines unless LAN access is on (`app/api/web.py:506-545`) and checks the Host header (`web.py:564-588`). Reads are still open to the LAN.
- Fix if wanted: `AUDIOBOOK_STUDIO_HOST: "{{env.AUDIOBOOK_STUDIO_HOST || '127.0.0.1'}}"` in `start.js`, the same shape as the port line. It changes a release default, so it is not applied.

### Nice

**N1. The same helper lines were copied into five scripts.** Applied (`b4f24c1`). Now in `shell_common.js`. The exported script objects are byte-for-byte the same as before on `win32`, `darwin` and `linux`. Pinokio loads scripts with plain `require` and clears child modules on reload (`kernel/loader.js`, `clear-module` 4.1.2); the `comfy` example requires local files the same way.

**N2. "Starting" was not the selected menu item, and `pinokio.js` had an unused constant.** Applied (`fa4650d`). Mirrors `system/examples/mochi/pinokio.js`.

**N3. `.gitignore` missed files Pinokio writes into the launcher folder.** Applied (`3afc3ff`): `/ENVIRONMENT`, `/logs` (Gepeto rule 12).

**N4. Docs drift.** Applied (`484d8d9`): README says the XTTS environment is shared with other copies of Studio and outlives the launcher; ADR-0003 notes the library has moved; AGENTS.md records the helper file, Pinokio's built-in handlers and the Windows gap.

**N5. Shallow clone.** Proposal. `install.js:16-17`. The full clone is a 162 MiB pack; the 2.0 tree is 54 MiB. `git clone --depth 1` still fast-forwards with `fetch` and `merge --ff-only`.

**N6. A failed clone reports the wrong cause.** Applied 2026-12-31 (issue 3). `install.js:17`. With no network the user reads "app/run.sh was not found. Try Reset". Add `|| { echo 'Install stopped: could not download Audiobook Studio. Check your connection and run Install again.'; exit 1; }` after `git clone` (and the PowerShell equal).

**N7. Two `process.wait` steps where one is enough.** Proposal. `start.js:54-65`. Both poll the same server after uvicorn has said it is listening. Dropping the second changes nothing a user sees. Left alone because Start was tested as it is.

**N8. `requires: { bundle: "ai" }` on Start and Update.** No change. `start.js:25-27`, `update.js:50-52`. 67 examples set it on install, none on start or update. Harmless.

**N9. Fixed port 8123, not `{{port}}`.** No change, deliberate. `start.js:20`. A changing port would change the browser origin on every launch, and the app keeps editor drafts in the browser. The `ENVIRONMENT` override is documented. A port clash ends on the error screen through uvicorn's `[Errno 48]` line.

**N10. Deleting with shell commands, not `fs.rm`.** Proposal. `reset.js:12-13,21`, `deep_reset.js:17,30`. All 81 example `reset.js` files use `fs.rm`. Reset must run the library move first, so a shell step stays, but the delete could follow as `fs.rm` steps. Worth it only if Windows shows `Remove-Item` failing on long `node_modules` paths. UNVERIFIED.

**N11. The XTTS environment lives outside the launcher.** Proposal, owner's call. `deep_reset.js:18,31`; app `run.sh:6`. Deep reset deletes `~/xtts-env` even when another copy of Studio (a developer checkout, for one) uses it, and removing the launcher leaves it behind. Setting `XTTS_ENV_DIR` to a folder inside the launcher would fix both and cost current users one more download. Related small guard: refuse an `XTTS_ENV_DIR` that contains the launcher folder.

**N12. Ship an `_ENVIRONMENT` template.** Proposal. Pinokio copies `_ENVIRONMENT` into a new `ENVIRONMENT` (`kernel/environment.js:646-670`). A commented `AUDIOBOOK_STUDIO_PORT=` line there would put the port setting where users look.

**N13. Setup is slower than it needs to be.** Proposal, app repo.
- `requirements.txt:7,9,10` installs pytest, ruff and pytest-cov for every user. Move them to a dev file.
- `run.sh:187-192`, `run.ps1:349-355` use `pip`. Gepeto prefers `uv pip install`, which is much faster for the torch download. Use it when `uv` is on PATH.
- `run.ps1:178-185` picks the newest Python (3.13 first) where `run.sh:105` prefers 3.11. XTTS on 3.13 is UNVERIFIED; prefer 3.11 on both.

**N14. Small app-side mismatches.** Proposal, app repo.
- `run.sh:297,323` run the demo check with the bootstrap Python, not the app environment. If `app/__init__.py` ever imports a dependency, the check fails silently and the demo is skipped.
- `app/core/config.py:25` expands `~` in `AUDIOBOOK_STUDIO_DATA_DIR`; `run.sh:14-17` and `run.ps1:17` do not. The launcher always sends an absolute path, so it does not bite here.

## 3. Gepeto comparison

Example lock-in used for this review: `system/examples/mochi` (`start.js`, `reset.js`, `update.js`, `pinokio.js`) and `system/examples/comfy/install.js` (local `require`).

| Gepeto rule | Status | Evidence |
|---|---|---|
| Workflow steps 1 to 5 (snapshot, example lock-in, checklists) | n/a | Process rules for an authoring session. This review did the lock-in and the exit check. |
| URL capture: `on` handler with `done: true` | met | `start.js:39-45` |
| URL capture: `local.set` from `input.event[1]` | met | `start.js:22,48-53` (adds a replace of `0.0.0.0`) |
| URL capture: most generic regex | not met, deliberate | `start.js:15` matches only uvicorn's line. `run.sh:350` prints a URL before the port is bound, so the generic pattern would fire early. Recorded in `AGENTS.md`. |
| Prefer Pinokio APIs over lower level | not met, deliberate | Everything runs through `shell.run`; setup is delegated to the app (ADR-0002). `fs.rm`, `venv` and `{{cwd}}` are unused. |
| App launcher, not a plugin; lives under `api/` | met | Installed by Pinokio from this repo. |
| App code only in `app/`, launcher files in the root | met | `install.js:16-17`, ADR-0001 |
| `pinokio.json` metadata | met another way | `pinokio.js:2-5` carries title, description and icon like every example; `pinokio_meta.json` carries the link (the kernel reads both). |
| Relative `path` in `shell.run` | met | `path: "."` in all five scripts |
| Work with existing files, match conventions | met | No script added or renamed; `shell_common.js` is a helper, not a script. |
| 1-click install, launch, reset, update | met | `pinokio.js:47-63` |
| README: what it does, how to use | met | `README.md` |
| README: API docs in JavaScript, Python and curl | met after `484d8d9` | Was missing (S7). |
| `update.js` updates the launcher and the app | met | First step of `update.js` (issue 3) |
| `reset.js` resets what install created | met | `reset.js`, plus Deep reset (ADR-0003) |
| Server launcher: `daemon: true` | met | `start.js:28` |
| Server launcher: `venv` attribute | not met, deliberate | The app's run scripts build the environments (ADR-0002). |
| Template variables used correctly | met | `env` and `envs` are both set by the kernel (`kernel/api/index.js:888`); `input.event` as documented. |
| Package managers: `uv` before `pip` | not met | App uses `pip` (N13). |
| Package managers: conda for other binaries | partly | Used for the Python fallback, which fails here (B1). ffmpeg, node, npm and git come from the AI bundle. |
| All install commands in the install script | met | `install.js` clones, then the app's setup does the rest. |
| 0. Check logs when debugging | n/a | No debugging session; the app test was not rerun. |
| 1. Few launch flags | met | Only `--setup-only` and `--no-reload`. |
| 1. Bind 127.0.0.1, not 0.0.0.0 | not met | S8. The menu URL is rewritten to 127.0.0.1. |
| 1. No hardcoded port, use `{{port}}` | not met, deliberate | N9 |
| 2. Relative paths; `which()` for commands | met | No absolute paths. `bash`, `git` and `powershell` are taken from PATH. |
| 2. Do not avoid bash on Windows | n/a | Windows uses PowerShell because the app ships `run.ps1`. |
| 3. Only scripts named in `pinokio.js`; nothing redundant | met | Five scripts, all in the menu; two migrate scripts and one helper, all used. |
| 3. Do not modify the cloned app | met, with a risk | ADR-0001. `npm install` may edit the lock file (S4). |
| 3. Use `shell.run` features (`env`, `on`, ...) | partly | `env` and `on` are used; `venv` is not. |
| 4. Cross-platform, limits declared | partly | Commands exist for all three systems. Windows and Linux are untested (S1). No platform limits declared (S5). |
| 5. No assumptions about the API | met | Each API used was checked against `PINOKIO.md` and the 7.1.15 kernel. |
| 6. Scripts reproduce install and launch fully | not met | Depends on a system Python 3.11 where the conda fallback fails (B1). |
| 7. Dynamic menu: `info.exists`, `info.running`, `info.local`, `default` | met after `fa4650d` | `pinokio.js:7-45` (N2) |
| 8. No stop script | met | None. |
| 9. Read the app for its install steps | met | Delegated to `run.sh` and `run.ps1`. |
| 10. No Docker | met | None. |
| 11. Leave `version` alone; set an icon | met | `pinokio.js:2,5`. Examples carry `7.0`, this launcher `3.7`; the rule says not to touch it. |
| 12. `.gitignore` covers cloned and generated files | met after `3afc3ff` | `/app`, `/env`, `/data`, `/ENVIRONMENT`, `/logs` |
| AI libraries through `torch.js` | n/a | The launcher has no `torch.js`. Torch is installed by the app's XTTS requirements into its own environment. |
| Principle: minimize shell usage | not met, deliberate | ADR-0002 |
| Principle: keep app and launcher separate | met | ADR-0001 |
| Principle: test thoroughly | partly | macOS run in Pinokio; Windows and Linux not run. |
| Principle: document changes | met | README, AGENTS.md, ADR-0001 to 0004 |

Gaps that still stand: Update does not update the launcher (S2), binds every interface (S8), `pip` not `uv` (N13), not self-contained without a system Python 3.11 (B1), platform limits not declared (S5), Windows and Linux untested. Deliberate departures: the uvicorn-only URL pattern, the fixed port, and shell-based setup through the app's run scripts.

## 4. What was run

- `node` loaded all five scripts for `win32`, `darwin` and `linux` before and after the helper change and compared the output: identical.
- `bash -n` (macOS bash 3.2.57) and `shellcheck` on the five generated bash commands and `migrate_library.sh`: clean, apart from one style note on `else if` in the Install command.
- PowerShell's parser (pwsh 7.7.1 on macOS) on the five generated Windows commands and `migrate_library.ps1`: no parse errors. No inner double quote, `%`, `!` or `^` in any Windows command.
- `migrate_library.sh` under `/bin/bash` 3.2 and `migrate_library.ps1` under pwsh 7, on throwaway folders: plain move, rerun, name clash, database family clash, old app, old app with `--for-reset`, old app with a library already in `data/`, no `app/`, and a move that fails part way (everything went back). The bash script also: `data` linked inside `app/` (refused) and a path with a space. Both scripts gave the same results.
- `conda create --dry-run` with Pinokio's conda, with and without `CONDA_SOLVER=classic` (B1).

## 5. Commits from this review

| Commit | What |
|---|---|
| `b4f24c1` | Share the repeated shell helpers (`shell_common.js`) |
| `fa4650d` | Menu: select the terminal while starting; drop an unused constant |
| `3afc3ff` | Ignore `ENVIRONMENT` and `logs` |
| `484d8d9` | Docs: API quick start, what uninstalling leaves behind, helper notes |

Later commits on the branch (this file, and the fixes from the independent check) are listed in the pull request.

An independent reviewer checked these commits. It confirmed the script output is unchanged and the menu has exactly one default item in every state, and found four README inaccuracies and one in S3, all corrected. It also noted that the app's own links to `/api/v1/tts/docs` (`frontend/src/pages/Integrations/IntegrationsPage.tsx:14`, `frontend/src/pages/Settings/components/DeveloperSettingsPanel.tsx:88`) open a page that needs the key and so return 401 in a browser. That is an app-repo proposal, not checked further here.

## 6. UNVERIFIED

- Windows end to end, including Windows PowerShell 5.1 (only pwsh 7 on macOS was available) and the S1 fix.
- Linux end to end.
- The four review commits were not run inside Pinokio. The evidence is the identical generated commands, the kernel source and the examples.
- B1 on any machine but this one.
- S4, S5 and S6 were found by reading and were not reproduced.
- That removing the launcher in Pinokio deletes `data/` with it. Inferred from `data/` being inside the launcher folder.
- How long Start spends in setup checks before uvicorn (the pull request reports 5 s for the whole Start).
- Whether Pinokio's own proxy, when sharing an app on the LAN, forwards the caller's address so the app's LAN write gate still applies. uvicorn trusts forwarded headers from 127.0.0.1 by default, so it should. Not tested.
