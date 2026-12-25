const {
  isWindows,
  inSubshellLinux,
  stoppedPattern,
  setDataDirLinux,
  moveLibraryLinux,
  setDataDirWindows,
  moveLibraryWindows,
} = require("./shell_common")
// If setup or the server fails before uvicorn is ready, stopOnFailure stops the
// script on Pinokio's error screen instead of going on with no URL.
const stopOnFailure = { event: stoppedPattern, break: true }
const startCommandWindows = `powershell -NoProfile -NoLogo -ExecutionPolicy Bypass -Command "if (-not (Test-Path '.\\app\\run.ps1')) { throw 'Audiobook Studio is not installed correctly: app\\run.ps1 was not found. Run Install or Reset first.' }; ${setDataDirWindows}; ${moveLibraryWindows}; & '.\\app\\run.ps1' -NoReload"`
const startCommandLinux = `test -f ./app/run.sh || { echo 'Audiobook Studio is not installed correctly: app/run.sh was not found. Run Install or Reset first.'; exit 1; }; ${setDataDirLinux}; ${moveLibraryLinux}; bash ./app/run.sh --no-reload`
const uvicornReadyPattern = "/Uvicorn running on (http:\\/\\/[0-9.:]+)/"
// No "Application startup complete" fallback: uvicorn prints that line before
// it binds the port, so matching it would hide a port-in-use failure.
// 8123 unless the launcher's ENVIRONMENT file (Pinokio app settings) sets
// AUDIOBOOK_STUDIO_PORT, for example to run beside another Studio on 8123.
const appPort = "{{env.AUDIOBOOK_STUDIO_PORT || '8123'}}"
// The app binds 0.0.0.0 by default; a browser (and Windows) needs 127.0.0.1.
const appUrl = "{{input.event[1].replace('0.0.0.0', '127.0.0.1')}}"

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
        message: [isWindows ? startCommandWindows : inSubshellLinux(startCommandLinux)],
        on: [
          {
            event: uvicornReadyPattern,
            done: true,
          },
          stopOnFailure,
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
