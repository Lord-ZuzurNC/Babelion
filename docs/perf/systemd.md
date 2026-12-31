# systemd upgrade check: rc.5 to stable.1 (DEB, amd64)

On 2026-12-30 the server restarted automatically on upgrade and retained its configuration through a crash and a VM reboot. The target was an unpublished [CI build](https://github.com/Lord-ZuzurNC/Babelion/actions/runs/52719173058) at `e771fa2`.

## Setup

- Package digests
  - `babelion-server_0.1.0-rc.5_amd64.deb` `a3b5fabadba8660e352bc690041ff996ae5a1e3e482ba7d3b47b3e2422866f8d` (matches the rc.5 `SHA256SUMS`)
  - `babelion-server_0.1.0-stable.1_amd64.deb` `5b62f48887fece92baacdbf24a220a9372741e874c7ea2f33a0a39980d584692` (the prepared build has no `SHA256SUMS`, so this hash was only recorded)
- Throwaway QEMU/KVM VM booted from the official Debian 12 `nocloud` image (SHA-512 checked against cloud.debian.org), with systemd 252.39-1~deb12u2 as PID 1 and kernel 6.1.0-59. The VM's disk was a copy-on-write overlay, deleted after the run.
- The VM had **no network card** (`-nic none`) and no host folders, sockets or port forwards. The packages went in on a read-only ext4 disk and the logs came out on a second ext4 disk, read with `debugfs`.
- The two packages have identical maintainer scripts and unit file (`dh_installsystemd` 13.14.1ubuntu5).

## Results

| Check | Evidence | Result |
|---|---|---|
| Fresh install starts the unit | unit enabled, `MainPID=435`, `/health` → `{"version":"0.1.0-rc.5"}` | pass |
| Operator config | `/etc/default/babelion-server` set to `BABELION_BIND=127.0.0.1:8090` plus a comment. After restart, PID 445 serves on 8090 | pass |
| Upgrade restarts automatically | `dpkg -i` stable.1: PID 445 → 496 and InvocationID changed. Journal: rc.5 stopped, then `babelion-server 0.1.0 listening on 127.0.0.1:8090` | pass |
| Health after upgrade | `/health` → `{"version":"0.1.0"}`, `dpkg-query` → `0.1.0-stable.1` | pass |
| Config kept | same SHA-256 `7a6a8471…f189` before the upgrade, after it and after the reboot | pass |
| No public bind | `ss` shows only `127.0.0.1:8090` | pass |
| Restart after a crash | `kill -9` on the main process → PID 531, `NRestarts=1`, health OK | pass |
| Reboot | still enabled and active (PID 353), health OK, config hash the same, still loopback only | pass |
| Unit sandboxing | `DynamicUser=yes` (User `babelion-server`), `NoNewPrivileges=yes` (`NoNewPrivs: 1`), `CapEff`/`CapPrm` both 0, `ProtectSystem=strict` (inside the service's mount namespace, writing to `/usr` or `/etc` fails with "Read-only file system"), `ProtectHome=yes`, `PrivateTmp=yes`, `Restart=on-failure` | pass |
| `systemd-analyze security` | overall exposure **8.1 EXPOSED** | finding |

## Scope and follow-up

The exposure rating comes from `systemd-analyze security` on systemd 252. It measures the unit's isolation settings. The test found no public listener. Evaluate additional hardening separately and repeat the upgrade checks after any unit change.

This run used `dpkg -i` on Debian 12 amd64. The image lacked `ps`, so process identity and restart checks used systemd properties, the journal and `/proc`. No ARM64 boot, package repository, rollback or remote HTTPS connection was tested.

## Hardened unit: rc.5 upgrade (2026-12-31)

The unit keeps `DynamicUser=yes` and every earlier setting. It adds options that systemd 252 supports: an empty `CapabilityBoundingSet`, `RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX`, `PrivateDevices`, the `ProtectKernel*`, `ProtectControlGroups`, `ProtectClock` and `ProtectHostname` options, `ProtectProc=invisible`, `ProcSubset=pid`, `RestrictNamespaces`, `RestrictRealtime`, `LockPersonality`, `MemoryDenyWriteExecute`, `SystemCallArchitectures=native`, the syscall filter `@system-service ~@privileged @resources` and `UMask=0077`. It does not use `PrivateNetwork`, `IPAddressDeny` or path allow-lists, so any IPv4 or IPv6 bind and any root readable by all users keep working. The root still cannot be under `/home`, because `ProtectHome=yes` was already set.

Setup: local build `babelion-server_0.1.0-rc.5.harden.1_amd64.deb` `d53689267c7debf548e8f5c1ea822f17a02ccaf4fca4d4bd8ad0526affecbf6a`. It was built in an isolated temporary copy with only the version changed. dpkg sorts that version after `0.1.0-rc.5` and before `0.1.0-stable.1`. It was built with debhelper 14.5, where CI uses 13.14, and the maintainer scripts behave the same. The VM setup was the same as above: the same Debian 12 image digest, systemd 252.39 as PID 1, no network card, and a deleted overlay. The upgrade started from the verified rc.5 package.

| Check | Evidence | Result |
|---|---|---|
| `systemd-analyze verify` | clean on the rc.5 unit and on the hardened unit | pass |
| `systemd-analyze security` | **8.1 EXPOSED** before, **1.2 OK** after. Still flagged because the service needs them, or they would limit what operators can set: host root dir, `AF_UNIX`/`AF_INET*`, network access, `PrivateUsers`, `DeviceAllow`, `IPAddressDeny` | pass |
| Upgrade restarts automatically | `dpkg -i` over rc.5: PID 439 → 490 and InvocationID changed. `/health` → `{"version":"0.1.0-rc.5.harden.1"}` | pass |
| Operator config kept | `BABELION_BIND=127.0.0.1:8090` and comment, same SHA-256 `7a6a8471…f189` before and after | pass |
| Static br/gzip | `index.html` with `content-encoding: br` and `gzip` matches the `.br` sidecar and the original byte for byte. Checked after the upgrade and after the reboot | pass |
| Custom root and IPv6 bind | `BABELION_ROOT=/srv/bbl` with `BABELION_BIND=[::1]:8091`: listens only on `[::1]:8091` and serves the modified custom `index.html` | pass |
| Hostname bind | `--bind localhost:8099` fails with `AddrParseError` on rc.5 too. The binary only accepts `IP:PORT`, so this behaviour did not change | unchanged |
| Sandbox | `CapPrm`/`CapEff`/`CapBnd` all 0, `NoNewPrivs: 1`, `Seccomp: 2`. `/usr` and `/etc` read-only, `/home` empty, `/dev` reduced to pseudo-devices | pass |
| Restart after a crash | `kill -9` → PID 560, `NRestarts=1`, health OK | pass |
| Reboot | enabled, active (PID 338), same config hash, custom root and `[::1]:8091` restored. With the default config it serves on 8080 | pass |
| Server crate | `cargo fmt --check`, `clippy --all-targets -D warnings` and `cargo test` (1 passed) | pass |

Not tested: ARM64, Ubuntu 24.04 runtime under the hardened unit, binding a port below 1024 (it already failed without capabilities) and a root readable only by one group.
