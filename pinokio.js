module.exports = {
  version: "3.7",
  title: "Audiobook Studio",
  description: "Turn your manuscript into an audiobook with a full cast, on your own computer. Version 2.0 is a huge update, 9 months in the making. Clone voices from short samples. Give every character their own voice, even for a few words in a sentence. Change one line and only that line renders again. Add engines like ElevenLabs and Voxtral, or community plugins straight from GitHub. Share the voices you make on Hugging Face (early version). Comes with a demo book and voices to try right away. Showcase: senigami.github.io/audiobook-studio",
  icon: "icon.png",
  menu: async (kernel, info) => {
    const installed = info.exists("app/.git")
    const running = {
      install: info.running("install.js"),
      start: info.running("start.js"),
      update: info.running("update.js"),
      reset: info.running("reset.js"),
      deepReset: info.running("deep_reset.js"),
    }

    if (running.install) {
      return [{ default: true, icon: "fa-solid fa-plug", text: "Installing", href: "install.js" }]
    }

    if (running.start) {
      const local = info.local("start.js")
      if (local && local.url) {
        return [
          { default:true, icon: "fa-solid fa-rocket", text: "Audiobook Studio", href: local.url },
          { icon: "fa-solid fa-terminal", text: "Terminal", href: "start.js" },
        ]
      }
      return [{ default: true, icon: "fa-solid fa-terminal", text: "Starting", href: "start.js" }]
    }

    if (running.update) {
      return [{ default: true, icon: "fa-solid fa-terminal", text: "Updating", href: "update.js" }]
    }

    if (running.reset) {
      return [{ default: true, icon: "fa-solid fa-terminal", text: "Resetting", href: "reset.js" }]
    }

    if (running.deepReset) {
      return [{ default: true, icon: "fa-solid fa-terminal", text: "Deep resetting", href: "deep_reset.js" }]
    }

    if (!installed) {
      return [{ default: true, icon: "fa-solid fa-plug", text: "Install", href: "install.js" }]
    }

    return [
      { default: true, icon: "fa-solid fa-power-off", text: "Start", href: "start.js" },
      { icon: "fa-solid fa-arrows-rotate", text: "Update", href: "update.js" },
      { icon: "fa-solid fa-plug", text: "Re-run install", href: "install.js" },
      {
        icon: "fa-regular fa-circle-xmark",
        text: "Reset",
        href: "reset.js",
        confirm: "Reset deletes the app/ folder (the app code and its environments) and env/, so Install can set the app up from scratch. Your library is kept: projects, voices, engine settings and the database live in data/ beside app/, and Reset moves them there first if they are still inside app/. If that move cannot finish, Reset stops and deletes nothing. Engines you added from the Engines page are part of the app and are removed; install them again with Get (their settings are kept). The XTTS environment in your home folder is also kept. Continue?",
      },
      {
        icon: "fa-solid fa-broom",
        text: "Deep reset (environments)",
        href: "deep_reset.js",
        confirm: "Deep reset deletes the rebuildable environments: app/venv, app/.pinokio-python311, app/frontend/node_modules, env/ and the XTTS environment in your home folder (xtts-env, which can be large). Sizes are shown in the terminal as each is removed. Your library (projects, voices, engine settings and database) is kept. Start or Re-run install rebuilds them, and XTTS downloads again. Continue?",
      },
    ]
  },
}
