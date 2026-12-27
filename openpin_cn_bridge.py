#!/usr/bin/env python3
"""
openpin-cn-bridge: Universal Region & China Mainland (plaud.cn / PLAUD-CN://) Login Bridge for Open Pin on macOS.

Solves 4 practical blockers for Mainland China (and multi-region) Plaud NotePin / NotePin S users
without modifying a single byte inside `/Applications/Open Pin.app` (preserving Apple notarization & auto-updates):
1. Opens the region-matched OAuth web host (`https://web.plaud.cn/launch-desktop` for `--region cn`
   instead of hardcoded `https://web.plaud.ai`).
2. Installs a lightweight (<100 KB, 0 MB idle RAM) native macOS URL-scheme handler for `plaud-cn://`
   so clicking "启动 Plaud 桌面端" on `web.plaud.cn` automatically exchanges the one-time `auth_code`
   against `https://api.plaud.cn` (following `-302` region redirects and preserving `pld_ut` / `pld_urt` cookies).
3. Diagnoses common BLE & pairing pitfalls via `doctor` (stale `Plaud.cn.app` hijacking `plaud-cn://` from Trash,
   active phone BLE connection, and `other_app_key` cached public key from the phone Plaud app).
4. Prepares clean re-binding (`prepare-rebind`) after unbinding a NotePin S from the phone Plaud app.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

REGION_CONFIG: Dict[str, Dict[str, str]] = {
    "cn": {
        "web_host": "https://web.plaud.cn",
        "api_domain": "https://api.plaud.cn",
        "label": "China Mainland (plaud.cn)",
    },
    "global": {
        "web_host": "https://web.plaud.ai",
        "api_domain": "https://api.plaud.ai",
        "label": "Global / US (plaud.ai)",
    },
    "eu": {
        "web_host": "https://web.plaud.ai",
        "api_domain": "https://api-euc1.plaud.ai",
        "label": "Europe (api-euc1.plaud.ai)",
    },
}

BRIDGE_BUNDLE_ID = "io.github.openpin.cn-bridge"
BRIDGE_APP_NAME = "OpenPinCNBridge.app"
LSREGISTER_BIN = (
    "/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister"
)

SWIFT_HANDLER_SOURCE = """import AppKit
import Foundation

class AppDelegate: NSObject, NSApplicationDelegate {
    private var handled = false

