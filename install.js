const isWindows = process.platform === "win32"
// Pinokio ends a shell.run step only when the shell prompt comes back, so a
// bare `exit` in the bash command would leave the step (and the menu) stuck
// running. The bash command runs in a subshell instead, so `exit 1` ends only
// the subshell and the step ends with the message on screen.
const inSubshellLinux = (command) => `( ${command} ) || echo "Stopped (exit code $?)."`
// A failed install prints "Stopped (exit code N)."; stoppedEvent ends the step
// there and the Start step below is skipped. Start checks the event text, not
// only that an event exists: Pinokio also sets input.event from its built-in
// handlers (for example a non-fatal "error: ... triton" line), and that must
// not skip Start after a good install.
const stoppedEvent = { event: "/Stopped \\(exit code [0-9]+\\)/", kill: true }
// The library lives in data/ beside app/, so Reset (which deletes app/) keeps it.
// The app reads AUDIOBOOK_STUDIO_DATA_DIR; migrate_library moves an existing
// library out of app/ once, before the app starts (see ADR-0004).
const setDataDirLinux = `export AUDIOBOOK_STUDIO_DATA_DIR="$PWD/data"`
const moveLibraryLinux = "bash ./migrate_library.sh || exit 1"
const setDataDirWindows = "$env:AUDIOBOOK_STUDIO_DATA_DIR = Join-Path (Get-Location).Path 'data'"
// LASTEXITCODE is preset to 1 so a script that fails to run at all still stops the step.
const moveLibraryWindows = "$global:LASTEXITCODE = 1; & '.\\migrate_library.ps1'; if ($LASTEXITCODE -ne 0) { exit 1 }"
const installCommandWindows = `powershell -NoProfile -NoLogo -ExecutionPolicy Bypass -Command "${setDataDirWindows}; if (Test-Path 'app/.git') { Write-Host 'Audiobook Studio already cloned' } else { if (Test-Path 'app') { $global:LASTEXITCODE = 1; & '.\\migrate_library.ps1' -ForReset; if ($LASTEXITCODE -ne 0) { Write-Host 'Install stopped: app\\ is not a complete checkout and still holds library files, so it was not deleted.'; exit 1 }; Remove-Item -Recurse -Force 'app' -ErrorAction SilentlyContinue }; git clone https://github.com/senigami/audiobook-studio.git app }; if (-not (Test-Path '.\\app\\run.ps1')) { throw 'Audiobook Studio install is incomplete: app\\run.ps1 was not found. Try Reset, then Install again.' }; ${moveLibraryWindows}; & '.\\app\\run.ps1' -SetupOnly"`
const installCommandLinux = `${setDataDirLinux}; if [ -d app/.git ]; then echo 'Audiobook Studio already cloned'; else if [ -e app ]; then bash ./migrate_library.sh --for-reset || { echo 'Install stopped: app/ is not a complete checkout and still holds library files, so it was not deleted.'; exit 1; }; fi; rm -rf app; git clone https://github.com/senigami/audiobook-studio.git app; fi; test -f ./app/run.sh || { echo 'Audiobook Studio install is incomplete: app/run.sh was not found. Try Reset, then Install again.'; exit 1; }; ${moveLibraryLinux}; bash ./app/run.sh --setup-only`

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
        message: [isWindows ? installCommandWindows : inSubshellLinux(installCommandLinux)],
        on: [stoppedEvent],
      },
    },
    {
      when: "{{!(input.event && input.event[0].startsWith('Stopped (exit code'))}}",
      method: "script.start",
      params: {
        uri: "start.js",
      },
    },
  ],
}
