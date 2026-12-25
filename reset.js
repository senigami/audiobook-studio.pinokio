const isWindows = process.platform === "win32"
// Pinokio ends a shell.run step only when the shell prompt comes back, so a
// bare `exit` in the bash command would leave the step (and the menu) stuck
// running. The bash command runs in a subshell instead: `exit 1` ends only the
// subshell, and the "Stopped (exit code N)." line printed after it matches
// stopOnFailure, which stops the script on Pinokio's error screen.
const inSubshellLinux = (command) => `( ${command} ) || echo "Stopped (exit code $?)."`
const stopOnFailure = { event: "/Stopped \\(exit code [0-9]+\\)/", break: true }

// Reset deletes the app checkout (app/) and env/, then Install sets the app up
// from scratch. The library lives in data/ beside app/ and is kept. Before
// deleting anything, the library is moved out of app/ if it is still there
// (an install from before data/ existed); if that move cannot finish, Reset
// stops and deletes nothing. See ADR-0004.

const resetWindows = [
  "powershell -NoProfile -NoLogo -ExecutionPolicy Bypass -Command \"",
  "$global:LASTEXITCODE = 1; & '.\\migrate_library.ps1' -ForReset; if ($LASTEXITCODE -ne 0) { Write-Host 'Reset stopped: nothing was deleted.'; exit 1 };",
  "if (Test-Path 'app') { Remove-Item -Recurse -Force 'app' };",
  "if (Test-Path 'env') { Remove-Item -Recurse -Force 'env' };",
  "if ((Test-Path 'app') -or (Test-Path 'env')) { Write-Host 'Reset incomplete: app\\ or env\\ could not be fully removed (a file may be in use). Your library in data\\ was kept.'; exit 1 };",
  "Write-Host 'Reset complete. Your library in data\\ was kept. Click Install to set up the app again.'",
  "\"",
].join(" ")

const resetLinux = [
  "bash ./migrate_library.sh --for-reset || { echo 'Reset stopped: nothing was deleted.'; exit 1; };",
  "rm -rf app env;",
  "if [ -e app ] || [ -e env ]; then echo 'Reset incomplete: app/ or env/ could not be fully removed. Your library in data/ was kept.'; exit 1; fi;",
  "echo 'Reset complete. Your library in data/ was kept. Click Install to set up the app again.'",
].join(" ")

module.exports = {
  run: [
    {
      method: "shell.run",
      params: {
        path: ".",
        message: [isWindows ? resetWindows : inSubshellLinux(resetLinux)],
        on: [stopOnFailure],
      },
    },
  ],
}
