// Shared pieces of the launcher shell commands. Not a Pinokio script: it has no
// `run` array and is only loaded by install.js, start.js, update.js, reset.js
// and deep_reset.js.

const isWindows = process.platform === "win32"

// Pinokio ends a shell.run step only when the shell prompt comes back, so a
// bare `exit` in the bash command would leave the step (and the menu) stuck
// running. The bash command runs in a subshell instead, so `exit 1` ends only
// the subshell and the step ends with the message on screen.
const inSubshellLinux = (command) => `( ${command} ) || echo "Stopped (exit code $?)."`

// Matches the line inSubshellLinux prints for a failed command. It needs a
// number, so it cannot match the command text itself as the shell echoes it
// (that still reads `$?`).
const stoppedPattern = "/Stopped \\(exit code [0-9]+\\)/"

// The library lives in data/ beside app/, so Reset (which deletes app/) keeps it.
// The app reads AUDIOBOOK_STUDIO_DATA_DIR; migrate_library moves an existing
// library out of app/ once, before the app starts (see ADR-0004).
const setDataDirLinux = `export AUDIOBOOK_STUDIO_DATA_DIR="$PWD/data"`
const moveLibraryLinux = "bash ./migrate_library.sh || exit 1"
const setDataDirWindows = "$env:AUDIOBOOK_STUDIO_DATA_DIR = Join-Path (Get-Location).Path 'data'"
// LASTEXITCODE is preset to 1 so a script that fails to run at all still stops the step.
const moveLibraryWindows = "$global:LASTEXITCODE = 1; & '.\\migrate_library.ps1'; if ($LASTEXITCODE -ne 0) { exit 1 }"

module.exports = {
  isWindows,
  inSubshellLinux,
  stoppedPattern,
  setDataDirLinux,
  moveLibraryLinux,
  setDataDirWindows,
  moveLibraryWindows,
}
