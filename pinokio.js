const isWindows = process.platform === "win32"

module.exports = {
  version: "3.7",
  title: "Audiobook Studio",
  description: "Local-first audiobook production with AI voice cloning. Turn a manuscript into a finished audiobook on your own machine, chapter by chapter. Installs with a demo book and voices so you can start right away. Showcase: senigami.github.io/audiobook-studio",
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
      return [{ icon: "fa-solid fa-terminal", text: "Starting", href: "start.js" }]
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
        confirm: "Reset deletes the whole app/ folder, and your library lives inside it: every project, every voice, engine settings and the database files are deleted along with the app code and its environments. Back up app/projects, app/voices, app/plugin_data and the app/*.db files first if you want to keep them. The XTTS environment in your home folder is kept. Continue?",
      },
      {
        icon: "fa-solid fa-broom",
        text: "Deep reset (environments)",
        href: "deep_reset.js",
        confirm: "Deep reset deletes the rebuildable environments: app/venv, app/.pinokio-python311, app/frontend/node_modules, env/ and the XTTS environment in your home folder (xtts-env, which can be large). Sizes are shown in the terminal as each is removed. Your projects, voices and database are kept. Start or Re-run install rebuilds them, and XTTS downloads again. Continue?",
      },
    ]
  },
}
