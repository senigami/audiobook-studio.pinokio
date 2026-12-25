const isWindows = process.platform === "win32"
// The library lives in data/ beside app/, so Reset (which deletes app/) keeps it.
// The app reads AUDIOBOOK_STUDIO_DATA_DIR; migrate_library moves an existing
// library out of app/ once, before the app starts (see ADR-0004).
const setDataDirLinux = `export AUDIOBOOK_STUDIO_DATA_DIR="$PWD/data"`
const moveLibraryLinux = "bash ./migrate_library.sh || exit 1"
const setDataDirWindows = "$env:AUDIOBOOK_STUDIO_DATA_DIR = Join-Path (Get-Location).Path 'data'"
// LASTEXITCODE is preset to 1 so a script that fails to run at all still stops the step.
const moveLibraryWindows = "$global:LASTEXITCODE = 1; & '.\\migrate_library.ps1'; if ($LASTEXITCODE -ne 0) { exit 1 }"
const installCommandWindows = `powershell -NoProfile -NoLogo -ExecutionPolicy Bypass -Command "${setDataDirWindows}; if (Test-Path 'app/.git') { Write-Host 'Audiobook Studio already cloned' } else { if (Test-Path 'app') { $global:LASTEXITCODE = 1; & '.\\migrate_library.ps1' -ForReset; if ($LASTEXITCODE -ne 0) { Write-Host 'Install stopped: app\\ is not a complete checkout and still holds library files, so it was not deleted.'; exit 1 }; Remove-Item -Recurse -Force 'app' -ErrorAction SilentlyContinue }; git clone --branch studio-2.0 https://github.com/senigami/audiobook-studio.git app }; if (-not (Test-Path '.\\app\\run.ps1')) { throw 'Audiobook Studio install is incomplete: app\\run.ps1 was not found. Try Reset, then Install again.' }; ${moveLibraryWindows}; & '.\\app\\run.ps1' -SetupOnly"`
const installCommandLinux = `${setDataDirLinux}; if [ -d app/.git ]; then echo 'Audiobook Studio already cloned'; else if [ -e app ]; then bash ./migrate_library.sh --for-reset || { echo 'Install stopped: app/ is not a complete checkout and still holds library files, so it was not deleted.'; exit 1; }; fi; rm -rf app; git clone --branch studio-2.0 https://github.com/senigami/audiobook-studio.git app; fi; test -f ./app/run.sh || { echo 'Audiobook Studio install is incomplete: app/run.sh was not found. Try Reset, then Install again.'; exit 1; }; ${moveLibraryLinux}; bash ./app/run.sh --setup-only`

module.exports = {
  requires: {
    bundle: "ai",
  },
  run: [
    {
      method: "shell.run",
      params: {
        path: ".",
        env: {
          AUDIOBOOK_STUDIO_INSTALL_DEMO: "1",
        },
        message: [isWindows ? installCommandWindows : installCommandLinux],
      },
    },
    {
      method: "script.start",
      params: {
        uri: "start.js",
      },
    },
  ],
}
