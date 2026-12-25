const isWindows = process.platform === "win32"
// Pinokio ends a shell.run step only when the shell prompt comes back, so a
// bare `exit` in the bash command would leave the step (and the menu) stuck
// running. The bash command runs in a subshell instead: `exit 1` ends only the
// subshell, and the "Stopped (exit code N)." line printed after it matches
// stopOnFailure, which stops the script on Pinokio's error screen.
const inSubshellLinux = (command) => `( ${command} ) || echo "Stopped (exit code $?)."`
const stopOnFailure = { event: "/Stopped \\(exit code [0-9]+\\)/", break: true }
// The library lives in data/ beside app/, so Reset (which deletes app/) keeps it.
// The app reads AUDIOBOOK_STUDIO_DATA_DIR; migrate_library moves an existing
// library out of app/ once, before the app starts (see ADR-0004).
const setDataDirLinux = `export AUDIOBOOK_STUDIO_DATA_DIR="$PWD/data"`
const moveLibraryLinux = "bash ./migrate_library.sh || exit 1"
const setDataDirWindows = "$env:AUDIOBOOK_STUDIO_DATA_DIR = Join-Path (Get-Location).Path 'data'"
// LASTEXITCODE is preset to 1 so a script that fails to run at all still stops the step.
const moveLibraryWindows = "$global:LASTEXITCODE = 1; & '.\\migrate_library.ps1'; if ($LASTEXITCODE -ne 0) { exit 1 }"

// Update the app checkout in app/ and rerun the app's own setup.
// Order: refuse a checkout with local edits, fetch, fast-forward, report the
// previous and new commit, move the library out of app/ if it is still there
// (migrate_library.sh / .ps1), then run setup. Safe to rerun: a second run after a
// failed setup finds the code already current and retries setup only.

const updateCommandWindows = [
  "powershell -NoProfile -NoLogo -ExecutionPolicy Bypass -Command \"",
  "if (-not (Test-Path 'app/.git')) { Write-Host 'Update stopped: Audiobook Studio is not installed (app/.git was not found). Run Install first.'; exit 1 };",
  "$dirty = git -C app status --porcelain --untracked-files=no; if ($LASTEXITCODE -ne 0) { Write-Host 'Update stopped: git could not read the app/ checkout.'; exit 1 };",
  "if ($dirty) { Write-Host 'Update stopped: files in the app/ checkout were changed locally, so updating could overwrite them. Nothing was changed.'; git -C app status --short --untracked-files=no; Write-Host 'Undo or save those changes (for example: git -C app stash), then run Update again.'; exit 1 };",
  "$prev = git -C app rev-parse --short HEAD;",
  "git -C app fetch --prune origin; if ($LASTEXITCODE -ne 0) { Write-Host ('Update stopped: could not download updates. Still on ' + $prev + '. Check your connection and run Update again.'); exit 1 };",
  "git -C app rev-parse --abbrev-ref '@{u}' 2>$null | Out-Null; if ($LASTEXITCODE -ne 0) { Write-Host ('Update stopped: app/ (at ' + $prev + ') is not on a branch that tracks the published version, so there is nothing to update from. Nothing was changed.'); exit 1 };",
  "git -C app merge --ff-only '@{u}'; if ($LASTEXITCODE -ne 0) { Write-Host ('Update stopped: app/ (at ' + $prev + ') cannot move straight to the published version. Nothing was changed.'); exit 1 };",
  "$new = git -C app rev-parse --short HEAD;",
  "if ($prev -eq $new) { Write-Host ('Audiobook Studio code is already up to date at ' + $new + '.') } else { Write-Host ('Updated Audiobook Studio from ' + $prev + ' to ' + $new + '.') };",
  "if (-not (Test-Path '.\\app\\run.ps1')) { Write-Host 'Update stopped: app\\run.ps1 was not found. Run Reset, then Install again.'; exit 1 };",
  `${setDataDirWindows}; ${moveLibraryWindows};`,
  "try { & '.\\app\\run.ps1' -SetupOnly; $code = $LASTEXITCODE } catch { Write-Host $_; $code = 1 };",
  "if ($code -ne 0) { Write-Host 'Setup did not finish. Fix the problem above and run Update again.'; if ($prev -ne $new) { Write-Host ('This update moved the code from ' + $prev + ' to ' + $new + '. To go back: git -C app reset --keep ' + $prev) }; exit 1 }",
  "\"",
].join(" ")

const updateCommandLinux = [
  "test -d app/.git || { echo 'Update stopped: Audiobook Studio is not installed (app/.git was not found). Run Install first.'; exit 1; };",
  "dirty=\"$(git -C app status --porcelain --untracked-files=no)\" || { echo 'Update stopped: git could not read the app/ checkout.'; exit 1; };",
  "if [ -n \"$dirty\" ]; then echo 'Update stopped: files in the app/ checkout were changed locally, so updating could overwrite them. Nothing was changed.'; git -C app status --short --untracked-files=no; echo 'Undo or save those changes (for example: git -C app stash), then run Update again.'; exit 1; fi;",
  "prev=\"$(git -C app rev-parse --short HEAD)\";",
  "git -C app fetch --prune origin || { echo \"Update stopped: could not download updates. Still on $prev. Check your connection and run Update again.\"; exit 1; };",
  "git -C app rev-parse --abbrev-ref '@{u}' >/dev/null 2>&1 || { echo \"Update stopped: app/ (at $prev) is not on a branch that tracks the published version, so there is nothing to update from. Nothing was changed.\"; exit 1; };",
  "git -C app merge --ff-only '@{u}' || { echo \"Update stopped: app/ (at $prev) cannot move straight to the published version. Nothing was changed.\"; exit 1; };",
  "new=\"$(git -C app rev-parse --short HEAD)\";",
  "if [ \"$prev\" = \"$new\" ]; then echo \"Audiobook Studio code is already up to date at $new.\"; else echo \"Updated Audiobook Studio from $prev to $new.\"; fi;",
  "test -f ./app/run.sh || { echo 'Update stopped: app/run.sh was not found. Run Reset, then Install again.'; exit 1; };",
  `${setDataDirLinux}; ${moveLibraryLinux};`,
  "bash ./app/run.sh --setup-only || { echo 'Setup did not finish. Fix the problem above and run Update again.'; [ \"$prev\" = \"$new\" ] || echo \"This update moved the code from $prev to $new. To go back: git -C app reset --keep $prev\"; exit 1; }",
].join(" ")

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
        message: [isWindows ? updateCommandWindows : inSubshellLinux(updateCommandLinux)],
        on: [stopOnFailure],
      },
    },
  ],
}
