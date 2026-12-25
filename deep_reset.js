const isWindows = process.platform === "win32"
// Pinokio ends a shell.run step only when the shell prompt comes back, so a
// bare `exit` in the bash command would leave the step (and the menu) stuck
// running. The bash command runs in a subshell instead: `exit 1` ends only the
// subshell, and the "Stopped (exit code N)." line printed after it matches
// stopOnFailure, which stops the script on Pinokio's error screen.
const inSubshellLinux = (command) => `( ${command} ) || echo "Stopped (exit code $?)."`
const stopOnFailure = { event: "/Stopped \\(exit code [0-9]+\\)/", break: true }

// Deep reset removes the rebuildable environments only:
//   app/venv, app/.pinokio-python311, app/frontend/node_modules, env/
//   and the XTTS environment (XTTS_ENV_DIR, else TTS_ENV_DIR, else ~/xtts-env,
//   the same lookup as the app's run.sh and run.ps1).
// It never touches the app checkout or the library in data/ (projects/,
// voices/, the database). The XTTS environment is removed only when it holds a
// pyvenv.cfg, so a mistyped XTTS_ENV_DIR cannot delete an ordinary folder.
// Start or Re-run install rebuilds everything through the app's own setup.

const deepResetWindows = [
  "powershell -NoProfile -NoLogo -ExecutionPolicy Bypass -Command \"",
  "function Get-Size($p) { $b = (Get-ChildItem -LiteralPath $p -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum; if (-not $b) { $b = 0 }; '{0:N2} GB' -f ($b / 1GB) };",
  "$failed = @();",
  "Write-Host 'Deep reset: removing the Audiobook Studio environments. Your library is kept.';",
  "foreach ($d in @('app\\venv', 'app\\.pinokio-python311', 'app\\frontend\\node_modules', 'env')) { if (Test-Path -LiteralPath $d) { Write-Host ('Removing ' + $d + ' (' + (Get-Size $d) + ')'); Remove-Item -LiteralPath $d -Recurse -Force; if (Test-Path -LiteralPath $d) { $failed += $d } } else { Write-Host ('Not found, skipping ' + $d) } };",
  "$x = if ($env:XTTS_ENV_DIR) { $env:XTTS_ENV_DIR } elseif ($env:TTS_ENV_DIR) { $env:TTS_ENV_DIR } else { Join-Path $HOME 'xtts-env' };",
  "if (Test-Path -LiteralPath (Join-Path $x 'pyvenv.cfg')) { if ((Resolve-Path -LiteralPath $x).Path -eq (Resolve-Path -LiteralPath $HOME).Path) { Write-Host ('Skipping ' + $x + ': it is your home folder.') } else { Write-Host ('Removing the XTTS environment ' + $x + ' (' + (Get-Size $x) + ')'); Remove-Item -LiteralPath $x -Recurse -Force; if (Test-Path -LiteralPath $x) { $failed += $x } } }",
  "elseif (Test-Path -LiteralPath $x) { Write-Host ('Skipping ' + $x + ': it has no pyvenv.cfg, so it does not look like the XTTS environment. Left alone.') }",
  "else { Write-Host ('Not found, skipping ' + $x) };",
  "if ($failed.Count -gt 0) { Write-Host ('Deep reset incomplete. These could not be fully removed (a file may be in use): ' + ($failed -join ', ')); exit 1 };",
  "Write-Host 'Deep reset complete. Click Start (or Re-run install) to rebuild the environments. The XTTS packages download again, which takes a while.'",
  "\"",
].join(" ")

const deepResetLinux = [
  "failed='';",
  "echo 'Deep reset: removing the Audiobook Studio environments. Your library is kept.';",
  "for d in app/venv app/.pinokio-python311 app/frontend/node_modules env; do if [ -d \"$d\" ]; then echo \"Removing $d ($(du -sh \"$d\" 2>/dev/null | cut -f1))\"; rm -rf \"$d\"; [ ! -e \"$d\" ] || failed=\"$failed $d\"; else echo \"Not found, skipping $d\"; fi; done;",
  "x=\"$XTTS_ENV_DIR\"; [ -n \"$x\" ] || x=\"$TTS_ENV_DIR\"; [ -n \"$x\" ] || x=\"$HOME/xtts-env\";",
  "if [ -f \"$x/pyvenv.cfg\" ]; then",
  "if [ \"$(cd \"$x\" && pwd -P)\" = \"$(cd \"$HOME\" && pwd -P)\" ]; then echo \"Skipping $x: it is your home folder.\";",
  "else echo \"Removing the XTTS environment $x ($(du -sh \"$x\" 2>/dev/null | cut -f1))\"; rm -rf \"$x\"; [ ! -e \"$x\" ] || failed=\"$failed $x\"; fi;",
  "elif [ -e \"$x\" ]; then echo \"Skipping $x: it has no pyvenv.cfg, so it does not look like the XTTS environment. Left alone.\";",
  "else echo \"Not found, skipping $x\"; fi;",
  "if [ -n \"$failed\" ]; then echo \"Deep reset incomplete. These could not be fully removed (a file may be in use):$failed\"; exit 1; fi;",
  "echo 'Deep reset complete. Click Start (or Re-run install) to rebuild the environments. The XTTS packages download again, which takes a while.'",
].join(" ")

module.exports = {
  run: [
    {
      method: "shell.run",
      params: {
        path: ".",
        message: [isWindows ? deepResetWindows : inSubshellLinux(deepResetLinux)],
        on: [stopOnFailure],
      },
    },
  ],
}
