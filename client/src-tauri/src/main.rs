#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

// Only the bundled local page may close the app.
#[tauri::command]
fn quit_app(webview: tauri::Webview, app: tauri::AppHandle) -> Result<(), String> {
    let url = webview.url().map_err(|e| e.to_string())?;
    let local = url.scheme() == "tauri" || url.host_str() == Some("tauri.localhost");
    if webview.label() != "main" || !local {
        return Err("quit refused".into());
    }
    app.exit(0);
    Ok(())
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
        .invoke_handler(tauri::generate_handler![quit_app])
        .run(tauri::generate_context!())
        .expect("Babelion failed to start");
}
