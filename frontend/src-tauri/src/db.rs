use rusqlite::{backup::Backup, params, Connection, OpenFlags};
use serde::Serialize;
use std::{
    fs,
    path::Path,
    sync::{Mutex, MutexGuard},
    time::Duration,
};

pub struct Database(Mutex<Connection>);

impl Database {
    pub fn open(path: &Path, legacy: Option<&Path>) -> Result<Self, Box<dyn std::error::Error>> {
        let parent = path.parent().ok_or("データフォルダを確認できません。")?;
        fs::create_dir_all(parent)?;

        if let Some(legacy) = legacy {
            let source = Connection::open_with_flags(legacy, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
            source.prepare("SELECT app_name, duration, date FROM usage_log LIMIT 0")?;
            source.prepare("SELECT app_name, type FROM app_categories LIMIT 0")?;

            let staging = tempfile::NamedTempFile::new_in(parent)?;
            {
                let mut destination = Connection::open(staging.path())?;
                let backup = Backup::new(&source, &mut destination)?;
                backup.run_to_completion(64, Duration::from_millis(20), None)?;
            }
            staging.persist_noclobber(path).map_err(|error| {
                format!("既存のデータベースを上書きせずに移行できませんでした: {error}")
            })?;
        }

        let connection = Connection::open(path)?;
        connection.execute_batch(
            "CREATE TABLE IF NOT EXISTS usage_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                app_name TEXT NOT NULL,
                duration INTEGER NOT NULL,
                date TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS app_categories (
                app_name TEXT PRIMARY KEY,
                type TEXT NOT NULL DEFAULT 'other'
            );",
        )?;
        Ok(Self(Mutex::new(connection)))
    }

    fn connection(&self) -> Result<MutexGuard<'_, Connection>, String> {
        self.0.lock().map_err(|error| error.to_string())
    }

    pub fn record(&self, app_name: &str, seconds: u64, date: &str) -> Result<(), String> {
        let mut connection = self.connection()?;
        let transaction = connection
            .transaction()
            .map_err(|error| error.to_string())?;
        transaction
            .execute(
                "INSERT OR IGNORE INTO app_categories (app_name) VALUES (?)",
                [app_name],
            )
            .map_err(|error| error.to_string())?;
        transaction
            .execute(
                "INSERT INTO usage_log (app_name, duration, date) VALUES (?, ?, ?)",
                params![app_name, seconds, date],
            )
            .map_err(|error| error.to_string())?;
        transaction.commit().map_err(|error| error.to_string())
    }
}

#[derive(Serialize)]
pub struct AppUsage {
    id: i64,
    name: String,
    time: i64,
    r#type: String,
}

#[tauri::command]
pub fn app_usage(db: tauri::State<'_, Database>) -> Result<Vec<AppUsage>, String> {
    let date = chrono::Utc::now().date_naive().to_string();
    let connection = db.connection()?;
    let mut query = connection
        .prepare(
            "SELECT MIN(l.id), l.app_name, SUM(l.duration), c.type
         FROM usage_log l JOIN app_categories c ON l.app_name = c.app_name
         WHERE l.date = ? GROUP BY l.app_name, c.type ORDER BY SUM(l.duration) DESC",
        )
        .map_err(|error| error.to_string())?;
    let rows = query
        .query_map([date], |row| {
            Ok(AppUsage {
                id: row.get(0)?,
                name: row.get(1)?,
                time: row.get(2)?,
                r#type: row.get(3)?,
            })
        })
        .map_err(|error| error.to_string())?;
    rows.collect::<rusqlite::Result<_>>()
        .map_err(|error| error.to_string())
}

#[derive(Serialize)]
pub struct ReportRow {
    date: String,
    r#type: String,
    duration: i64,
}

#[tauri::command]
pub fn report_rows(
    db: tauri::State<'_, Database>,
    start_date: String,
) -> Result<Vec<ReportRow>, String> {
    let connection = db.connection()?;
    let mut query = connection
        .prepare(
            "SELECT l.date, c.type, SUM(l.duration)
         FROM usage_log l JOIN app_categories c ON l.app_name = c.app_name
         WHERE l.date >= ? GROUP BY l.date, c.type",
        )
        .map_err(|error| error.to_string())?;
    let rows = query
        .query_map([start_date], |row| {
            Ok(ReportRow {
                date: row.get(0)?,
                r#type: row.get(1)?,
                duration: row.get(2)?,
            })
        })
        .map_err(|error| error.to_string())?;
    rows.collect::<rusqlite::Result<_>>()
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub fn update_category(
    db: tauri::State<'_, Database>,
    app_name: String,
    new_type: String,
) -> Result<(), String> {
    if app_name.is_empty() || new_type.is_empty() {
        return Err("アプリ名とカテゴリを指定してください。".into());
    }
    db.connection()?
        .execute(
            "UPDATE app_categories SET type = ? WHERE app_name = ?",
            params![new_type, app_name],
        )
        .map_err(|error| error.to_string())?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn imports_existing_records_and_preserves_both_databases_on_retry() {
        let directory = tempfile::tempdir().unwrap();
        let original = directory.path().join("original.db");
        let installed = directory.path().join("installed.db");
        let existing = Database::open(&original, None).unwrap();
        existing.record("Editor", 35, "2026-12-10").unwrap();
        existing
            .connection()
            .unwrap()
            .execute(
                "UPDATE app_categories SET type = 'study' WHERE app_name = 'Editor'",
                [],
            )
            .unwrap();

        let migrated = Database::open(&installed, Some(&original)).unwrap();
        migrated.record("Editor", 5, "2026-12-10").unwrap();
        assert!(Database::open(&installed, Some(&original)).is_err());

        let read = |database: &Database| -> (i64, String) {
            database.connection().unwrap().query_row(
                "SELECT SUM(l.duration), c.type FROM usage_log l JOIN app_categories c USING (app_name)",
                [],
                |row| Ok((row.get(0)?, row.get(1)?)),
            ).unwrap()
        };
        assert_eq!(read(&existing), (35, "study".into()));
        assert_eq!(read(&migrated), (40, "study".into()));
    }
}
