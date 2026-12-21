#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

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
        .run(tauri::generate_context!())
        .expect("Babelion failed to start");
}
