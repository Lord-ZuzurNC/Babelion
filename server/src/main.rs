use axum::{Router, routing::get};
use std::{env, error::Error, net::SocketAddr, path::Path};
use tokio::net::TcpListener;
use tower_http::services::ServeDir;

const VERSION: &str = env!("CARGO_PKG_VERSION");

fn app(root: &Path) -> Router {
    Router::new()
        .route(
            "/health",
            get(async || {
                (
                    [
                        ("content-type", "application/json"),
                        ("access-control-allow-origin", "*"),
                        ("cache-control", "no-store"),
                    ],
                    concat!("{\"version\":\"", env!("CARGO_PKG_VERSION"), "\"}"),
                )
            }),
        )
        .fallback_service(ServeDir::new(root).precompressed_br().precompressed_gzip())
}

#[tokio::main(flavor = "current_thread")]
async fn main() -> Result<(), Box<dyn Error>> {
    let mut bind = env::var("BABELION_BIND").unwrap_or_else(|_| "127.0.0.1:8080".into());
    let mut root =
        env::var("BABELION_ROOT").unwrap_or_else(|_| "/usr/share/babelion-server/www".into());
    let mut args = env::args().skip(1);
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--bind" => bind = args.next().ok_or("missing --bind value")?,
            "--root" => root = args.next().ok_or("missing --root value")?,
            "--help" | "-h" => {
                println!(
                    "babelion-server [--bind IP:PORT] [--root DIRECTORY]\nOverrides BABELION_BIND and BABELION_ROOT."
                );
                return Ok(());
            }
            "--version" | "-V" => {
                println!("babelion-server {VERSION}");
                return Ok(());
            }
            _ => return Err(format!("unknown option: {arg}").into()),
        }
    }
    let root = Path::new(&root);
    if !root.join("index.html").is_file() {
        return Err(format!("missing index.html in {}", root.display()).into());
    }
    let listener = TcpListener::bind(bind.parse::<SocketAddr>()?).await?;
    eprintln!(
        "babelion-server {VERSION} listening on {}",
        listener.local_addr()?
    );
    axum::serve(listener, app(root)).await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{
        body::{Body, to_bytes},
        http::Request,
    };
    use tower::ServiceExt;

    #[tokio::test]
    async fn health_and_static_routes() {
        let app = app(Path::new("src"));
        let get = |path: &str| {
            app.clone()
                .oneshot(Request::get(path).body(Body::empty()).unwrap())
        };
        let reply = get("/health").await.unwrap();
        assert_eq!(reply.status(), 200);
        assert_eq!(reply.headers()["access-control-allow-origin"], "*");
        assert_eq!(reply.headers()["cache-control"], "no-store");
        assert_eq!(
            to_bytes(reply.into_body(), 128).await.unwrap(),
            format!("{{\"version\":\"{VERSION}\"}}")
        );
        assert_eq!(get("/main.rs").await.unwrap().status(), 200);
        assert_eq!(get("/../Cargo.toml").await.unwrap().status(), 404);
    }
}
