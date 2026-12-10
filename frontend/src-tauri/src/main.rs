#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod db;
mod gemini;
mod tracking;

use std::path::PathBuf;
use tauri::Manager;

fn main() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_notification::init())
        .manage(reqwest::Client::new())
        .setup(|app| {
            let directory = app.path().app_data_dir()?;
            let legacy = std::env::var_os("STUDY_TIME_TRACKER_IMPORT_DB").map(PathBuf::from);
            app.manage(db::Database::open(
                &directory.join("app_usage.db"),
                legacy.as_deref(),
            )?);
            tracking::start(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            db::app_usage,
            db::report_rows,
            db::update_category,
            gemini::generate_content,
            tracking::tracking_available
        ])
        .run(tauri::generate_context!());

    if let Err(error) = app {
        eprintln!("Study Time Tracker を起動できませんでした: {error}");
        std::process::exit(1);
    }
}
