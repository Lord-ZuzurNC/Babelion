use axum::{
    Router,
    extract::Request,
    http::StatusCode,
    response::{IntoResponse, Response},
    routing::get,
    serve::{Listener, ListenerExt},
};
use std::{env, error::Error, io, net::SocketAddr, path::Path};
use tokio::net::TcpListener;
use tower_http::services::ServeDir;

const VERSION: &str = env!("CARGO_PKG_VERSION");

// ServeDir's own mapping (NotFound, PermissionDenied, ENOTDIR -> 404, rest -> 500), plus
// ENAMETOOLONG -> 404: a name the filesystem cannot hold cannot exist.
fn status(err: &io::Error) -> StatusCode {
    use io::ErrorKind::*;
    match err.kind() {
        NotFound | PermissionDenied | NotADirectory | InvalidFilename => StatusCode::NOT_FOUND,
        _ => StatusCode::INTERNAL_SERVER_ERROR,
    }
}

async fn files(mut dir: ServeDir, mut plain: ServeDir, req: Request) -> Response {
    let req = req.map(|_| ());
    let reply = match dir.try_call(req.clone()).await {
        // The name may fit while its .br or .gz sibling does not: serve the identity file.
        Err(err) if err.kind() == io::ErrorKind::InvalidFilename => plain.try_call(req).await,
        reply => reply,
    };
    reply.map_or_else(
        |err| status(&err).into_response(),
        IntoResponse::into_response,
    )
}

fn app(root: &Path) -> Router {
    let dir = ServeDir::new(root).precompressed_br().precompressed_gzip();
    let plain = ServeDir::new(root);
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
        .fallback(move |req| files(dir, plain, req))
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
    // Avoid the measured 40 ms stall for small writes on reused HTTP connections.
    let listener = TcpListener::bind(bind.parse::<SocketAddr>()?)
        .await?
        .tap_io(|tcp| {
            if let Err(err) = tcp.set_nodelay(true) {
                eprintln!("TCP_NODELAY failed: {err}");
            }
        });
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

    // Removes only the directory this test created, even when an assertion fails.
    struct TempDir(std::path::PathBuf);
    impl Drop for TempDir {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.0);
        }
    }

    #[tokio::test]
    async fn long_names_are_not_found_and_other_failures_stay_errors() {
        // create_dir fails on an existing path, so an existing directory is never adopted.
        let root = (0..)
            .find_map(|n| {
                let path =
                    env::temp_dir().join(format!("babelion-names-{}-{n}", std::process::id()));
                match std::fs::create_dir(&path) {
                    Ok(()) => Some(TempDir(path)),
                    Err(err) if err.kind() == io::ErrorKind::AlreadyExists => None,
                    Err(err) => panic!("{err}"),
                }
            })
            .unwrap();
        let root = &root.0;
        // 253 bytes fit, but 253 + ".br" (256) exceeds NAME_MAX.
        let edge = "e".repeat(253);
        std::fs::write(root.join(&edge), "identity").unwrap();
        let short = "s".repeat(200);
        std::fs::write(root.join(&short), "identity").unwrap();
        std::fs::write(root.join(format!("{short}.br")), "brotli").unwrap();
        #[cfg(unix)]
        std::os::unix::fs::symlink("loop", root.join("loop")).unwrap();
        let app = app(root);
        let fetch = async |path: String, encoding: &str| {
            let request = Request::get(path).header("accept-encoding", encoding);
            let reply = app.clone().oneshot(request.body(Body::empty()).unwrap());
            let reply = reply.await.unwrap();
            let status = reply.status();
            let encoding = reply.headers().get("content-encoding");
            let encoding = encoding.map(|e| e.to_str().unwrap().to_owned());
            let body = to_bytes(reply.into_body(), 64).await.unwrap();
            (status, encoding, body)
        };
        let identity = (StatusCode::OK, None, &b"identity"[..]);
        for encoding in ["identity", "br", "gzip", "br, gzip"] {
            for name in [
                "a".repeat(255),
                "a".repeat(256),
                "a".repeat(5000),
                format!("assets/{}", "a".repeat(256)),
                format!("{}/x", "a".repeat(256)),
                "%61".repeat(255),
                "%61".repeat(256),
                "%C3%A9".repeat(128),
            ] {
                let (status, ..) = fetch(format!("/{name}"), encoding).await;
                assert_eq!(status, 404, "{name} {encoding}");
            }
            for name in [edge.clone(), edge.replace('e', "%65")] {
                let (status, enc, body) = fetch(format!("/{name}"), encoding).await;
                assert_eq!((status, enc, &body[..]), identity, "{encoding}");
            }
            // A symlink loop (ELOOP) is a real failure, not a missing file.
            #[cfg(unix)]
            assert_eq!(fetch("/loop".into(), encoding).await.0, 500, "{encoding}");
        }
        let (status, enc, body) = fetch(format!("/{short}"), "br").await;
        assert_eq!(
            (status, enc.as_deref(), &body[..]),
            (StatusCode::OK, Some("br"), &b"brotli"[..])
        );
    }
}
