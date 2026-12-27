import json
import tempfile
import unittest
from pathlib import Path

import openpin_cn_bridge as bridge


class TestOpenPinCNBridge(unittest.TestCase):
    def test_build_launch_desktop_url_regions(self) -> None:
        u_cn = bridge.build_launch_desktop_url("cn", "1111-2222")
        self.assertEqual(u_cn, "https://web.plaud.cn/launch-desktop?from=desktop&desktop_uuid=1111-2222")
        u_eu = bridge.build_launch_desktop_url("eu", "1111-2222")
        self.assertEqual(u_eu, "https://web.plaud.ai/launch-desktop?from=desktop&desktop_uuid=1111-2222")

    def test_parse_callback_input_plaud_cn_scheme(self) -> None:
        code, duuid = bridge.parse_callback_input(
            "PLAUD-CN://login?auth_code=abc123%3A%3AdGVzdA%3D%3D&auto=0&desktop_uuid=uuid-9"
        )
        self.assertEqual(code, "abc123::dGVzdA==")
        self.assertEqual(duuid, "uuid-9")

    def test_parse_callback_ping(self) -> None:
        code, _ = bridge.parse_callback_input("PLAUD-CN://ping")
        self.assertEqual(code, "__PING__")

    def test_extract_plaud_cookies_keeps_last_non_empty(self) -> None:
        headers = [
            "pld_ut=; Max-Age=0; Path=/",
            "pld_ut=real_user_token_jwt; Path=/; HttpOnly",
            "pld_urt=real_refresh_token; Path=/; HttpOnly",
        ]
        cookies = bridge.extract_plaud_cookies(headers)
        self.assertEqual(cookies["pld_ut"], "real_user_token_jwt")
        self.assertEqual(cookies["pld_urt"], "real_refresh_token")

    def test_inspect_app_log_detects_other_app_key(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            log_p = Path(td) / "app.log"
            log_p.write_text(
                "INFO python: [BLE] Scan found 1 Plaud device(s)\n"
                "WARNING:root:[BLE] Session blob isn't for any known app key (cached key: True)\n",
                encoding="utf-8",
            )
            diag = bridge.inspect_app_log_tail(log_p)
            self.assertTrue(diag["ble_device_seen"])
            self.assertTrue(diag["other_app_key_detected"])

    def test_prepare_rebind_clears_selected_serial(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            cfg = Path(td) / ".plaud_v2_config.json"
            bridge.atomic_write_json_0600(
                cfg,
                {
                    "auto_sync": True,
                    "device_sn_signatures": {"8820000000001234": "sigA"},
                    "device_bind_tokens": {"8820000000001234": "tokA", "8820000000009999": "tokB"},
                },
            )
            rc = bridge.main(["--data-dir", td, "prepare-rebind", "--serial-last4", "1234", "--no-keychain"])
            self.assertEqual(rc, 0)
            after = json.loads(cfg.read_text(encoding="utf-8"))
            self.assertNotIn("8820000000001234", after["device_bind_tokens"])
            self.assertIn("8820000000009999", after["device_bind_tokens"])
            self.assertNotIn("8820000000001234", after["device_sn_signatures"])


if __name__ == "__main__":
    unittest.main()
