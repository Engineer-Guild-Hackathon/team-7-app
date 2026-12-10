$ErrorActionPreference = 'Stop'
$installers = @(Get-ChildItem -LiteralPath 'src-tauri/target/release/bundle/nsis' -Filter '*-setup.exe')
if ($installers.Count -ne 1) {
    throw "Expected exactly one NSIS installer, found $($installers.Count)."
}

$installDir = Join-Path $env:RUNNER_TEMP 'study-time-tracker-install'
$installer = Start-Process -FilePath $installers[0].FullName -ArgumentList @('/S', "/D=$installDir") -PassThru -Wait
if ($installer.ExitCode -ne 0) {
    throw "The installer exited with code $($installer.ExitCode)."
}

$env:STUDY_TIME_TRACKER_IMPORT_DB = Join-Path $env:RUNNER_TEMP 'study-time-tracker-fixture.db'
@'
import os
import sqlite3

with sqlite3.connect(os.environ["STUDY_TIME_TRACKER_IMPORT_DB"]) as db:
    db.executescript("""
        CREATE TABLE usage_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            app_name TEXT NOT NULL,
            duration INTEGER NOT NULL,
            date TEXT NOT NULL
        );
        CREATE TABLE app_categories (
            app_name TEXT PRIMARY KEY,
            type TEXT NOT NULL DEFAULT 'other'
        );
        INSERT INTO usage_log (app_name, duration, date)
            VALUES ('Release Smoke Editor', 1800, date('now'));
        INSERT INTO app_categories (app_name, type)
            VALUES ('Release Smoke Editor', 'study');
    """)
'@ | python -
if ($LASTEXITCODE -ne 0) {
    throw 'Could not create the release smoke test fixture.'
}

$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--remote-debugging-address=127.0.0.1 --remote-debugging-port=9222'
$app = Start-Process -FilePath (Join-Path $installDir 'study-time-tracker.exe') -PassThru
try {
    node ../.github/scripts/check-windows-dashboard.mjs (Join-Path $env:RUNNER_TEMP 'windows-dashboard.png')
    if ($LASTEXITCODE -ne 0) {
        throw 'The installed app did not pass the Windows dashboard check.'
    }
} finally {
    if (-not $app.HasExited) {
        Stop-Process -Id $app.Id
    }
}