    func applicationDidFinishLaunching(_ notification: Notification) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 3.0) {
            if !self.handled {
                NSApp.terminate(nil)
            }
        }
    }

    func application(_ application: NSApplication, open urls: [URL]) {
        guard let url = urls.first else {
            NSApp.terminate(nil)
            return
        }
        handled = true
        DispatchQueue.global(qos: .userInitiated).async {
            let proc = Process()
            proc.executableURL = URL(fileURLWithPath: "__PYTHON_BIN__")
            proc.arguments = ["__SCRIPT_PATH__", "handle-url"]
            var env = ProcessInfo.processInfo.environment
            env["OPENPIN_CALLBACK_URL"] = url.absoluteString
            proc.environment = env
            try? proc.run()
            proc.waitUntilExit()
            DispatchQueue.main.async {
                NSApp.terminate(nil)
            }
        }
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.prohibited)
app.run()
"""

INFO_PLIST_TEMPLATE = """<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>CFBundleDisplayName</key>
\t<string>Open Pin CN Login Bridge</string>
\t<key>CFBundleExecutable</key>
\t<string>OpenPinCNBridge</string>
\t<key>CFBundleIdentifier</key>
\t<string>__BUNDLE_ID__</string>
\t<key>CFBundleInfoDictionaryVersion</key>
\t<string>6.0</string>
\t<key>CFBundleName</key>
\t<string>OpenPinCNBridge</string>
\t<key>CFBundlePackageType</key>
\t<string>APPL</string>
\t<key>CFBundleShortVersionString</key>
\t<string>0.1.0</string>
\t<key>CFBundleVersion</key>
\t<string>1</string>
\t<key>LSMinimumSystemVersion</key>
\t<string>13.0</string>
\t<key>LSUIElement</key>
\t<true/>
\t<key>CFBundleURLTypes</key>
\t<array>
\t\t<dict>
\t\t\t<key>CFBundleURLName</key>
\t\t\t<string>Plaud CN OAuth Callback</string>
\t\t\t<key>CFBundleTypeRole</key>
\t\t\t<string>Editor</string>
\t\t\t<key>CFBundleURLSchemes</key>
\t\t\t<array>
\t\t\t\t<string>plaud-cn</string>
\t\t\t</array>
\t\t</dict>
\t</array>
</dict>
</plist>
"""


def resolve_openpin_data_dir(custom_dir: Optional[str] = None) -> Path:
    raw = (custom_dir or os.environ.get("PLAUD_DATA_DIR") or "").strip()
    if raw:
        return Path(raw).expanduser().resolve()
    return (Path.home() / "Library" / "Application Support" / "Plaud V2").resolve()


def resolve_openpin_app_path() -> Optional[Path]:
    for cand in (
        Path("/Applications/Open Pin.app"),
        Path.home() / "Applications" / "Open Pin.app",
    ):
        if cand.exists():
            return cand
    return None


def resolve_bridge_app_dir() -> Path:
    return Path.home() / "Applications" / BRIDGE_APP_NAME


def atomic_write_json_0600(path: Path, obj: Dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.chmod(tmp, 0o600)
    os.replace(tmp, path)


def load_json_dict(path: Path) -> Dict[str, Any]:
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def notify_macos(title: str, message: str) -> None:
    if sys.platform != "darwin" or not Path("/usr/bin/osascript").exists():
        return
    esc_t = title.replace("\\", "\\\\").replace('"', '\\"').replace("\n", " ")
    esc_m = message.replace("\\", "\\\\").replace('"', '\\"').replace("\n", " ")[:180]
    subprocess.run(
        ["/usr/bin/osascript", "-e", f'display notification "{esc_m}" with title "{esc_t}" sound name "Glass"'],
        capture_output=True,
    )


def parse_callback_input(raw_input: str) -> Tuple[str, str]:
    """Accept either a full `plaud-cn://login?auth_code=...` URL or a raw `auth_code`."""
    text = (raw_input or "").strip()
    if not text:
        return "", ""
    if "://" in text and text.lower().startswith(("plaud-cn://", "plaud://")):
        parsed = urllib.parse.urlparse(text)
        if parsed.netloc.lower() == "ping" or parsed.path.lower().strip("/") == "ping":
            return "__PING__", ""
        qs = urllib.parse.parse_qs(parsed.query)
        code = ((qs.get("auth_code") or qs.get("code") or [""])[0]).strip()
        duuid = ((qs.get("desktop_uuid") or [""])[0]).strip()
        if "%" in code:
            code = urllib.parse.unquote(code)
        return code, duuid
    if "%" in text:
        text = urllib.parse.unquote(text)
    return text, ""


def extract_plaud_cookies(headers: Any) -> Dict[str, Optional[str]]:
    """Keep the last non-empty `pld_ut` and `pld_urt` from repeated Set-Cookie headers."""
    found: Dict[str, Optional[str]] = {"pld_ut": None, "pld_urt": None}
    lines: List[str] = []
    if hasattr(headers, "get_all"):
        lines = list(headers.get_all("Set-Cookie") or [])
    elif isinstance(headers, list):
        lines = [str(x) for x in headers]
    for line in lines:
        name, sep, rest = str(line).strip().partition("=")
        lname = name.strip().lower()
        if sep and lname in found:
            val = rest.split(";", 1)[0].strip().strip('"')
            if val:
                found[lname] = val
    return found


def build_launch_desktop_url(region: str, desktop_uuid: str) -> str:
    rcfg = REGION_CONFIG.get(region, REGION_CONFIG["cn"])
    q = urllib.parse.urlencode({"from": "desktop", "desktop_uuid": desktop_uuid})
    return f"{rcfg['web_host']}/launch-desktop?{q}"


def _http_post_json(
    url: str, payload: Dict[str, Any], headers: Dict[str, str]
) -> Tuple[int, Dict[str, Any], Dict[str, Optional[str]]]:
    raw_req = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=raw_req, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body_s = resp.read().decode("utf-8", errors="replace")
            cookies = extract_plaud_cookies(resp.info())
            body = json.loads(body_s) if body_s.strip() else {}
            return resp.status, (body if isinstance(body, dict) else {}), cookies
    except urllib.error.HTTPError as e:
        body_s = e.read().decode("utf-8", errors="replace") if e.fp else ""
        cookies = extract_plaud_cookies(e.headers) if e.headers else {"pld_ut": None, "pld_urt": None}
        try:
            body = json.loads(body_s) if body_s.strip() else {}
        except Exception:
            body = {}
        return e.code, (body if isinstance(body, dict) else {}), cookies


def _http_get_json(url: str, headers: Dict[str, str]) -> Tuple[int, Dict[str, Any]]:
    req = urllib.request.Request(url, headers=headers, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body_s = resp.read().decode("utf-8", errors="replace")
            body = json.loads(body_s) if body_s.strip() else {}
            return resp.status, (body if isinstance(body, dict) else {})
    except urllib.error.HTTPError as e:
        body_s = e.read().decode("utf-8", errors="replace") if e.fp else ""
        try:
            body = json.loads(body_s) if body_s.strip() else {}
        except Exception:
            body = {}
        return e.code, (body if isinstance(body, dict) else {})


def _region_redirect_domain(body: Dict[str, Any], current_domain: str) -> Optional[str]:
    if body.get("status") == -302 or body.get("msg") == "user region mismatch":
        redir = ((body.get("data") or {}).get("domains") or {}).get("api")
        if isinstance(redir, str) and redir.startswith("https://") and redir != current_domain:
            return redir
    return None


def exchange_and_save_login(
    auth_code: str,
    data_dir: Path,
    region: str = "cn",
    explicit_desktop_uuid: str = "",
    restart_openpin: bool = True,
) -> Dict[str, Any]:
    v2_cfg_path = data_dir / ".plaud_v2_config.json"
    cloud_cfg_path = data_dir / ".plaud_config.json"
    status_path = data_dir / ".cn_bridge_status.json"

    v2_cfg = load_json_dict(v2_cfg_path)
    desktop_uuid = (explicit_desktop_uuid or str(v2_cfg.get("plaud_login_desktop_uuid") or "")).strip()
    device_id = str(v2_cfg.get("plaud_client_device_id") or uuid.uuid4().hex[:16])
    domain = REGION_CONFIG.get(region, REGION_CONFIG["cn"])["api_domain"]

    code_status, body, cookies = _http_post_json(
        f"{domain}/auth/access-token-auth-code",
        {"client_id": "web", "auth_code": auth_code, "desktop_uuid": desktop_uuid},
        {"Content-Type": "application/json", "Accept": "application/json"},
    )
    redir = _region_redirect_domain(body, domain)
    if redir:
        domain = redir
        code_status, body, cookies = _http_post_json(
            f"{domain}/auth/access-token-auth-code",
            {"client_id": "web", "auth_code": auth_code, "desktop_uuid": desktop_uuid},
            {"Content-Type": "application/json", "Accept": "application/json"},
        )

    data_sub = body.get("data") if isinstance(body.get("data"), dict) else {}
    token = str(
        body.get("access_token")
        or body.get("token")
        or data_sub.get("access_token")
        or data_sub.get("token")
        or ""
    ).strip()

    if not token or body.get("status") not in (None, 0):
        msg = str(body.get("msg") or body.get("detail") or f"HTTP {code_status}")
        err = {
            "status": "error",
            "reason": f"exchange_failed: {msg}",
            "http_status": code_status,
            "updated_at": dt.datetime.now().isoformat(timespec="seconds"),
        }
        atomic_write_json_0600(status_path, err)
        return err

    me_headers = {
        "Accept": "application/json, text/plain, */*",
        "Authorization": f"bearer {token}",
        "Content-Type": "application/json",
        "app-platform": "desktop",
        "app-language": "en",
        "edit-from": "desktop",
        "x-device-id": device_id,
        "timezone": "Asia/Shanghai",
        "x-request-id": uuid.uuid4().hex,
        "User-Agent": "OpenPin",
    }
    me_status, me_body = _http_get_json(f"{domain}/user/me", me_headers)
    redir_me = _region_redirect_domain(me_body, domain)
    if redir_me:
        domain = redir_me
        me_status, me_body = _http_get_json(f"{domain}/user/me", me_headers)

    if me_status in (401, 403) or me_body.get("status") not in (0, None) or not isinstance(me_body.get("data_user"), dict):
        msg = str(me_body.get("msg") or f"HTTP {me_status}")
        err = {
            "status": "error",
            "reason": f"user_me_failed: {msg}",
            "http_status": me_status,
            "updated_at": dt.datetime.now().isoformat(timespec="seconds"),
        }
        atomic_write_json_0600(status_path, err)
        return err

    save_obj: Dict[str, Any] = {"token": token, "api_domain": domain}
    if cookies.get("pld_ut"):
        save_obj["ut"] = cookies["pld_ut"]
    if cookies.get("pld_urt"):
        save_obj["urt"] = cookies["pld_urt"]

    atomic_write_json_0600(cloud_cfg_path, save_obj)
    ok_res = {
        "status": "ok",
        "api_domain": domain,
        "has_ut": bool(cookies.get("pld_ut")),
        "has_urt": bool(cookies.get("pld_urt")),
        "updated_at": dt.datetime.now().isoformat(timespec="seconds"),
    }
    atomic_write_json_0600(status_path, ok_res)

    if restart_openpin and sys.platform == "darwin":
        subprocess.run(["/usr/bin/pkill", "-TERM", "-x", "plaud-v2"], capture_output=True)
        for _ in range(15):
            if subprocess.run(["/usr/bin/pgrep", "-x", "plaud-v2"], capture_output=True).returncode != 0:
                break
            time.sleep(0.2)
        openpin_app = resolve_openpin_app_path()
        if openpin_app:
            subprocess.run(["/usr/bin/open", str(openpin_app)], capture_output=True)

    return ok_res


def inspect_app_log_tail(log_path: Path, max_lines: int = 120) -> Dict[str, Any]:
    """Scan the tail of Open Pin's app.log for common pairing pitfalls without exposing full serials."""
    summary: Dict[str, Any] = {
        "log_exists": log_path.exists(),
        "other_app_key_detected": False,
        "missing_credentials_detected": False,
        "ble_device_seen": False,
    }
    if not log_path.exists():
        return summary
    try:
        lines = log_path.read_text(encoding="utf-8", errors="replace").splitlines()[-max_lines:]
    except Exception:
        return summary
    joined = "\n".join(lines)
    summary["ble_device_seen"] = "Scan found 1 Plaud device" in joined or "Scan found " in joined and "Scan found 0" not in joined
    summary["other_app_key_detected"] = (
        "Session blob isn't for any known app key" in joined
        or "paired with another app, such as Plaud's phone app" in joined
    )
    summary["missing_credentials_detected"] = "doesn't have the pairing credentials" in joined
    return summary


