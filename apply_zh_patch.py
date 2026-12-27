#!/usr/bin/env python3
"""
Apply full Simplified Chinese (zh-CN / English live toggle) UI localization + native China Mainland
(web.plaud.cn / PLAUD-CN:// / api.plaud.cn) support to an OpenPin source checkout before building.

Usage:
    python3 apply_zh_patch.py /path/to/OpenPin
"""
from __future__ import annotations

import argparse
import shutil
from pathlib import Path


def patch_file_once(path: Path, marker: str, target: str, replacement: str) -> bool:
    text = path.read_text(encoding="utf-8")
    if marker in text:
        return False
    if target not in text:
        raise RuntimeError(f"Expected target snippet not found in {path}")
    path.write_text(text.replace(target, replacement, 1), encoding="utf-8")
    return True


def apply_patch(repo_dir: Path) -> None:
    here = Path(__file__).resolve().parent
    src_i18n = here / "i18n" / "i18n-zh.js"
    dst_i18n = repo_dir / "app" / "ui" / "i18n-zh.js"
    shutil.copy2(src_i18n, dst_i18n)

    # 1. index.html: language toggle, region selector, script tag
    index_html = repo_dir / "app" / "index.html"
    patch_file_once(
        index_html,
        'id="cloud-region-select"',
        '            <div id="cloud-logged-out">\n              <button id="cloud-login-browser-btn"',
        (
            '            <div id="cloud-logged-out">\n'
            '              <div class="mb-2">\n'
            '                <label class="settings-label" for="cloud-region-select">Account region</label>\n'
            '                <select id="cloud-region-select" class="settings-select">\n'
            '                  <option value="cn">China Mainland (web.plaud.cn)</option>\n'
            '                  <option value="global">Global / US (web.plaud.ai)</option>\n'
            '                  <option value="eu">Europe (api-euc1.plaud.ai)</option>\n'
            '                </select>\n'
            '              </div>\n'
            '              <button id="cloud-login-browser-btn"'
        ),
    )
    patch_file_once(
        index_html,
        'id="ui-lang-setting"',
        '      <div class="settings-tab-content" data-tab="general" role="tabpanel">\n        <div class="settings-section">\n          <h3>System</h3>',
        (
            '      <div class="settings-tab-content" data-tab="general" role="tabpanel">\n'
            '        <div class="settings-section">\n'
            '          <h3>Interface language</h3>\n'
            '          <div class="segmented" id="ui-lang-setting" role="radiogroup" aria-label="Interface language">\n'
            '            <button class="storage-mode-btn active" data-ui-lang="zh" role="radio" aria-checked="true">简体中文</button>\n'
            '            <button class="storage-mode-btn" data-ui-lang="en" role="radio" aria-checked="false">English</button>\n'
            '          </div>\n'
            '        </div>\n'
            '        <div class="settings-section">\n'
            '          <h3>System</h3>'
        ),
    )
    patch_file_once(
        index_html,
        'ui/i18n-zh.js',
        '  <script src="ui/coaching-progress.js"></script>\n  <script src="renderer.js"></script>',
        '  <script src="ui/coaching-progress.js"></script>\n  <script src="ui/i18n-zh.js"></script>\n  <script src="renderer.js"></script>',
    )

    # 2. deep_link.rs & tauri.conf.json: accept plaud-cn://
    deep_link = repo_dir / "src-tauri" / "src" / "deep_link.rs"
    patch_file_once(
        deep_link,
        "plaud-cn",
        '    if !url.scheme().eq_ignore_ascii_case("plaud") {\n        return None;\n    }',
        '    if !url.scheme().eq_ignore_ascii_case("plaud")\n        && !url.scheme().eq_ignore_ascii_case("plaud-cn")\n    {\n        return None;\n    }',
    )
    tauri_conf = repo_dir / "src-tauri" / "tauri.conf.json"
    patch_file_once(
        tauri_conf,
        '"plaud-cn"',
        '"schemes": ["plaud"]',
        '"schemes": ["plaud", "plaud-cn"]',
    )


def main() -> int:
    ap = argparse.ArgumentParser(description="Apply Simplified Chinese UI & native China region support to OpenPin source")
    ap.add_argument("openpin_repo", help="Path to cloned Obednal97/OpenPin repository")
    args = ap.parse_args()
    repo = Path(args.openpin_repo).expanduser().resolve()
    apply_patch(repo)
    print(f"Applied Simplified Chinese UI + plaud-cn:// patches to {repo}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
