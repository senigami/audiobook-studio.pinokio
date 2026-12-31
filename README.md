# Audiobook Studio for Pinokio

**Turn your manuscript into an audiobook with a full cast, on your own computer.**

Audiobook Studio 2.0 is a huge update, 9 months in the making. Write, cast, listen and fix a chapter in one place, and only the lines you change are rendered again. Pinokio sets it all up, with a demo book and voices so you can try it right away.

**[Install with Pinokio](https://beta.pinokio.co/apps/github-com-senigami-audiobook-studio-pinokio)** · **[Hear samples and try the demo](https://senigami.github.io/audiobook-studio/)** · **[Handbook](https://github.com/senigami/audiobook-studio/wiki)** · **[Main project](https://github.com/senigami/audiobook-studio)**

![A chapter open in Audiobook Studio](assets/chapter-editor.jpg)

## Highlights of 2.0

- **Clone voices on your own computer.** The XTTS engine comes with Studio and needs no account or key.
- **A voice for every character.** Drag across a few words to give a quote its own voice while the narrator keeps the rest.
- **Fix one line, not the whole chapter.** Change it, press Play, and Studio renders just that line.
- **Direct the performance.** Mark a line whispered, shouted or afraid, and ElevenLabs voices act it.
- **Voices with moods.** One voice can be Calm, Angry or Young, each with its own samples.
- **Add engines like plugins.** Get ElevenLabs or Voxtral from the Engines page (with your own API key), or install a community plugin from its GitHub link. One chapter can mix engines.
- **Share voices on Hugging Face (early version).** Publish a voice you made, and import voices other Studio users publish. It is brand new, so there is not much to browse yet.
- **A queue you can trust.** Real progress, drag to reorder, pause, and pick up after a restart.
- **Finished audiobooks.** Build an `.m4b` from the chapters you pick.

The XTTS model's license covers non-commercial use only. Cloud engines send the text they read to their provider. [Everything new in 2.0](https://github.com/senigami/audiobook-studio/releases/tag/v2.0.0)

## What this launcher does

This repository is the Pinokio launcher only. The application source, docs and release history live in the main Audiobook Studio repository.

The launcher:

- clones the main Audiobook Studio repository into `app/`
- runs the app's own setup script (`run.sh` on macOS and Linux, `run.ps1` on Windows)
- installs the demo library (a sample book and its voices) on a fresh install
- starts the local web app and opens it from the Pinokio menu
- updates itself and the app later and reruns setup

Pinokio is the easiest path for most people. If you want direct control over the scripts and environments, use the main repository instead.

## Requirements

- **macOS and Linux:** `bash` must be installed. The app's `run.sh` is a bash script and does not run under a plain `sh`. macOS and most Linux desktops include bash already.
- **Windows:** the launcher uses PowerShell and the app's `run.ps1`. Nothing extra is needed.
- Pinokio's AI bundle, which the launcher asks Pinokio to install.

## Updating from Studio 1.x

If you installed before 2.0, **Update** refreshes the app but not this launcher, and the old **Reset** still deletes your library. Don't use Reset until the launcher is new: open a terminal in the folder Pinokio installed this launcher into (inside `<Pinokio home>/api/`), run `git pull`, then click **Update**. From then on, Update refreshes both. (Installed on December 31, 2026? One `git pull` helps you too, though your Reset is already safe.)

## Menu

- **Install** clones the app and runs setup, then starts it.
- **Start** runs the app and shows an **Audiobook Studio** button once it is ready (at `http://127.0.0.1:8123`). To use another port, for example to run beside another copy of Studio, add `AUDIOBOOK_STUDIO_PORT=<port>` to this launcher's `ENVIRONMENT` file (Pinokio's app settings).
- **Update** downloads the latest launcher and app code and reruns setup. It stops with a clear message, and changes nothing in `app/`, if files there were edited by hand. If you edited the launcher's own files, undo that first or the launcher can't update. It prints the commit it moved from and to, and you can run it again safely if setup fails part way.
- **Re-run install** repeats setup without downloading new code.
- **Reset** deletes the `app/` folder (the app code and its environments) and `env/`, so **Install** can set the app up from scratch. **Your library is kept**: it lives in `data/`, beside `app/`. If an older install still has the library inside `app/`, Reset moves it to `data/` first, and if that move cannot finish it stops and deletes nothing. Reset also keeps the XTTS environment, so reinstalling is faster.
- **Deep reset (environments)** deletes the rebuildable environments and keeps your library and the app code. It removes `app/venv`, `app/.pinokio-python311`, `app/frontend/node_modules`, `env/` and the XTTS environment, printing the size of each as it goes. Start or Re-run install rebuilds them; the XTTS packages download again, which takes a while. Use it when an environment is broken or to reclaim the XTTS disk space.

