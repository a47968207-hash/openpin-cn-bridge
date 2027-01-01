# openpin-cn-bridge

让国行 **Plaud NotePin / NotePin S** 用户在 macOS 上无需改动 [`Open Pin.app`](https://github.com/Obednal97/OpenPin) 一行代码，即可一次性完成国行 `plaud.cn` 账号认证、拉取设备蓝牙握手密钥存入 Mac 系统钥匙串，从此在本地离线直连同步录音。

Enable **China Mainland (`web.plaud.cn` / `PLAUD-CN://` / `api.plaud.cn`)** and multi-region sign-in & BLE pairing diagnostics for [**Open Pin**](https://github.com/Obednal97/OpenPin) on macOS without modifying `Open Pin.app`'s notarized app bundle.

![openpin-cn-bridge preview](assets/bridge-preview.svg)

## 3 行命令极速上手 / Quick Start

前置条件：macOS 13+（已装 [`Open Pin.app`](https://github.com/Obednal97/OpenPin/releases) 与系统自带 Command Line Tools `swiftc` / `python3`，无需安装任何第三方 Python 依赖）。

```bash
git clone https://github.com/a47968207-hash/openpin-cn-bridge.git
cd openpin-cn-bridge
python3 openpin_cn_bridge.py login --region cn
```

1. 命令会自动注册本机 `PLAUD-CN://` 协议桥接器（`< 100 KB`，平时常驻内存 `0 MB`）并在浏览器打开国行 `https://web.plaud.cn/launch-desktop` 授权页；
2. 在网页点击 **「启动 Plaud 桌面端」**，`Open Pin.app` 会自动重启并已完成国行 `api.plaud.cn` 登录；
3. 在 `Open Pin` 中点击 **`Scan` / `Connect`** 连接你的 `NotePin` / `NotePin S`：硬件签名密钥会自动备份进 macOS 系统钥匙串，**配好这一次后即使退出账号或断网也能长期离线同步录音**。

---

## 为什么国行设备直连 `Open Pin` 会卡住？（以及本工具如何解决）

[`Open Pin`](https://github.com/Obednal97/OpenPin) 是目前 macOS 上极好用的开源 Plaud 蓝牙/Wi-Fi 本地同步客户端，但国行 `plaud.cn` 账号与国行 `NotePin S` 首次配对时会撞上 4 个客观断点：

| 首次配对真实卡点 | 原生 `Open Pin` (v2.12.3) 现状 | `openpin-cn-bridge` 的零侵入解法 |
| :--- | :--- | :--- |
| **1. 登录网页跳错国际服** | `PLAUD_WEB_HOST` 固定指向 `https://web.plaud.ai`，国行手机号/邮箱账号无法登录 | `login --region cn` 直接生成会话 `desktop_uuid` 并拉起国行 `https://web.plaud.cn/launch-desktop` |
| **2. 点击「启动桌面端」无响应** | 国行网页发出的是 `PLAUD-CN://login?auth_code=...`，而 `Open Pin.app` 仅注册了 `plaud://`（且废纸篓里的旧官方客户端还会劫持 `plaud-cn://`） | 编译极轻量原生 Swift 回调桥接器接管 `plaud-cn://`，自动清理废纸篓残留占用 |
| **3. 换取 Token 区服落入 `eu`** | 未提前切区服时默认请求 `api-euc1.plaud.ai`，导致国行一次性 `auth_code` 校验失败 | 直接向 `https://api.plaud.cn/auth/access-token-auth-code` 换取凭证（自动跟随 `-302` 区服跳转并保留 `pld_ut` / `pld_urt` 刷新 Cookie），写入 `Open Pin` 标准配置 |
| **4. 手机 App 先绑过导致 `other_app_key` 拒连** | 国行手机端 Plaud App 首次绑定会把手机端专属加密公钥写死在胶囊芯片缓存里，`Open Pin` 蓝牙握手时无法解密会话包 | `doctor` 自动扫描日志定位该冲突，配合 `prepare-rebind` 在手机端解绑后一键重绑上云并写入 Mac 本地公钥 |

---

## 高频排障与日常命令速查

| 你遇到的场景 | 执行命令 |
| :--- | :--- |
| **国行账号一键网页授权登录 `Open Pin`** | `python3 openpin_cn_bridge.py login --region cn` |
| **国际服 / 欧服账号指定区服登录** | `python3 openpin_cn_bridge.py login --region global`（或 `eu`） |
| **排查为什么搜不到蓝牙或一直提示配对失败** | `python3 openpin_cn_bridge.py doctor` |
| **手机 Plaud App 先绑过设备，提示 `paired with another app`** | ① 先在**手机 Plaud App 内点「解绑设备」**并**关闭手机蓝牙** → ② 运行 `python3 openpin_cn_bridge.py prepare-rebind --restart` → ③ 在 `Open Pin` 点 `Connect` |
| **未来 `Open Pin` 官方原生合并国行支持后卸载本桥接器** | `python3 openpin_cn_bridge.py uninstall` |
| **为 `OpenPin` 源码一键打上全界面简体中文 + 原生国行区服补丁** | `python3 apply_zh_patch.py /path/to/OpenPin` |

### 全界面简体中文与中英实时切换补丁 (`i18n/i18n-zh.js`)
仓库内置了覆盖 `Open Pin` 全界面（主视图、设备实时状态与 Apple「查找」开关、音频裁剪器、五大设置标签页、蓝牙连接自检排障向导、动态 Toast 提示）的简体中文语言包 [`i18n/i18n-zh.js`](i18n/i18n-zh.js)，并在「设置 → 通用设置 → 界面显示语言」中提供 **简体中文 / English** 免重启实时切换，同时在「账号与存储」中内置国行 `web.plaud.cn` / 国际服 `web.plaud.ai` 区服切换下拉框。

### 特别提醒：手机官方 App 与 `Open Pin` 的硬件公钥互斥机制
`NotePin S` 同一时刻只保存**最后一次配对客户端写入的加密公钥**，且蓝牙同一时刻只响应一个主机：
- 如果你的新硬件刚拆封**先用手机国行 Plaud App 绑过**，胶囊芯片里缓存的是手机端公钥，`Open Pin` 连接时会出现 `This NotePin is paired with another app`。
- **30 秒解决步骤**：趁手机连着胶囊时（若有重要录音先同步完），在**手机 Plaud App 设备设置里点一次「解绑设备」**（让芯片清空旧公钥），随后**划掉手机 App 并暂时关掉手机蓝牙**，在 Mac 运行 `python3 openpin_cn_bridge.py prepare-rebind --restart` 后于 `Open Pin` 点 `Connect` 即可一次连上。

---

## 技术实现与隐私安全边界

```mermaid
flowchart LR
    A["Browser: web.plaud.cn/launch-desktop"] -->|"PLAUD-CN://login?auth_code=..."| B["~/Applications/OpenPinCNBridge.app"]
    B -->|"OPENPIN_CALLBACK_URL (env, not argv)"| C["openpin_cn_bridge.py handle-url"]
    C -->|"POST /auth/access-token-auth-code"| D["https://api.plaud.cn"]
    C -->|"0600 atomic write .plaud_config.json"| E["Open Pin.app (unmodified & notarized)"]
    E -->|"One-time /device/bind + /device/sn-sign"| F["macOS Keychain (Permanent Offline BLE/Wi-Fi Sync)"]
```

- **零二进制篡改**：不修改 `/Applications/Open Pin.app` 内任何文件，不破坏开发者签名、公证状态与系统蓝牙权限。
- **零第三方依赖、零后台常驻**：纯 Python 标准库 + 45 行原生 `AppKit` Swift URL 处理器；仅在点击网页登录按钮的 1 秒内唤醒执行，结束后立即退出。
- **本地凭据安全**：回调 URL 通过进程环境变量传递（绝不出现在 `ps` 命令行参数中），生成的 `.plaud_config.json` 严格锁定 `0600` 仅本人可读权限，`doctor` 诊断输出自动脱敏序列号（仅保留末 4 位）。

### 运行单元测试

```bash
python3 -m unittest discover -s tests -v
```

---

## 进阶配套方案：直连转写与 Obsidian 语音记忆库（[voice-memory](https://github.com/a47968207-hash/voice-memory)）

完成首次国行配对、把硬件签名密钥存入 macOS 系统钥匙串后，如果你希望在 Apple Silicon Mac 本地离线完成**高准确度中文语音识别（`Qwen3-ASR-1.7B`）、说话人分离与声纹识别（`3D-Speaker CAM++`）、保留完整思考推导过程并同步至 Obsidian 双层知识库**，可以直接使用同作者开源的 **[voice-memory](https://github.com/a47968207-hash/voice-memory)**（已内置 `NotePin S` 蓝牙自动收音与 iPhone 语音备忘录双端汇总能力，无需同时常驻两个客户端）。

- 更多配套工具（立项前竞品排雷 [idea-landscape](https://github.com/a47968207-hash/idea-landscape) · 方案跨模型核查 [gpt-review](https://github.com/a47968207-hash/gpt-review)）：见作者主页 **[a47968207-hash](https://github.com/a47968207-hash)**。

## License

[MIT](LICENSE)
