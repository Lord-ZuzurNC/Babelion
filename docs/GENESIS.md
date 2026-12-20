# Genesis · 0.1.0-beta.1

Explore Aleph and the library offline. The server is optional. This beta tests deployment and HTTP connectivity. Multiplayer and readable pages are still in development.

## Desktop

Download one client from [the release](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-beta.1). Check the file against `SHA256SUMS`. These test packages are unsigned.

- **Windows x64** — run the setup EXE. The installer may need internet access to install WebView2.
- **Linux x86-64** — open the client DEB in your software installer or make the AppImage executable and launch it. Use a recent WebKitGTK 4.1 system with WebGL 2 support. Ubuntu 24.04 is the Linux build baseline.

If the AppImage smooths the pixel art, try `WEBKIT_DISABLE_DMABUF_RENDERER=1 ./Babelion_0.1.0-beta.1_amd64.AppImage`. This restored sharp pixels in the software-rendered Linux test. Hardware acceleration varies by device.

Launch Babelion and open **Téléphone → Serveur · Test HTTP**. Enter the server origin, for example `https://library.example.org`, and choose **Tester**. This sends one request to `/health`. The time includes connection setup and reading the response. A success shows the remote version and saves the origin locally when storage is available. Clear the field to forget it. The result describes the last test. The game never loads remote executable code or needs a persistent connection. Fountain counts remain simulated.

## Linux server

Choose either the native CLI or Docker. Both serve a browser copy at `/` and return a public JSON version at `/health`. They bind to localhost by default. For a VPS, put an HTTPS reverse proxy in front of port 8080. Forward both paths and preserve the health response's CORS header. Some WebViews block plain HTTP from secure origins.

### Native

Use amd64 for x86-64 and arm64 for a 64-bit ARM system, including compatible Raspberry Pi installations. Check package dependencies on your distribution. The server has no desktop component.

```sh
sudo apt install "./babelion-server_0.1.0-beta.1_$(dpkg --print-architecture).deb"
systemctl status babelion-server
curl -fsS http://127.0.0.1:8080/health
journalctl -u babelion-server -n 20
```

Set `BABELION_BIND` or `BABELION_ROOT` in `/etc/default/babelion-server` and restart with `sudo systemctl restart babelion-server`. The root must contain index.html and only public files. Avoid symlinks. For a foreground instance on a different port, run `babelion-server --bind 127.0.0.1:8081`. CLI arguments override environment settings.

### Docker

Download `docker-compose.yml` to an empty directory on Linux AMD64 or ARM64. Compose selects the native image. Set `BABELION_LISTEN` to change the host address and port.

```sh
docker compose up -d
docker compose logs
curl -fsS http://127.0.0.1:8080/health
docker compose down
```

If the registry requires authentication, download the matching Linux Docker archive from the release. Load it with `docker load -i babelion-server-0.1.0-beta.1-linux-amd64.tar.gz` (replace amd64 with arm64 on ARM) and run `docker compose up -d --pull never`.

The versioned image is `ghcr.io/lord-zuzurnc/babelion-server:0.1.0-beta.1`. This beta leaves `latest` untouched.
