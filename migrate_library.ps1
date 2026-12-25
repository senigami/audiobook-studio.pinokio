# Move the Audiobook Studio library out of app\ into data\, once.
#
# Run from the launcher folder, before the app starts. The app finds the
# library through AUDIOBOOK_STUDIO_DATA_DIR, which the launcher points at data\.
#
# Safety rules (the same as migrate_library.sh):
#   - Only renames on the same disk. data\ sits beside app\, and a linked app\
#     or data\ is refused, so source and target share a volume.
#     [System.IO.Directory]::Move refuses to move a folder across volumes; on
#     Windows PowerShell 5.1 a file move across volumes would copy, which the
#     link checks rule out.
#   - Never overwrites: if any item already exists in data\, nothing is moved.
#   - If a move fails part way, every item already moved goes back to app\.
#   - Safe to rerun: with nothing left in app\, it does nothing.
#
# -ForReset moves the library even when the app checkout is too old to read
# AUDIOBOOK_STUDIO_DATA_DIR, because Reset is about to delete app\.
# Written for Windows PowerShell 5.1 and PowerShell 7.

param([switch]$ForReset)

$ErrorActionPreference = 'Stop'

function Test-Entry([string]$Path) {
    # True for files, folders and links (even a link whose target is gone).
    return $null -ne (Get-Item -LiteralPath $Path -Force -ErrorAction SilentlyContinue)
}

# What the app writes for the user, including folders only Studio 1.x wrote
# (chapters, audiobooks, samples, xtts_audio, chapters_out, uploads). Code and
# environments are not listed. Keep this list the same as migrate_library.sh.
$Names = @('projects', 'voices', 'plugin_data', 'trash', 'uploads', 'reports', 'logs', 'transient', 'chapters', 'audiobooks', 'samples', 'xtts_audio', 'chapters_out', 'state.json', 'state.json.corrupt')
# Database files move as families: a -wal or -shm file must never end up next
# to a different database.
$DbFamilies = @('audiobook_studio.db', 'studio.db')

function Get-DbFamily([string]$Dir, [string]$Family) {
    return @(Get-ChildItem -LiteralPath $Dir -Force -ErrorAction SilentlyContinue | Where-Object { $_.Name.StartsWith($Family, [System.StringComparison]::OrdinalIgnoreCase) })
}

function Get-LibraryItems([string]$Dir) {
    $found = @()
    if (-not (Test-Path -LiteralPath $Dir -PathType Container)) { return ,$found }
    foreach ($n in $Names) {
        if (Test-Entry (Join-Path $Dir $n)) { $found += $n }
    }
    foreach ($family in $DbFamilies) {
        foreach ($f in (Get-DbFamily $Dir $family)) {
            if ($found -notcontains $f.Name) { $found += $f.Name }
        }
    }
    return ,$found
}

function Test-ReparsePoint([string]$Path) {
    $item = Get-Item -LiteralPath $Path -Force -ErrorAction SilentlyContinue
    return ($null -ne $item) -and [bool]($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint)
}

