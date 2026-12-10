use serde_json::{json, Value};
use std::fs;
use tauri::Manager;

#[tauri::command]
pub async fn generate_content(
    app: tauri::AppHandle,
    client: tauri::State<'_, reqwest::Client>,
    prompt: String,
    temperature: Option<f64>,
) -> Result<String, String> {
    let key = std::env::var("GOOGLE_API_KEY_GOALAI")
        .ok()
        .filter(|key| !key.trim().is_empty())
        .or_else(|| {
            let directory = app.path().app_data_dir().ok()?;
            fs::read_to_string(directory.join("gemini-api-key")).ok()
        })
        .filter(|key| !key.trim().is_empty())
        .ok_or("AI機能を使うには Gemini API キーを設定してください。")?;

    let mut payload = json!({ "contents": [{ "parts": [{ "text": prompt }] }] });
    if let Some(temperature) = temperature {
        payload["generationConfig"] = json!({ "temperature": temperature });
    }

    let response = client
        .post("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent")
        .header("x-goog-api-key", key.trim())
        .timeout(std::time::Duration::from_secs(60))
        .json(&payload)
        .send().await
        .map_err(|_| "Gemini に接続できませんでした。".to_string())?;
    if !response.status().is_success() {
        return Err(format!(
            "Gemini のリクエストに失敗しました ({})。",
            response.status().as_u16()
        ));
    }

    let body: Value = response
        .json()
        .await
        .map_err(|_| "Gemini の応答を読み込めませんでした。")?;
    let text: String = body["candidates"][0]["content"]["parts"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|part| part["text"].as_str())
        .collect();
    if text.is_empty() {
        return Err("Gemini からテキスト応答がありませんでした。".into());
    }
    Ok(text)
}
