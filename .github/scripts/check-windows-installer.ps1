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

Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
$stderr = Join-Path $env:RUNNER_TEMP 'study-time-tracker-stderr.log'
$app = Start-Process -FilePath (Join-Path $installDir 'study-time-tracker.exe') -PassThru -RedirectStandardError $stderr
try {
    Write-Host "Started installed application (PID $($app.Id), session $($app.SessionId))."
    $editor = [System.Windows.Automation.PropertyCondition]::new(
        [System.Windows.Automation.AutomationElement]::NameProperty, 'Release Smoke Editor'
    )
    $heading = [System.Windows.Automation.PropertyCondition]::new(
        [System.Windows.Automation.AutomationElement]::NameProperty, 'StudyTime Tracker'
    )
    $scope = [System.Windows.Automation.TreeScope]::Descendants
    $deadline = (Get-Date).AddSeconds(60)
    do {
        $app.Refresh()
        if ($app.HasExited) {
            Get-Content -LiteralPath $stderr
            throw "The installed application exited with code $($app.ExitCode)."
        }
        if ($app.MainWindowHandle -ne [IntPtr]::Zero) {
            $window = [System.Windows.Automation.AutomationElement]::FromHandle($app.MainWindowHandle)
            if ($window.FindFirst($scope, $heading) -and $window.FindFirst($scope, $editor)) {
                Write-Host 'Installed Windows app rendered the dashboard and displayed imported data.'
                exit 0
            }
        }
        Start-Sleep -Milliseconds 500
    } while ((Get-Date) -lt $deadline)

    Get-Content -LiteralPath $stderr
    $database = Join-Path $env:APPDATA 'app.study-time-tracker.desktop/app_usage.db'
    Write-Host "Window handle: $($app.MainWindowHandle); database created: $(Test-Path -LiteralPath $database)"
    throw 'Timed out waiting for the installed application to display the dashboard and imported data.'
} finally {
    if (-not $app.HasExited) {
        Stop-Process -Id $app.Id
    }
}
