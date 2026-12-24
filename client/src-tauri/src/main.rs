#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::io::Write;
use std::path::{Path, PathBuf};
use tauri::Manager;

const MAX_SAVE_BYTES: usize = 4 * 1024 * 1024;

// Only the bundled local page, in the main webview, may call commands.
fn trusted(webview: &tauri::Webview) -> Result<bool, String> {
    let url = webview.url().map_err(|e| e.to_string())?;
    // port() is None for the scheme's default port, so any explicit other port is refused.
    let local = url.port().is_none()
        && matches!(
            (url.scheme(), url.host_str()),
            ("tauri", Some("localhost")) | ("http" | "https", Some("tauri.localhost"))
        );
    Ok(webview.label() == "main" && local)
}

#[tauri::command]
fn quit_app(webview: tauri::Webview, app: tauri::AppHandle) -> Result<(), String> {
    if !trusted(&webview)? {
        return Err("quit refused".into());
    }
    app.exit(0);
    Ok(())
}

// create_new fails on any existing entry (symlinks included), so nothing is ever overwritten.
fn write_unique(dir: &Path, data: &str) -> std::io::Result<PathBuf> {
    for n in 0..1000 {
        let name = if n == 0 {
            "Babelion.json".to_string()
        } else {
            format!("Babelion-{n}.json")
        };
        let path = dir.join(name);
        match std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&path)
        {
            Ok(mut file) => {
                if let Err(e) = file.write_all(data.as_bytes()) {
                    let _ = std::fs::remove_file(&path);
                    return Err(e);
                }
                return Ok(path);
            }
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(e),
        }
    }
    Err(std::io::ErrorKind::AlreadyExists.into())
}

// The UI supplies only the content; the destination is always the user's Downloads.
#[tauri::command]
fn export_save(
    webview: tauri::Webview,
    app: tauri::AppHandle,
    data: String,
) -> Result<String, String> {
    if !trusted(&webview)? {
        return Err("export refused".into());
    }
    if data.len() > MAX_SAVE_BYTES {
        return Err("save too large".into());
    }
    let dir = app.path().download_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let path = write_unique(&dir, &data).map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().into_owned())
}

fn main() {
    // Set the WebKit default before starting any threads. AppRun sets APPDIR
    // both for a mounted AppImage and for its extracted directory.
    #[cfg(target_os = "linux")]
    if let (Some(dir), Ok(exe)) = (std::env::var_os("APPDIR"), std::env::current_exe()) {
        if exe == std::path::Path::new(&dir).join("usr/bin/babelion")
            && std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none()
        {
            std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
        }
    }

    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![quit_app, export_save])
        .run(tauri::generate_context!())
        .expect("Babelion failed to start");
}

#[cfg(test)]
mod tests {
    use super::write_unique;

    #[test]
    fn write_unique_never_overwrites() {
        let dir = std::env::temp_dir().join(format!("babelion-test-{}", std::process::id()));
        std::fs::create_dir(&dir).unwrap();
        let first = write_unique(&dir, "{\"a\":1}").unwrap();
        let second = write_unique(&dir, "{\"b\":2}").unwrap();
        assert_ne!(first, second);
        assert_eq!(std::fs::read_to_string(&first).unwrap(), "{\"a\":1}");
        assert_eq!(std::fs::read_to_string(&second).unwrap(), "{\"b\":2}");
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