def cmd_install(args: argparse.Namespace) -> int:
    if sys.platform != "darwin":
        print("Error: native URL-scheme handler installation requires macOS.", file=sys.stderr)
        return 1
    if not shutil.which("swiftc"):
        print("Error: /usr/bin/swiftc not found. Run `xcode-select --install` first.", file=sys.stderr)
        return 1

    app_dir = resolve_bridge_app_dir()
    macos_dir = app_dir / "Contents" / "MacOS"
    macos_dir.mkdir(parents=True, exist_ok=True)

    info_plist = INFO_PLIST_TEMPLATE.replace("__BUNDLE_ID__", BRIDGE_BUNDLE_ID)
    (app_dir / "Contents" / "Info.plist").write_text(info_plist, encoding="utf-8")

    py_bin = sys.executable or "/usr/bin/python3"
    script_path = str(Path(__file__).resolve())
    swift_src = SWIFT_HANDLER_SOURCE.replace("__PYTHON_BIN__", py_bin).replace("__SCRIPT_PATH__", script_path)

    with tempfile.NamedTemporaryFile("w", suffix=".swift", delete=False, encoding="utf-8") as tf:
        tf.write(swift_src)
        swift_file = Path(tf.name)

    try:
        arch = os.uname().machine
        target = f"{arch}-apple-macos13.0"
        subprocess.run(
            ["/usr/bin/swiftc", "-target", target, "-O", str(swift_file), "-o", str(macos_dir / "OpenPinCNBridge")],
            check=True,
        )
    finally:
        swift_file.unlink(missing_ok=True)

    subprocess.run(["/usr/bin/codesign", "--force", "--deep", "--sign", "-", str(app_dir)], check=True)

    if Path(LSREGISTER_BIN).exists():
        for stale in (Path("/Applications/Plaud.cn.app"), Path.home() / ".Trash" / "Plaud.cn.app"):
            if stale.exists() and args.claim_scheme:
                subprocess.run([LSREGISTER_BIN, "-u", str(stale)], capture_output=True)
        subprocess.run([LSREGISTER_BIN, "-f", "-R", "-trusted", str(app_dir)], check=True)

    subprocess.run(
        [
            "/usr/bin/swift",
            "-e",
            (
                "import Foundation\nimport CoreServices\n"
                f'let s = LSSetDefaultHandlerForURLScheme("plaud-cn" as CFString, "{BRIDGE_BUNDLE_ID}" as CFString)\n'
                'if s != 0 { fputs("Warning: LSSetDefaultHandlerForURLScheme returned \\(s)\\n", stderr) }\n'
            ),
        ],
        check=False,
    )

    data_dir = resolve_openpin_data_dir(args.data_dir)
    selftest_marker = data_dir / ".cn_bridge_ping"
    selftest_marker.unlink(missing_ok=True)
    subprocess.run(["/usr/bin/open", "-g", "PLAUD-CN://ping"], capture_output=True)
    for _ in range(15):
        if selftest_marker.exists():
            break
        time.sleep(0.2)
    verified = selftest_marker.exists()
    selftest_marker.unlink(missing_ok=True)

    print(
        json.dumps(
            {
                "installed": True,
                "bridge_app": str(app_dir),
                "url_scheme": "plaud-cn://",
                "self_test_passed": verified,
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    return 0 if verified else 1


def cmd_login(args: argparse.Namespace) -> int:
    data_dir = resolve_openpin_data_dir(args.data_dir)
    data_dir.mkdir(parents=True, exist_ok=True)

    if args.code:
        code, duuid = parse_callback_input(args.code)
        if not code or code == "__PING__":
            print("Error: invalid auth_code or callback URL.", file=sys.stderr)
            return 1
        res = exchange_and_save_login(code, data_dir=data_dir, region=args.region, explicit_desktop_uuid=duuid)
        print(json.dumps(res, ensure_ascii=False, indent=2))
        return 0 if res.get("status") == "ok" else 1

    if args.region == "cn" and not resolve_bridge_app_dir().exists() and sys.platform == "darwin":
        print("Installing plaud-cn:// URL handler first...")
        install_ns = argparse.Namespace(data_dir=args.data_dir, claim_scheme=True)
        cmd_install(install_ns)

    v2_cfg_path = data_dir / ".plaud_v2_config.json"
    v2_cfg = load_json_dict(v2_cfg_path)
    desktop_uuid = str(uuid.uuid4())
    v2_cfg["plaud_login_desktop_uuid"] = desktop_uuid
    v2_cfg["plaud_login_started_at"] = time.time()
    atomic_write_json_0600(v2_cfg_path, v2_cfg)

    url = build_launch_desktop_url(args.region, desktop_uuid)
    print(f"Opening {REGION_CONFIG[args.region]['label']} sign-in page:\n  {url}")
    if sys.platform == "darwin" and not args.no_open:
        subprocess.run(["/usr/bin/open", url], check=False)
    print(
        "\nNext step:\n"
        "  1. Sign in on the browser page and click '启动 Plaud 桌面端' (or 'Launch Plaud Desktop').\n"
        "  2. Open Pin will automatically receive your credentials and restart signed in.\n"
        "  3. Click Scan / Connect in Open Pin to pair your NotePin / NotePin S into macOS Keychain."
    )
    return 0


def cmd_handle_url(args: argparse.Namespace) -> int:
    raw_url = (args.url or os.environ.get("OPENPIN_CALLBACK_URL") or "").strip()
    if not raw_url:
        return 1
    data_dir = resolve_openpin_data_dir(args.data_dir)
    code, duuid = parse_callback_input(raw_url)
    if code == "__PING__":
        marker = data_dir / ".cn_bridge_ping"
        marker.parent.mkdir(parents=True, exist_ok=True)
        marker.write_text(dt.datetime.now().isoformat(timespec="seconds") + "\n", encoding="utf-8")
        return 0
    if not code:
        notify_macos("Open Pin 登录未获取到授权码", "请刷新浏览器登录页后再点一次「启动 Plaud 桌面端」。")
        return 1

    res = exchange_and_save_login(code, data_dir=data_dir, region="cn", explicit_desktop_uuid=duuid)
    if res.get("status") == "ok":
        notify_macos("Open Pin 国行账号已登录成功", "窗口已自动重启，现在可直接点击 Connect 配对 NotePin S。")
        return 0
    notify_macos("Open Pin 授权码无效或已过期", f"{res.get('reason')}。请刷新网页再试一次。")
    return 1


def cmd_prepare_rebind(args: argparse.Namespace) -> int:
    """Clear cached pairing tokens (config + Keychain backup) after unbinding a NotePin
    from the phone app so Open Pin's next Connect call performs a clean cloud bind + key exchange."""
    data_dir = resolve_openpin_data_dir(args.data_dir)
    v2_cfg_path = data_dir / ".plaud_v2_config.json"
    v2_cfg = load_json_dict(v2_cfg_path)
    cleared_sns: List[str] = []
    for field in ("device_bind_tokens", "device_sn_signatures"):
        fmap = v2_cfg.get(field)
        if isinstance(fmap, dict):
            for sn in list(fmap.keys()):
                if not args.serial_last4 or sn.upper().endswith(args.serial_last4.upper()):
                    fmap.pop(sn, None)
                    if sn not in cleared_sns:
                        cleared_sns.append(sn)
    if cleared_sns:
        atomic_write_json_0600(v2_cfg_path, v2_cfg)

    if sys.platform == "darwin" and Path("/usr/bin/security").exists() and args.clear_keychain:
        for sn in cleared_sns:
            subprocess.run(
                ["/usr/bin/security", "delete-generic-password", "-s", "Plaud V2 pairing", "-a", sn],
                capture_output=True,
            )

    if args.restart and sys.platform == "darwin":
        subprocess.run(["/usr/bin/pkill", "-TERM", "-x", "plaud-v2"], capture_output=True)
        time.sleep(1.0)
        openpin_app = resolve_openpin_app_path()
        if openpin_app:
            subprocess.run(["/usr/bin/open", str(openpin_app)], capture_output=True)

    print(
        json.dumps(
            {
                "status": "ok",
                "cleared_serial_tails": [s[-4:] for s in cleared_sns],
                "hint": "Unbind the NotePin in the phone Plaud app while connected via Bluetooth, turn off phone Bluetooth, then click Connect in Open Pin.",
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    return 0


def cmd_doctor(args: argparse.Namespace) -> int:
    data_dir = resolve_openpin_data_dir(args.data_dir)
    v2_cfg = load_json_dict(data_dir / ".plaud_v2_config.json")
    cloud_cfg = load_json_dict(data_dir / ".plaud_config.json")
    log_path = Path.home() / "Library" / "Logs" / "Plaud V2" / "app.log"
    log_diag = inspect_app_log_tail(log_path)

    openpin_app = resolve_openpin_app_path()
    bridge_app = resolve_bridge_app_dir()
    plaud_cn_running = (
        subprocess.run(["/usr/bin/pgrep", "-f", "Plaud.cn.app"], capture_output=True).returncode == 0
        if sys.platform == "darwin"
        else False
    )
    plaud_cn_in_trash = (Path.home() / ".Trash" / "Plaud.cn.app").exists()

    sn_sigs = list((v2_cfg.get("device_sn_signatures") or {}).keys())
    bind_toks = list((v2_cfg.get("device_bind_tokens") or {}).keys())

    advice: List[str] = []
    if not openpin_app:
        advice.append("Install Open Pin.app in /Applications from https://github.com/Obednal97/OpenPin/releases.")
    if not bridge_app.exists():
        advice.append("Run `python3 openpin_cn_bridge.py install` to register the plaud-cn:// OAuth callback bridge.")
    if plaud_cn_running:
        advice.append("Quit the official Plaud.cn desktop app so it does not hold the BLE link or plaud-cn:// scheme.")
    if not cloud_cfg.get("token") and not sn_sigs:
        advice.append("Run `python3 openpin_cn_bridge.py login --region cn` to sign in on web.plaud.cn once.")
    if log_diag["other_app_key_detected"]:
        advice.append(
            "Hardware public-key conflict (`other_app_key`): your NotePin cached the phone Plaud app's public key. "
            "Open the phone Plaud app -> unbind/remove this NotePin -> close the phone app & turn off phone Bluetooth -> "
            "run `python3 openpin_cn_bridge.py prepare-rebind --restart` -> click Scan & Connect in Open Pin."
        )

    report = {
        "openpin_installed": bool(openpin_app),
        "openpin_path": str(openpin_app) if openpin_app else None,
        "bridge_installed": bridge_app.exists(),
        "cloud_signed_in": bool(cloud_cfg.get("token")),
        "api_domain": cloud_cfg.get("api_domain"),
        "saved_sn_signature_tails": [s[-4:] for s in sn_sigs],
        "saved_bind_token_tails": [s[-4:] for s in bind_toks],
        "official_plaud_cn_running": plaud_cn_running,
        "official_plaud_cn_in_trash": plaud_cn_in_trash,
        "recent_log_diagnosis": log_diag,
        "recommended_actions": advice or ["Ready: click Scan / Connect in Open Pin to sync recordings locally."],
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


def cmd_uninstall(args: argparse.Namespace) -> int:
    app_dir = resolve_bridge_app_dir()
    if app_dir.exists():
        if Path(LSREGISTER_BIN).exists():
            subprocess.run([LSREGISTER_BIN, "-u", str(app_dir)], capture_output=True)
        shutil.rmtree(app_dir)
    print(json.dumps({"uninstalled": True, "removed_path": str(app_dir)}, ensure_ascii=False, indent=2))
    return 0


def build_parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(
        prog="openpin-cn-bridge",
        description="Universal China Mainland (plaud.cn / PLAUD-CN://) & multi-region sign-in helper for Open Pin on macOS",
    )
    ap.add_argument("--data-dir", default=None, help="Override Open Pin data directory (default: ~/Library/Application Support/Plaud V2)")
    sub = ap.add_subparsers(dest="command", required=True)

    p_inst = sub.add_parser("install", help="Compile & register the native macOS plaud-cn:// OAuth callback handler")
    p_inst.add_argument("--no-claim-scheme", dest="claim_scheme", action="store_false", default=True)
    p_inst.set_defaults(func=cmd_install)

    p_login = sub.add_parser("login", help="Start regional Plaud web sign-in (default: China Mainland web.plaud.cn)")
    p_login.add_argument("--region", choices=["cn", "global", "eu"], default="cn")
    p_login.add_argument("--code", default=None, help="Directly exchange a pasted auth_code or plaud-cn:// callback URL")
    p_login.add_argument("--no-open", action="store_true", help="Print the login URL without opening a browser")
    p_login.set_defaults(func=cmd_login)

    p_url = sub.add_parser("handle-url", help="Internal callback invoked by OpenPinCNBridge.app on plaud-cn:// URLs")
    p_url.add_argument("--url", default=None)
    p_url.set_defaults(func=cmd_handle_url)

    p_rebind = sub.add_parser("prepare-rebind", help="Clear cached pairing tokens after unbinding NotePin from phone Plaud app")
    p_rebind.add_argument("--serial-last4", default=None, help="Optional last 4 hex chars of device serial")
    p_rebind.add_argument("--no-keychain", dest="clear_keychain", action="store_false", default=True)
    p_rebind.add_argument("--restart", action="store_true", help="Restart Open Pin.app after clearing cached tokens")
    p_rebind.set_defaults(func=cmd_prepare_rebind)

    p_doc = sub.add_parser("doctor", help="Diagnose Open Pin China sign-in, URL-scheme conflicts, and BLE pairing blockers")
    p_doc.set_defaults(func=cmd_doctor)

    p_un = sub.add_parser("uninstall", help="Remove OpenPinCNBridge.app once native support lands upstream in Open Pin")
    p_un.set_defaults(func=cmd_uninstall)
    return ap


def main(argv: Optional[List[str]] = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    return int(args.func(args))


if __name__ == "__main__":
    raise SystemExit(main())
