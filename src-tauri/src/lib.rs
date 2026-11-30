// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
use base64::{Engine as _, engine::general_purpose::STANDARD as BASE64};
use serde::Serialize;
use std::fs;
use std::path::PathBuf;
use std::process::Command;
use std::time::{SystemTime, UNIX_EPOCH};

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

#[derive(Clone)]
struct LibreOfficeCommand {
    program: PathBuf,
    prefix: Vec<String>,
}

impl LibreOfficeCommand {
    fn new(program: impl Into<PathBuf>) -> Self {
        Self {
            program: program.into(),
            prefix: Vec::new(),
        }
    }

    #[cfg_attr(not(target_os = "linux"), allow(dead_code))]
    fn with_prefix(program: impl Into<PathBuf>, prefix: &[&str]) -> Self {
        Self {
            program: program.into(),
            prefix: prefix.iter().map(|part| (*part).to_string()).collect(),
        }
    }

    fn version_ok(&self) -> bool {
        Command::new(&self.program)
            .args(&self.prefix)
            .arg("--version")
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false)
    }
}

fn libreoffice_candidates() -> Vec<LibreOfficeCommand> {
    let mut candidates = Vec::new();

    if let Some(override_path) = std::env::var_os("DOCINK_LIBREOFFICE") {
        candidates.push(LibreOfficeCommand::new(PathBuf::from(override_path)));
    }

    for name in ["soffice", "libreoffice", "soffice.exe", "libreoffice.exe"] {
        candidates.push(LibreOfficeCommand::new(name));
    }

    #[cfg(target_os = "linux")]
    {
        for path in [
            "/usr/bin/soffice",
            "/usr/local/bin/soffice",
            "/usr/bin/libreoffice",
            "/usr/lib/libreoffice/program/soffice",
            "/opt/libreoffice/program/soffice",
            "/snap/bin/libreoffice",
        ] {
            candidates.push(LibreOfficeCommand::new(path));
        }
        if let Some(home) = std::env::var_os("HOME") {
            candidates.push(LibreOfficeCommand::new(
                PathBuf::from(home).join(".local/bin/soffice"),
            ));
            candidates.push(LibreOfficeCommand::with_prefix(
                "flatpak",
                &["run", "org.libreoffice.LibreOffice"],
            ));
        }
    }

    #[cfg(windows)]
    {
        for env_name in ["ProgramFiles", "ProgramFiles(x86)"] {
            if let Some(root) = std::env::var_os(env_name) {
                candidates.push(LibreOfficeCommand::new(
                    PathBuf::from(root).join("LibreOffice/program/soffice.exe"),
                ));
            }
        }
    }

    #[cfg(target_os = "macos")]
    candidates.push(LibreOfficeCommand::new(
        "/Applications/LibreOffice.app/Contents/MacOS/soffice",
    ));

    candidates
}

fn find_libreoffice() -> Option<LibreOfficeCommand> {
    libreoffice_candidates()
        .into_iter()
        .find(|candidate| candidate.version_ok())
}

fn conversion_dir() -> Result<PathBuf, String> {
    let user = std::env::var("USER")
        .or_else(|_| std::env::var("USERNAME"))
        .unwrap_or_default();
    let user: String = user
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .take(32)
        .collect();
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_nanos())
        .unwrap_or(0);
    let prefix = if user.is_empty() {
        "docink-convert".to_string()
    } else {
        format!("docink-convert-{}", user)
    };
    let dir = std::env::temp_dir().join(format!("{}-{}-{}", prefix, std::process::id(), nanos));
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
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
    find_libreoffice().is_some()
}

#[tauri::command]
async fn convert_docx_to_pdf(input_path: String) -> Result<DocumentPayload, String> {
    let bin = find_libreoffice().ok_or_else(|| "LibreOffice not found".to_string())?;

    let temp_dir = conversion_dir()?;
    let profile_dir = temp_dir.join("lo-profile");
    let cache_dir = profile_dir.join("cache");
    fs::create_dir_all(&cache_dir).map_err(|e| e.to_string())?;

    let mut command = Command::new(&bin.program);
    command.args(&bin.prefix);
    let output = command
        .args(["--headless", "--convert-to", "pdf", "--outdir"])
        .arg(&temp_dir)
        .arg(&input_path)
        .env("HOME", &profile_dir)
        .env("USERPROFILE", &profile_dir)
        .env("APPDATA", &profile_dir)
        .env("XDG_CONFIG_HOME", &profile_dir)
        .env("XDG_CACHE_HOME", &cache_dir)
        .output()
        .map_err(|e| e.to_string())?;

    if !output.status.success() {
        let _ = fs::remove_dir_all(&temp_dir);
        return Err(String::from_utf8_lossy(&output.stderr).to_string());
    }

    let stem = PathBuf::from(&input_path)
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| "document".to_string());
    let pdf_path = temp_dir.join(format!("{}.pdf", stem));
    let result = read_payload(pdf_path);
    let _ = fs::remove_dir_all(&temp_dir);
    result
}

#[tauri::command]
fn pick_save_path(app: tauri::AppHandle, default_name: String) -> Result<Option<String>, String> {
    use tauri_plugin_dialog::DialogExt;
    let path = app
        .dialog()
        .file()
        .set_file_name(&default_name)
        .blocking_save_file();
    match path {
        Some(p) => {
            let path = p.into_path().map_err(|e| e.to_string())?;
            Ok(Some(path.to_string_lossy().to_string()))
        }
        None => Ok(None),
    }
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
