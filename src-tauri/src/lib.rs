// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use serde::Serialize;
use std::fs;
use std::path::PathBuf;
use std::process::Command;

#[derive(Serialize, Clone)]
pub struct DocumentPayload {
    pub name: String,
    pub path: String,
    pub extension: String,
    pub size: u64,
    pub data_base64: String,
}

fn read_payload(path: PathBuf) -> Result<DocumentPayload, String> {
    let metadata = fs::metadata(&path).map_err(|e| e.to_string())?;
    let name = path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_default();
    let extension = path
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    let data = fs::read(&path).map_err(|e| e.to_string())?;
    Ok(DocumentPayload {
        name,
        path: path.to_string_lossy().to_string(),
        extension,
        size: metadata.len(),
        data_base64: BASE64.encode(data),
    })
}

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
fn pick_document(app: tauri::AppHandle) -> Result<Option<DocumentPayload>, String> {
    use tauri_plugin_dialog::DialogExt;
    let file_path = app
        .dialog()
        .file()
        .add_filter("Documents", &["pdf", "docx"])
        .blocking_pick_file();

    match file_path {
        Some(fp) => {
            let path = fp.into_path().map_err(|e| e.to_string())?;
            Ok(Some(read_payload(path)?))
        }
        None => Ok(None),
    }
}

#[tauri::command]
fn read_document(path: String) -> Result<DocumentPayload, String> {
    read_payload(PathBuf::from(path))
}

#[tauri::command]
fn has_libreoffice() -> bool {
    ["soffice", "libreoffice", "soffice.exe", "libreoffice.exe"]
        .iter()
        .any(|bin| {
            Command::new(bin)
                .arg("--version")
                .output()
                .map(|o| o.status.success())
                .unwrap_or(false)
        })
}

#[tauri::command]
async fn convert_docx_to_pdf(input_path: String) -> Result<DocumentPayload, String> {
    let bin = ["soffice", "libreoffice", "soffice.exe", "libreoffice.exe"]
        .iter()
        .find(|b| {
            Command::new(b)
                .arg("--version")
                .output()
                .map(|o| o.status.success())
                .unwrap_or(false)
        })
        .ok_or_else(|| "LibreOffice not found".to_string())?;

    let temp_dir = std::env::temp_dir().join("docink_convert");
    fs::create_dir_all(&temp_dir).map_err(|e| e.to_string())?;

    let output = Command::new(bin)
        .args([
            "--headless",
            "--convert-to",
            "pdf",
            "--outdir",
            temp_dir.to_string_lossy().as_ref(),
            &input_path,
        ])
        .output()
        .map_err(|e| e.to_string())?;

    if !output.status.success() {
        return Err(String::from_utf8_lossy(&output.stderr).to_string());
    }

    let stem = PathBuf::from(&input_path)
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| "document".to_string());
    let pdf_path = temp_dir.join(format!("{}.pdf", stem));

    read_payload(pdf_path)
}

#[tauri::command]
fn pick_save_path(app: tauri::AppHandle, default_name: String) -> Result<Option<String>, String> {
    use tauri_plugin_dialog::DialogExt;
    let path = app
        .dialog()
        .file()
        .set_file_name(&default_name)
        .blocking_save_file();
    Ok(path.map(|p| p.to_string()))
}

#[tauri::command]
fn save_text_file(path: String, content: String) -> Result<(), String> {
    use std::fs;
    fs::write(path, content).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_binary_file(path: String, data_base64: String) -> Result<(), String> {
    use std::fs;
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(data_base64)
        .map_err(|e| e.to_string())?;
    fs::write(path, bytes).map_err(|e| e.to_string())
}

#[tauri::command]
fn pick_json_file(app: tauri::AppHandle) -> Result<Option<DocumentPayload>, String> {
    use tauri_plugin_dialog::DialogExt;
    let file_path = app
        .dialog()
        .file()
        .add_filter("JSON", &["json"])
        .blocking_pick_file();
    match file_path {
        Some(fp) => {
            let path = fp.into_path().map_err(|e| e.to_string())?;
            Ok(Some(read_payload(path)?))
        }
        None => Ok(None),
    }
}
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .invoke_handler(tauri::generate_handler![
            greet,
            pick_document,
            read_document,
            has_libreoffice,
            convert_docx_to_pdf,
            pick_save_path,
            save_text_file,
            save_binary_file,
            pick_json_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}