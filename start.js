const isWindows = process.platform === "win32"
const startCommandWindows = `powershell -NoProfile -NoLogo -ExecutionPolicy Bypass -Command "if (-not (Test-Path '.\\app\\run.ps1')) { throw 'Audiobook Studio is not installed correctly: app\\run.ps1 was not found. Run Install or Reset first.' }; & '.\\app\\run.ps1' -NoReload"`
const startCommandLinux = `test -f ./app/run.sh || { echo 'Audiobook Studio is not installed correctly: app/run.sh was not found. Run Install or Reset first.'; exit 1; }; bash ./app/run.sh --no-reload`
const uvicornReadyPattern = "/Uvicorn running on (http:\\/\\/[0-9.:]+)/"
// Fallback if uvicorn's "running on" line ever changes format. Uvicorn prints
// "Application startup complete" before "Uvicorn running on", so this usually
// fires first; it carries no URL, so the URL then comes from the fixed port.
const startupCompletePattern = "/Application startup complete/"
const appPort = "8123"
// The app binds 0.0.0.0 by default; a browser (and Windows) needs 127.0.0.1.
const appUrl = "{{input.event[1] ? input.event[1].replace('0.0.0.0', '127.0.0.1') : 'http://127.0.0.1:" + appPort + "'}}"

module.exports = {
  requires: {
    bundle: "ai",
  },
  daemon: true,
  run: [
    {
      method: "shell.run",
      params: {
        path: ".",
        env: {
          AUDIOBOOK_STUDIO_INSTALL_DEMO: "1",
          AUDIOBOOK_STUDIO_PORT: appPort,
        },
        message: [isWindows ? startCommandWindows : startCommandLinux],
        on: [
          {
            event: uvicornReadyPattern,
            done: true,
          },
          {
            event: startupCompletePattern,
            done: true,
          },
        ],
      },
    },
    {
      method: "local.set",
      params: {
        url: appUrl,
      },
    },
    {
      method: "process.wait",
      params: {
        uri: "{{local.url}}/api/home",
      },
    },
    {
      method: "process.wait",
      params: {
        uri: "{{local.url}}",
      },
    },
  ],
}