## Where things are stored

| What | Where | Removed by |
|---|---|---|
| Your library: projects, voices, engine settings (`plugin_data/`), the database files, logs, trash | `data/` inside this launcher's Pinokio folder | Neither. Only deleting the whole launcher from Pinokio, or deleting `data/` by hand, removes it. Back up `data/` to keep a copy. |
| App code and environments | `app/` inside this launcher's Pinokio folder | Reset (all of it); Deep reset (environments only) |
| Engines you added from the Engines page | `app/tts_engines/` (they are code) | Reset. Install them again with **Get**; their settings in `data/plugin_data/` are kept. |
| XTTS environment | `~/xtts-env` (`%USERPROFILE%\xtts-env` on Windows), or `XTTS_ENV_DIR` if set. By default, any other copy of Audiobook Studio on this computer uses the same folder. | Deep reset |
| XTTS model download | Pinokio's shared cache: `<Pinokio home>/cache/XDG_DATA_HOME/tts/` | Neither. Other Pinokio apps may share this cache; delete the `tts_models--multilingual--multi-dataset--xtts_v2` folder by hand to reclaim the space. |
| XTTS voice cache | `~/.cache/audiobook-studio/voices` | Neither. Delete by hand if you no longer need it. |
| pip download cache | Pinokio's shared cache: `<Pinokio home>/cache/PIP_CACHE_DIR/` | Neither. Pinokio manages it. |

Deleting the launcher from Pinokio removes its folder, `data/` included, but not the XTTS environment or the XTTS voice cache, because they are in your home folder. To get that space back, run **Deep reset** first (it removes the XTTS environment) and delete `~/.cache/audiobook-studio/voices` by hand. The XTTS model in Pinokio's shared cache also stays (see the table).

### Moving an existing library to `data/`

Installs from before `data/` existed kept the library inside `app/`. The first time you Start, Update, Re-run install or Reset with this launcher, it moves each library item (`projects`, `voices`, `plugin_data`, `trash`, `uploads`, `reports`, `logs`, `transient`, `state.json`, the `audiobook_studio.db*` and `studio.db*` files, and the folders only Studio 1.x wrote: `chapters`, `audiobooks`, `samples`, `xtts_audio`, `chapters_out`) from `app/` to `data/`, before the app starts. The move:

- only renames, on the same disk, so it is quick and never copies;
- never overwrites: if an item is already in both places (a database counts together with its `-wal` and `-shm` files) it moves nothing and tells you which items to sort out by hand;
- puts everything back in `app/` if any single move fails, and says so;
- does nothing on later runs, because nothing is left to move.

It waits for an app version that reads `AUDIOBOOK_STUDIO_DATA_DIR`: with an older app it leaves the library in `app/` and says so (Reset still moves it, since Reset is about to delete `app/`). If the library is already in `data/` but the app is too old to read it, Start stops and asks you to Update, rather than opening an empty or demo library. It also refuses a `data` folder that is a link pointing inside `app/`, and on Windows a linked `app` or `data` folder, so a move can never turn into a copy or a later Reset.

## Using Studio from your own scripts

Audiobook Studio has an API that lets other programs use its voices (`/api/v1/tts`). It is off until you turn on **Allow outside apps** in Studio's Settings, which also makes the access key. Every request needs that key.

List the engines and their status (replace `YOUR_KEY`, and the port if you changed it):

```bash
curl -H "Authorization: Bearer YOUR_KEY" http://127.0.0.1:8123/api/v1/tts/engines
```

```javascript
const res = await fetch("http://127.0.0.1:8123/api/v1/tts/engines", {
  headers: { Authorization: "Bearer YOUR_KEY" },
})
console.log(await res.json())
```

```python
import requests

res = requests.get(
    "http://127.0.0.1:8123/api/v1/tts/engines",
    headers={"Authorization": "Bearer YOUR_KEY"},
)
print(res.json())
```

The full reference, with the calls that make audio, comes from your own Studio. It needs the key like every other call, so a browser cannot open it directly; fetch it with:

```bash
curl -H "Authorization: Bearer YOUR_KEY" http://127.0.0.1:8123/api/v1/tts/openapi
```

The Settings page links to the developer guide.

## Credits

Audiobook Studio is made by Steven L. Dunn and published by [Bright Oddity Press](https://brightodditypress.com/audiobook-studio/).