function Invoke-Migration {
    $root = (Get-Location).Path
    $appDir = Join-Path $root 'app'
    $dataDir = Join-Path $root 'data'

    $items = Get-LibraryItems $appDir

    if ((-not $ForReset) -and (Test-Path -LiteralPath $appDir -PathType Container)) {
        $config = Join-Path $appDir 'app\core\config.py'
        $supported = (Test-Path -LiteralPath $config) -and (Select-String -LiteralPath $config -SimpleMatch 'AUDIOBOOK_STUDIO_DATA_DIR' -Quiet)
        if (-not $supported) {
            if ((Get-LibraryItems $dataDir).Count -gt 0) {
                Write-Host 'Stopped: your library is in data\, but this version of Audiobook Studio still reads its library from app\ and would start with an empty or demo library. Nothing was changed. Run Update to get a version that reads data\.'
                return 1
            }
            if ($items.Count -gt 0) {
                Write-Host 'This version of Audiobook Studio still keeps the library inside app\, so it was not moved. Run Update to get a version that keeps it in data\.'
            }
            return 0
        }
    }

    if ($items.Count -eq 0) {
        Write-Host 'Library folder: data\ (nothing to move from app\).'
        return 0
    }

    Write-Host ('Moving your library from app\ to data\ so Reset can no longer delete it: ' + ($items -join ' '))

    if (Test-ReparsePoint $appDir) {
        # A file move through a linked app\ could cross volumes, and on Windows
        # PowerShell 5.1 that copies instead of failing.
        Write-Host 'Library move stopped: app\ is a link to another folder, which may be on another disk. Nothing was moved. Move the library to data\ by hand.'
        return 1
    }

    $conflicts = @($items | Where-Object { Test-Entry (Join-Path $dataDir $_) })
    foreach ($family in $DbFamilies) {
        if (((Get-DbFamily $appDir $family).Count -gt 0) -and ((Get-DbFamily $dataDir $family).Count -gt 0) -and ($conflicts -notcontains $family)) {
            $conflicts += ($family + '*')
        }
    }
    if ($conflicts.Count -gt 0) {
        Write-Host ('Library move stopped: these are in both app\ and data\: ' + ($conflicts -join ' '))
        Write-Host 'Nothing was moved or overwritten. Keep the copy you want (Audiobook Studio uses the one in data\), move or delete the other by hand, then try again.'
        return 1
    }

    $createdData = $false
    $dataItem = Get-Item -LiteralPath $dataDir -Force -ErrorAction SilentlyContinue
    if ($null -eq $dataItem) {
        try { New-Item -ItemType Directory -Path $dataDir | Out-Null; $createdData = $true }
        catch { Write-Host 'Library move stopped: could not create data\. Nothing was moved.'; return 1 }
    } elseif (-not $dataItem.PSIsContainer) {
        Write-Host 'Library move stopped: data exists but is not a folder. Nothing was moved.'
        return 1
    } elseif ($dataItem.Attributes -band [System.IO.FileAttributes]::ReparsePoint) {
        Write-Host 'Library move stopped: data\ is a link to another folder, which may be on another disk. Nothing was moved. Move the library there by hand.'
        return 1
    }

    $moved = New-Object System.Collections.ArrayList
    $failed = $null
    foreach ($n in $items) {
        $src = Join-Path $appDir $n
        $dst = Join-Path $dataDir $n
        try {
            # Throws if dst exists or is on another volume; never copies.
            [System.IO.Directory]::Move($src, $dst)
            [void]$moved.Add($n)
        } catch {
            $failed = $n + ' (' + $_.Exception.Message + ')'
            break
        }
    }

    if ($null -eq $failed) {
        Write-Host 'Library moved to data\. Reset now keeps it.'
        return 0
    }

    Write-Host ('Library move failed at ' + $failed + '. Putting back what was already moved.')
    $stuck = @()
    for ($i = $moved.Count - 1; $i -ge 0; $i--) {
        $n = $moved[$i]
        try { [System.IO.Directory]::Move((Join-Path $dataDir $n), (Join-Path $appDir $n)) }
        catch { $stuck += $n }
    }
    if ($stuck.Count -gt 0) {
        Write-Host ('Could not put these back; they are now in data\ and nothing was deleted: ' + ($stuck -join ' '))
        Write-Host 'Everything else is still in app\. Move the listed items back to app\ by hand, or ask for help, before starting.'
    } else {
        Write-Host 'Everything is back in app\ where it was. Nothing was deleted.'
        if ($createdData -and @(Get-ChildItem -LiteralPath $dataDir -Force).Count -eq 0) {
            Remove-Item -LiteralPath $dataDir -Force
        }
    }
    return 1
}

try {
    $code = Invoke-Migration
} catch {
    Write-Host ('Library move stopped by an unexpected error: ' + $_.Exception.Message + '. Check app\ and data\ before starting.')
    $code = 1
}
exit $code
