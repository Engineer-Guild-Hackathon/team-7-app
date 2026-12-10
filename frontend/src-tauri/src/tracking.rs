use crate::db::Database;
use std::{
    thread,
    time::{Duration, Instant},
};
use tauri::Manager;

#[tauri::command]
pub fn tracking_available() -> bool {
    #[cfg(target_os = "linux")]
    {
        let wayland = std::env::var_os("WAYLAND_DISPLAY").is_some_and(|value| !value.is_empty())
            || std::env::var("XDG_SESSION_TYPE").is_ok_and(|value| value == "wayland");
        !wayland && std::env::var_os("DISPLAY").is_some_and(|value| !value.is_empty())
    }
    #[cfg(not(target_os = "linux"))]
    true
}

#[cfg(target_os = "macos")]
fn foreground_app() -> Option<(u64, String)> {
    objc2::rc::autoreleasepool(|_| {
        let app = objc2_app_kit::NSWorkspace::sharedWorkspace().frontmostApplication()?;
        let process_id = u64::try_from(app.processIdentifier()).ok()?;
        Some((process_id, app.localizedName()?.to_string()))
    })
}

#[cfg(not(target_os = "macos"))]
fn foreground_app() -> Option<(u64, String)> {
    let window = active_win_pos_rs::get_active_window().ok()?;
    Some((window.process_id, window.app_name))
}

pub fn start(app: tauri::AppHandle) {
    if !tracking_available() {
        return;
    }
    thread::spawn(move || {
        let db = app.state::<Database>();
        let interval = Duration::from_secs(5);
        let own_pid = std::process::id() as u64;
        let mut previous: Option<(String, Instant)> = None;
        loop {
            let now = Instant::now();
            if let Some((process_id, app_name)) = foreground_app() {
                if let Some((app_name, started)) = previous.take() {
                    let seconds = now.duration_since(started).as_secs();
                    if seconds > 0 {
                        let date = chrono::Utc::now().date_naive().to_string();
                        if let Err(error) = db.record(&app_name, seconds, &date) {
                            eprintln!("使用時間の記録に失敗しました: {error}");
                        }
                    }
                }
                if process_id != own_pid && !app_name.trim().is_empty() {
                    previous = Some((app_name, now));
                }
            } else {
                previous = None;
            }
            thread::sleep(interval);
        }
    });
}
