/**
 * Open Pin — Full Simplified Chinese (zh-CN) Localization & Live Language Switcher
 *
 * Covers:
 * 1. All static markup in index.html (header, modals, empty state, audio player, crop editor,
 *    action bar, all 5 Settings tabs, Coaching progress drawer).
 * 2. All dynamic UI renders across renderer.js, settings.js, recordings.js, transcript.js,
 *    troubleshoot.js, setup.js, people.js, coaching.js, coaching-progress.js, mcp-settings.js,
 *    and health-gate.js via WeakMap-backed TextNode & attribute translation + MutationObserver.
 * 3. Dynamic interpolated messages & toast() notifications via ordered regex patterns.
 * 4. Non-destructive live switching between 简体中文 ('zh') and English ('en') in Settings › General.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'openpin_ui_lang';

  function detectDefaultLang() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'zh' || saved === 'en') return saved;
    const nav = (navigator.language || 'zh-CN').toLowerCase();
    return nav.startsWith('zh') ? 'zh' : 'zh';
  }

  let currentLang = detectDefaultLang();

  // Exact string dictionary (trimmed English -> idiomatic macOS Simplified Chinese)
  const EXACT = {
    // Header & Global Status
    'Disconnected': '未连接',
    'Connected': '已连接',
    'Connected!': '连接成功！',
    'Connecting': '正在连接',
    'Connecting...': '正在连接…',
    'Connecting…': '正在连接…',
    'Scanning...': '正在扫描…',
    'Scanning…': '正在扫描…',
    'Scanning for Plaud NotePin S...': '正在扫描附近的 Plaud NotePin S…',
    'Looking for nearby Plaud devices...': '正在搜索附近的 Plaud 设备…',
    'Looking for nearby devices': '正在搜索附近的设备',
    'Looking for devices': '正在搜索设备',
    'Looking for your NotePin and connecting': '正在搜索并连接你的 NotePin',
    'Preparing...': '正在准备…',
    'Preparing device...': '正在准备设备…',
    'Establishing secure connection...': '正在建立加密蓝牙连接…',
    'Discovering recordings...': '正在读取设备录音列表…',
    'Downloading recordings...': '正在下载录音文件…',
    'Syncing recordings...': '正在同步录音…',
    'Syncing recordings from device...': '正在从录音设备同步文件…',
    'Enabling device hotspot...': '正在开启设备 Wi-Fi 快传热点…',
    'Connecting to device hotspot...': '正在连接设备 Wi-Fi 热点…',
    'Stopping Bluetooth transfer...': '正在暂停蓝牙传输并切换通道…',
    'Restoring internet...': '正在恢复 Mac 原有网络连接…',
    'Sync complete': '同步完成',
    'Device reconnected': '设备已重新连接',
    'Report a bug': '反馈问题',
    'Report a bug…': '反馈问题…',
    'Toggle theme': '切换外观主题',
    'Coaching progress': '表达复盘进展',
    'Settings': '设置',
    'Close': '关闭',
    'Close settings': '关闭设置',
    'Close progress': '关闭进展面板',
    'Cancel': '取消',
    'Done': '完成',
    'Save': '保存',
    'Saved': '已保存',
    'Saving...': '正在保存…',
    'Add': '添加',
    'Set': '设置',
    'Create': '新建',
    'Change': '更改',
    'Reset': '重置',
    'Remove': '移除',
    'Delete': '删除',
    'Edit': '编辑',
    'Clear': '清除',
    'Copy': '复制',
    'Copied!': '已复制！',
    'Export': '导出',
    'Restore': '恢复',
    'Retry': '重试',
    'Try again': '重试',
    'Try again.': '请重试。',
    'Stop': '停止',
    'Continue': '继续',
    'Get started': '开始使用',
    'Skip for now': '暂时跳过',
    'Active': '已启用',
    'Reconnect': '重新连接',

    // Bug Report Modal
    'Export saves a bug report to your Downloads folder: what you write below, app and Mac details, a few checks, and recent logs. Your home folder, user name, serial numbers, email addresses and tokens are removed. You can look inside before attaching it to a GitHub issue.':
      '导出功能会将诊断报告保存到你的「下载」文件夹，包含下方填写的描述、应用与系统环境及近期日志（你的个人目录名、序列号、邮箱与登录凭证均已自动脱敏剔除，提交 GitHub Issue 前可随时打开核查）。',
    'What did you expect to happen? (optional)': '你原本期望发生什么？（选填）',
    'Describe what you expected…': '请简述期望的正常表现…',
    'What actually happened? (optional)': '实际发生了什么问题？（选填）',
    'Describe what went wrong…': '请简述实际遇到的报错或异常…',
    'Steps to reproduce (optional)': '复现步骤（选填）',
    '1. Go to…\n2. Click on…\n3. See error…': '1. 打开…\n2. 点击…\n3. 出现提示…',
    'Saved to Downloads as': '已保存至「下载」文件夹：',
    'Look through it, then attach it to a new GitHub issue.': '你可以先打开检查内容，再作为附件上传到 GitHub Issue。',
    'Export bug report': '导出问题报告',
    'Export bug report…': '导出问题报告…',
    'Show in Finder': '在访达中显示',
    'Open GitHub issue': '打开 GitHub Issue 页面',

    // Wi-Fi Transfer Modal & Update Banner
    'Wi-Fi transfer': 'Wi-Fi 高速快传',
    'Start Wi-Fi transfer': '开启 Wi-Fi 快传',
    'Wi-Fi transfer complete': 'Wi-Fi 快传已完成',
    'Transfer complete': '传输完成',
    'Transfer complete: reconnect to Wi-Fi': '传输完成：请确认 Wi-Fi 已重连',
    'Transfer failed': '传输失败',
    'A new version is available': '发现新版本可用',
    'Restart to update': '重启以更新',
    'Dismiss': '忽略',

    // Main Content & Empty State
    'No recordings yet': '暂无本地录音',
    'Connect your Plaud NotePin S and sync recordings, or start a new recording from the device.':
      '连接你的 Plaud NotePin S 即可将录音离线同步至本机，或直接在设备上按键开始新录音。',
    'Connect your Plaud NotePin S to sync recordings.': '连接你的 Plaud NotePin S 以同步录音。',
    'Your device is connected. Sync recordings or start a new recording from the device.':
      '录音设备已连接！点击下方「同步录音」拉取新音频，或直接在硬件上开始录音。',
    'Select recordings': '批量选择录音',
    'Select all': '全选',
    'Transcribe selected': '转写所选录音',
    'Move selected': '移动所选录音',
    'Delete selected': '删除所选录音',
    'Show recordings with': '按说话人筛选录音',
    'Everyone': '全部说话人',
    'Untitled recording': '未命名录音',
    'Group Meeting': '多人会议',
    '1:1': '双人沟通',
    'Memo': '随手碎碎念',
    'Journal': '日常日记',
    'Interview': '访谈 / 面试',
    'Lecture': '讲座 / 课程',
    '+ New tag': '+ 新建标签',
    'Add tag': '添加标签',
    'Remove tag': '移除标签',

    // Transcript, Player & Audio Crop View
    'Back to recordings': '返回录音列表',
    'Add a title…': '点击添加录音标题…',
    'Crop audio': '裁剪音频片段',
    'Download audio': '导出本地音频文件',
    'Start': '起点',
    'End': '终点',
    'Preview': '试听选区',
    'Save crop': '保存裁剪',
    'Overwrite original': '覆盖原录音文件',
    'Replaces the original audio and removes its transcript': '替换原始音频并清空旧转写稿',
    'Save as new recording': '另存为一条新录音',
    'Audio cropped successfully': '音频裁剪成功',
    'Saved as new recording': '已另存为新录音',
    'Selection too short (min 1 second)': '所选片段过短（至少需 1 秒）',
    'Transcript': '逐字稿',
    'Summary': '内容摘要',
    'Coaching': '表达复盘',
    'Transcribe': '开始转写',
    'Transcribe this recording': '转写本条录音',
    'Re-transcribe': '重新转写',
    'Transcribing…': '正在转写…',
    'Transcribing now…': '正在转写…',
    'Transcription complete': '转写完成',
    'Write an AI summary': '生成 AI 摘要',
    'Re-summarise': '重新生成摘要',
    'Writing the summary…': '正在生成摘要…',
    'Summary generated': '摘要已生成',
    'Copy transcript': '复制逐字稿',
    'Copy summary': '复制摘要',
    'Copy to clipboard': '复制到剪贴板',
    'Transcript copied': '逐字稿已复制',
    'Summary copied': '摘要已复制',
    'Plain text (.txt)': '纯文本 (.txt)',
    'Markdown (.md)': 'Markdown 文档 (.md)',
    'JSON (.json)': '结构化数据 (.json)',
    'PDF (.pdf)': '打印 / 导出 PDF (.pdf)',
    'Push to Notion': '推送至 Notion',
    'Update in Notion': '更新至 Notion',
    'Open in Notion': '在 Notion 中打开',
    'Pushing to Notion...': '正在推送至 Notion…',
    'Pushed to Notion': '已推送至 Notion',
    'Pushed to Notion!': '已成功推送至 Notion！',
    'Updated in Notion': 'Notion 页面已更新',
    'Sending to Notion in the background': '正在后台推送到 Notion',
    'Move to Trash': '移到废纸篓',
    'Move to Trash and delete from Plaud Cloud': '移到废纸篓并同时从 Plaud 云端删除',
    'Move to…': '移动到…',
    'Re-download from device': '从硬件设备重新下载',
    'Re-download from device?': '确认从硬件重新下载？',
    'Replace from device': '用硬件原文件替换',
    'Restore previous copy': '恢复上一版备份',
    'Previous copy restored': '已恢复上一版文件',
    'Replace the transcript?': '确认覆盖现有逐字稿？',
    'Replace the transcript with a new transcription': '重新转写并覆盖当前逐字稿',
    'Waiting to be transcribed.': '等待转写。',
    'No local audio — sync to download it first': '本地尚无音频文件，请先连接设备同步下载',
    'No local audio yet — sync to re-download it first': '本地尚无音频，请先同步重新下载',
    'The audio isn’t on this Mac yet. Sync to download it, then transcribe it.': '该录音音频尚未下载到本机，请先同步设备后再转写。',
    'Matched by voice': '声纹自动匹配',
    'Matched by voice.': '已通过声纹自动匹配。',
    'Known by voice': '已录入声纹',
    'Not them': '不是此人',
    'This is me': '这是我本人',
    'Add new person': '新建联系人',
    'Remove this name': '清除该姓名标记',

    // Bottom Action Bar
    'Scan for device': '扫描设备',
    'Scan for devices': '扫描附近设备',
    'Sync recordings': '同步录音',
    'Sync now': '立即同步',
    'Switch to Wi-Fi': '切换 Wi-Fi 快传',
    'Switch to WiFi': '切换 Wi-Fi 快传',
    'Stop the Bluetooth transfer and continue over Wi-Fi (asks first; temporarily disconnects the internet)':
      '暂停蓝牙慢传并改用 Wi-Fi 热点高速传输（传输期间本机外网会短暂断开约 15 秒，完成后自动恢复）',
    'Disconnect': '断开连接',
    'Search…': '搜索录音标题或内容…',

    // Settings Tabs
    'Device': '录音设备',
    'Transcription & AI': '转写与 AI',
    'Automation': '自动化流程',
    'Accounts & storage': '账号与存储',
    'General': '通用设置',

    // Settings -> Device Tab
    'NotePin': 'NotePin 硬件连接',
    'Not connected. Scan for nearby Plaud devices to connect.': '当前未连接。请将设备放在 Mac 旁并点击下方按钮扫描连接。',
    'Troubleshoot connection': '连接故障自检与排障',
    'Disconnect keeps the pairing, so your NotePin reconnects next time.': '断开连接仍会保留配对密钥，下次唤醒设备即可直接重连。',
    'Transfer': '传输策略',
    'Prefer Wi-Fi for large transfers': '大体积录音优先使用 Wi-Fi 高速快传',
    'Delete recordings from the device after sync': '同步到本机后自动清理硬件内的原录音',
    'Wi-Fi is about 50 times faster than Bluetooth, but this Mac is offline for the transfer (about 15 seconds to reconnect afterwards). Without this, Open Pin asks each time.':
      'Wi-Fi 快传速度约为蓝牙的 50 倍，但传输期间 Mac 会短暂切到胶囊热点（传完约 15 秒自动切回原 Wi-Fi）。不勾选时每次大文件传输前会先弹窗询问。',
    'Advanced': '高级选项',
    'Device details': '硬件实时状态',
    'Connect your NotePin to see its storage, firmware and battery.': '连接 NotePin 后即可查看存储容量、固件版本、电量与 Apple「查找」开关。',
    'Storage': '机身存储',
    'Firmware': '固件版本',
    'Battery': '当前电量',
    'Status': '运行状态',
    'Idle': '待机中',
    'Recording': '正在录音',
    'Meeting': '会议模式',
    'Call': '通话模式',
    'Recording since': '本段开录时刻',
    'Find My': 'Apple「查找」(Find My) 防丢网络',
    'Find My is on': 'Apple「查找」防丢广播已开启',
    'Find My is off': 'Apple「查找」防丢广播已关闭',
    "The pin didn't keep that setting": '设备未保持该设置，请唤醒设备后再试',
    'Excellent': '极佳',
    'Good': '良好',
    'Fair': '一般',
    'Weak': '较弱',
    'Pairing backup': '硬件配对密钥备份',
    "Your NotePin only connects with two keys that Plaud's cloud issues for it. Open Pin also keeps a copy in your login Keychain, so the pairing survives a cleaner app deleting Open Pin's data. You can also export them to a file, for another Mac or as an extra backup.":
      'NotePin S 连接依赖首次绑定时下发的两把设备专属握手密钥。Open Pin 已自动将其永久备份至你的 macOS 系统登录钥匙串（即使清理应用缓存或断网也不会丢失配对）；你也可以导出备份文件供另一台 Mac 直接导入免登录直连。',
    'Export pairing…': '导出配对密钥…',
    'Import pairing…': '导入配对密钥…',
    'Export pairing': '导出配对密钥',
    'Import pairing': '导入配对密钥',
    'Import a pairing file…': '导入已有配对文件…',
    'Connect your NotePin to export its pairing.': '连接或完成配对后即可导出配对密钥文件。',
    'Erase and disconnect': '擦除硬件配对并解绑',
    'Erase & disconnect': '擦除配对并断开',
    'Click again to erase': '再次点击确认擦除配对',
    'Unpairs your NotePin so it can pair with another phone or computer. To use it here again, scan and pair it again.':
      '向硬件发送解绑擦除指令，使其可重新与手机或其他电脑配对；擦除后若需继续在本机使用，重新扫描连接即可。',
    'Device unpaired. It can now pair with another phone or computer.': '设备已擦除配对，现在可与手机或其他电脑重新绑定。',

    // Settings -> Transcription & AI Tab
    'Language': '录音语种',
    'The language spoken in your recordings, for transcripts and summaries.': '录音中主要使用的语言（用于语音转写与摘要生成）。',
    'Detect automatically': '自动检测语种',
    'Chinese': '中文（普通话）',
    'English': '英语 (English)',
    'Japanese': '日语',
    'Korean': '韩语',
    'French': '法语',
    'German': '德语',
    'Spanish': '西班牙语',
    'Italian': '意大利语',
    'Portuguese': '葡萄牙语',
    'Dutch': '荷兰语',
    'Arabic': '阿拉伯语',
    'Russian': '俄语',
    'Polish': '波兰语',
    'Swedish': '瑞典语',
    'Danish': '丹麦语',
    'Norwegian': '挪威语',
    'Finnish': '芬兰语',
    'English variant': '英语拼写习惯',
    'American English': '美式英语',
    'British English': '英式英语',
    'Affects spelling and phrasing in transcripts and summaries (e.g. colour or color, organisation or organization).':
      '仅影响英文转写与摘要的拼写习惯。',
    'Transcription': '语音转写引擎',
    'Speech to text': '语音转文字',
    'Turns your recordings into text. Local Whisper runs on your Mac (slow but free). Cloud providers are 10 to 50 times faster; Deepgram is the most accurate and labels speakers itself.':
      '将录音转为文字。本机离线 Whisper 在此 Mac 上免费运行；云端引擎速度约快 10～50 倍（Deepgram 可在转写同时区分说话人）；若配合外部本地语音流水线使用，保持自动转写关闭即可。',
    'Provider': '服务提供方',
    'Deepgram Nova-3 (recommended)': 'Deepgram Nova-3（云端）',
    'Groq Whisper Large v3': 'Groq Whisper Large v3（云端）',
    'OpenAI GPT-Transcribe': 'OpenAI GPT-Transcribe（云端）',
    'Local Whisper (on this Mac)': '本机离线 Whisper（运行于此 Mac）',
    'Speaker identification': '说话人区分',
    'Diarisation': '声纹分离',
    'Label who is speaking': '自动区分不同说话人',
    'Labels who is speaking (Speaker 1, Speaker 2…). Deepgram does this itself when it transcribes. With any other transcription provider, a speaker model runs on your Mac after transcription (no account needed).':
      '为不同发言人打上标签（说话人 1、说话人 2…）。使用本机或非 Deepgram 引擎时，转写后会在本地运行声纹分离模型（无需额外账号）。',
    'Hugging Face token (optional)': 'Hugging Face 访问令牌（选填）',
    "Not needed for normal use. It only lets the app fall back to pyannote when the built-in model can't run and pyannote.audio is installed. Accept the terms for":
      '日常使用无需填写。仅当内置分离模型不可用且你手动安装了 pyannote.audio 时作为备用回退。',
    'Paste token (hf_…)': '粘贴令牌 (hf_…)',
    'and': '与',
    'on huggingface.co first.': '两个模型的访问协议。',
    'Get your token from': '也可前往官网获取凭证：',
    'Webhook URL': 'Webhook 回调地址',
    'Plaud cloud sync interval': 'Plaud 云端同步频率',
    'Version …': '版本加载中…',
    'API key': 'API 密钥',
    'Paste API key': '粘贴 API 密钥',
    'Paste API key (gsk_...)': '粘贴 Groq API 密钥 (gsk_…)',
    'Paste API key (sk-...)': '粘贴 OpenAI API 密钥 (sk-…)',
    'Paste API key (sk-ant-...)': '粘贴 Anthropic API 密钥 (sk-ant-…)',
    'Paste API key (sk-or-...)': '粘贴 OpenRouter API 密钥 (sk-or-…)',
    'Get key': '获取密钥',
    'Get API key': '获取 API 密钥',
    'Remove key': '移除密钥',
    'Checking…': '正在校验…',
    'Checking the key…': '正在验证密钥有效性…',
    'Key works. Saving…': '密钥有效，正在保存…',
    'Invalid key': '密钥无效',
    'Download': '下载模型',
    'Downloaded': '已下载',
    'Selected': '当前使用',
    'Fast': '速度快',
    'Moderate': '速度适中',
    'Slower': '速度较慢',
    'Slowest': '速度最慢',
    'Good enough for clear speech': '适合清晰安静语音',
    'Good - recommended default': '均衡推荐默认项',
    'Very good - handles accents well': '准确度高，口音适应好',
    'Near-best (large-v3-turbo) - best speed/accuracy balance': '接近最佳 (large-v3-turbo)，速度与精度兼顾',
    'Best available (large-v3)': '最高精度 (large-v3)',
    'Install the voice model to recognise people.': '安装本地声纹模型后即可自动识别熟人声音。',
    'Install the voice model': '安装本地声纹模型',
    'Install voice model': '安装声纹模型',
    'Installing the voice model': '正在安装本地声纹模型…',
    'Learn from past recordings': '从历史已标名录音中学习声纹',
    'Set up your voice': '录入本人声纹',
    'Set up': '开始设置',
    'Not set up': '尚未设置',
    'Your voice is set up': '本人声纹已就绪',
    'Remove my voice': '移除本人声纹',
    'Replace my voice': '重新录入本人声纹',
    'Add your name': '填写你的姓名',
    'Rename': '重命名',
    'Merge': '合并说话人',
    'Merge into…': '合并至…',
    'Connected to Claude Desktop': '已接入 Claude Desktop',
    'Connected to Claude Code': '已接入 Claude Code',
    'Not connected': '未连接',
    'Needs updating': '需要更新配置',
    'Test': '测试推送',
    'Remove webhook': '删除回调',
    'Searching…': '正在搜索…',
    'No folders found': '未找到匹配的文件夹',
    'No new recordings.': '硬件内暂无未同步的新录音。',
    'Already syncing': '同步任务正在进行中',
    'Already syncing over Wi-Fi': 'Wi-Fi 快传正在进行中',
    'Your voice & coaching': '本人声纹与表达复盘教练',
    'After each conversation, Open Pin can coach you on how you came across: pace, how much you talked, how well you listened. To do that it needs to know which speaker is you, so it learns your voice. Your voice stays on this Mac.':
      '每次对话后，Open Pin 可分析你的语速、发言占比、倾听停顿与打断频率。首次使用需先选一段录音认领本人声纹，声纹数据仅保存在本机。',
    'Coach my conversations automatically': '自动对我的对话生成表达复盘',
    'Coach my conversations': '生成对话表达复盘',
    'Needs speaker labels': '需先开启说话人区分',
    'Include an AI review': '包含云端 AI 点评建议',
    'Sends the transcript to your AI provider for scores and tips. Off: only measured results, and nothing from coaching leaves your Mac.':
      '开启后会将转写文本发给所选 AI 服务生成评分与改进建议；关闭则仅计算纯本地声学统计指标，任何数据不出本机。',
    'People': '声纹联系人库',
    'Summarisation': '摘要生成引擎',
    'AI summary': '结构化总结',
    'Writes a structured summary with key points and action items. Cloud AI writes much richer, more detailed summaries than local processing.':
      '生成包含核心要点与行动项的结构化摘要；若你倾向保留一手完整录音与外部笔记工作流，可保持自动总结关闭。',
    'Anthropic Claude Sonnet (recommended)': 'Anthropic Claude Sonnet（推荐）',
    'OpenAI GPT-6.1 Sol': 'OpenAI GPT',
    'OpenRouter': 'OpenRouter 聚合接口',
    'Local (Ollama if running, else DistilBART)': '本机离线模型（优先本地 Ollama）',
    'Personalisation': '个人信息与专属热词库',
    'Helps the AI write summaries and transcripts that fit you. Saved as you type.': '帮助 AI 更准确地识别你的业务词汇与背景，输入后自动保存。',
    'Your name': '你的姓名',
    'e.g. John, John Doe, Johnny': '例如：你的姓名或常用称呼',
    'Used for your voice in transcripts. See People.': '用于在逐字稿中标记你的本人发言。',
    'Job': '岗位角色',
    'e.g. Product manager, software engineer': '例如：AI 产品经理、研发工程师',
    'Industry': '所在行业',
    'e.g. Technology, healthcare, finance': '例如：企业软件、人工智能、互联网',
    'Seniority': '职级阶段',
    'Not set': '未设置',
    'Individual contributor': '一线专业贡献者 (IC)',
    'Team lead': '团队负责人 (TL)',
    'Manager': '经理',
    'Director': '总监',
    'VP': '副总裁 (VP)',
    'C-level or founder': '高管 / 创始人',
    'What you record': '常录场景',
    'e.g. Meeting notes, interviews, brainstorming': '例如：产品评审会、日常路上思考碎碎念、技术分享',
    'Custom instructions': '自定义总结指令',
    'Anything about how summaries should be written, what to focus on, etc.': '如有特殊总结格式或关注重点可在此补充…',
    'Custom vocabulary': '专属术语与热词表',
    'Company names, product names, technical terms or web addresses that should be transcribed exactly.':
      '输入专有名词、产品名或技术缩写，提升转写准确度。',
    'Add a word or phrase…': '输入专业术语或短语…',
    'Add a word or phrase': '输入专业术语或短语',
    'Other saved keys': '其他已保存的 API 密钥',
    "Keys for providers you aren't using right now. Choose a provider above to use its key.":
      '当前未选中的其他服务商密钥；在上方切换服务商即可直接启用。',

    // Settings -> Automation Tab
    'New recordings': '新录音自动处理流水线',
    'What happens by itself when your NotePin connects, in this order. Each step needs the one before it.':
      '当 NotePin 连上 Mac 时按顺序自动执行的动作（每一项依赖前一项开启；仅做本地音频同步时只需开启第 1 项）：',
    'Sync new recordings from the device': '自动从硬件设备同步新录音到本机',
    'Transcribe them': '在 Open Pin 内自动转写',
    'Coaches the recordings you transcribe yourself.': '仅对你手动触发转写的录音进行表达复盘。',
    'Summarise the transcripts': '在 Open Pin 内自动生成摘要',
    'Then send them on': '后续自动分发',
    'Connect Notion in Accounts & storage to push summaries there.': '在「账号与存储」中连接 Notion 后即可自动推送。',
    'Upload new recordings to Google Drive': '自动将新录音备份至 Google Drive',
    'Connect Google Drive in Accounts & storage to upload recordings there.': '在「账号与存储」中连接 Google Drive 后即可自动备份。',
    'Webhooks': 'Webhook 外部回调推送',
    'Send data to other services when recordings are processed. Works with Zapier, Make, n8n, or any URL that accepts POST requests.':
      '当录音同步或处理完成时自动向外部 URL 发送 POST JSON 通知（支持 n8n、Make、Zapier 或本地自动化脚本）。',
    'Add a webhook': '新增 Webhook 回调地址',
    'Name (e.g. Zapier, Slack, n8n)': '备注名称（如 n8n、本地脚本）',
    'Send when:': '触发时机：',
    'A recording is transcribed': '录音完成转写时',
    'A summary is written': '摘要生成完成时',
    'A new recording is synced': '新录音从硬件同步落盘时',
    'Plaud cloud sync': 'Plaud 云端定时检查',
    'How often to check your Plaud account for recordings.': '每隔多久检查一次 Plaud 云端录音（本地蓝牙直传用户选「仅手动点击时」即可）。',
    'Only when I click Sync': '仅在我手动点击同步时',
    'Every 5 minutes': '每 5 分钟',
    'Every 30 minutes': '每 30 分钟',
    'Every hour': '每小时',
    'Every 4 hours': '每 4 小时',
    'Every 24 hours': '每 24 小时',

    // Settings -> Accounts & Storage Tab
    'Recordings folder': '本地录音存储目录',
    'Where new recordings are saved. Existing recordings stay where they are.':
      '硬件解密后的新录音原文件（.ogg）保存目录，已有历史录音保留在原位置不变。',
    'Click to show in Finder': '点击在访达中打开该目录',
    'Previous locations (recordings there still show in the list):': '历史存储目录（其中的旧录音仍会在列表中正常显示）：',
    'Google Drive': 'Google Drive 云盘备份',
    'Back up recordings to a Google Drive folder.': '将录音备份到指定的 Google Drive 文件夹。',
    'Connect Google Drive': '连接 Google Drive',
    'No folder selected': '尚未选择文件夹',
    'Change folder': '更换文件夹',
    'Search folders…': '搜索文件夹…',
    'or create a new one': '或新建文件夹',
    'New folder name': '输入新文件夹名称',
    'Upload all now': '立即全部上传',
    'Disconnect Google Drive': '断开 Google Drive',
    'Keep recordings': '音频保存位置策略',
    'Local': '仅保存在本机 Mac',
    'Both': '本机与云盘双存',
    'Recordings are kept on this Mac only.': '所有录音原文件仅保存在这台 Mac 本地。',
    'Recordings are kept on this Mac and backed up to Google Drive.': '录音保存在本机，同时自动备份一份到 Google Drive。',
    'Recordings are uploaded to Google Drive, then removed from this Mac to save space.': '上传至 Google Drive 后删除本机副本以节省空间。',
    'Plaud account': 'Plaud 账号（支持国行 plaud.cn 与国际服）',
    "Sign in to your Plaud account to sync recordings from Plaud's cloud.":
      '首次配对新硬件时需登录一次以获取设备蓝牙握手密钥（存入系统钥匙串后即便退出账号也可永久离线直连）。',
    'Account region': '账号所属区服',
    'China Mainland (web.plaud.cn)': '中国大陆国行 (web.plaud.cn / api.plaud.cn)',
    'Global / US (web.plaud.ai)': '国际服 / 美区 (web.plaud.ai)',
    'Europe (api-euc1.plaud.ai)': '欧洲区 (api-euc1.plaud.ai)',
    'Sign in with your Plaud account': '通过浏览器登录 Plaud 账号',
    'Sign in': '登录',
    'or paste it here': '或直接粘贴授权链接 / 授权码 / Token',
    'Paste the sign-in link, code or token…': '粘贴 plaud-cn:// 回调链接、授权码或 Token…',
    'Sign-in link, code or token': '登录回调链接、授权码或 Token',
    'Waiting for you to sign in in the browser…': '正在等待你在浏览器中完成登录授权…',
    'or paste the sign-in link or token': '或直接在此粘贴回调链接 / 授权码',
    "Sync with Plaud's cloud": 'Plaud 云端录音同步策略',
    "Off: don't sync with Plaud's cloud": '关闭：不与 Plaud 云端同步（纯本地直连推荐）',
    "Download only: get recordings from Plaud's cloud": '仅下载：单向拉取 Plaud 云端已有录音',
    'Both ways: also upload recordings from this Mac': '双向同步：同时把本机录音上传至 Plaud 云端',
    'How often it checks is under Automation.': '自动检查频率可在「自动化流程」标签页调整。',
    'Sync with Plaud cloud now': '立即与 Plaud 云端同步一次',
    'Sign out of Plaud': '退出 Plaud 账号（不影响已配对硬件离线直连）',
    'Plaud user': 'Plaud 已登录用户',
    'Plaud account connected!': 'Plaud 账号连接成功！',
    'Plaud account disconnected': '已退出 Plaud 账号',
    'Notion': 'Notion 知识库推送',
    'Push transcripts and summaries to a Notion database.': '将转写稿与摘要推送至指定的 Notion 数据库。',
    'Connect Notion': '连接 Notion',
    'Connected Database': '已关联数据库',
    'No database selected': '未选择数据库',
    'Choose a database': '请选择数据库',
    'Change Database': '更换数据库',
    'Search databases...': '搜索 Notion 数据库…',
    'or paste URL': '或直接粘贴数据库链接',
    'Auto-push to Notion after summarising': '生成摘要后自动推送至 Notion',
    'Check for duplicates': '检查重复推送页面',
    'Finds recordings that are in Notion twice: on a page an older version of the app made, and on a newer one.':
      '排查同一条录音是否在 Notion 中重复创建了新旧两个页面。',
    'Disconnect Notion': '断开 Notion',

    // Settings -> General Tab
    'Interface language': '界面显示语言',
    'System': '系统集成',
    'Start Open Pin at login': '开机登录 Mac 时自动启动 Open Pin',
    'Show the icon in the Dock': '在程序坞 (Dock) 中显示应用图标',
    'Appearance': '外观主题',
    'Theme': '主题模式',
    'Match system': '跟随系统',
    'Light': '浅色模式',
    'Dark': '深色模式',
    'AI tools (MCP)': '本机 AI 工具接入 (MCP)',
    'Let AI tools on this Mac use Open Pin': '允许本机 AI 客户端通过 MCP 读取 Open Pin',
    'Claude and other AI tools on this Mac can read your recordings\' details, transcripts, summaries and coaching, and can name speakers and change tags. Only while Open Pin is open. Your API keys, voice and audio files are never shared.':
      '开启后，本机 Claude Desktop / Claude Code 等工具可在 Open Pin 运行期间读取转写与标签（不会暴露任何 API 密钥或原始声纹文件）。',
    "AI tool access couldn't start. Check the log, or turn it off and on again.": 'MCP 本地服务启动失败，请查看诊断日志或重新开关一次。',
    'Connect to Claude Desktop': '一键配置到 Claude Desktop',
    'Quit and reopen Claude Desktop to start using Open Pin.': '请退出并重开 Claude Desktop 以使配置生效。',
    'Tick the settings files to connect. Open Pin backs each one up first.': '勾选需要写入配置的设置文件（写入前会自动备份原文件）。',
    'Connect to Claude Code': '一键配置到 Claude Code',
    'Start a new Claude Code session to start using Open Pin.': '新建一个 Claude Code 会话即可调用 Open Pin。',
    'About': '关于 Open Pin',
    'Open Pin: an open-source companion for your Plaud recorder. Everything runs on your Mac unless you connect a cloud AI provider.':
      'Open Pin：面向 Plaud 随身录音设备的开源 macOS 本地伴侣（已集成简体中文全界面与国行 plaud.cn 直连支持）。除非你主动启用云端 AI，一切数据均在你的 Mac 本地离线运行。',
    'Open Pin is an independent project. It isn’t made by, affiliated with or endorsed by PLAUD. Plaud and NotePin are trademarks of their owners. Use it with your own NotePin and your own Plaud account, at your own risk.':
      'Open Pin 是独立开源项目，与 PLAUD 官方无隶属关系。请仅配合你本人的录音硬件与账号合规使用。',
    'Open Pin is an independent project. It isn\'t made by, affiliated with or endorsed by PLAUD. Plaud and NotePin are trademarks of their owners. Use it with your own NotePin and your own Plaud account, at your own risk.':
      'Open Pin 是独立开源项目，与 PLAUD 官方无隶属关系。请仅配合你本人的录音硬件与账号合规使用。',
    'Check for updates': '检查版本更新',
    'Everything is up to date': '当前已是最新版本',
    'Show diagnostics log': '打开本地运行诊断日志',
    'Open diagnostics log': '打开诊断日志',

    // Progress Drawer, Troubleshooter, Setup & Health Gate
    'Your progress': '你的表达复盘趋势',
    'Starting Open Pin': '正在启动 Open Pin 本地服务…',
    'Starting backend…': '正在启动本地 Python 服务…',
    'Backend not responding': '本地后台服务未响应',
    "Can't reach the backend": '无法连接到本地后台服务',
    'The first launch can take a few minutes while Open Pin installs what it needs. Keep this window open.':
      '首次启动需要几分钟初始化本地运行环境，请保持窗口开启。',
    'What Open Pin checked': '自检项目结果',
    'A couple of questions': '请确认以下两项现场状态',
    'What to do': '建议排查步骤',
    'Check again': '重新检测',
    'Bluetooth on this Mac': '本机 Mac 蓝牙状态',
    'On, and Open Pin may use it': '已开启且已授权 Open Pin 使用',
    'Turned off': '蓝牙已关闭',
    "Open Pin isn't allowed to use it": '尚未在系统设置中授予 Open Pin 蓝牙权限',
    'NotePin in range': '附近信号范围内的 NotePin',
    'Serial number': '硬件序列号',
    'Pairing credentials on this Mac': '本机已保存的硬件配对密钥',
    'Both saved': '硬件签名与绑定令牌均已就绪',
    'Plaud sign-in': 'Plaud 账号登录态',
    'Signed in': '已登录',
    'Not signed in': '未登录（已保存配对密钥时可纯离线连接）',
    'Plaud account the NotePin is on': '该硬件当前归属的 Plaud 账号',
    "The one you're signed in to": '与当前登录账号一致',
    'A different Plaud account': '绑定在另一个 Plaud 账号名下',
    'Not registered to any account yet': '尚未绑定任何账号',
    'Last connection attempt': '最近一次连接记录',
    'Your NotePin is connected': '你的 NotePin 已成功连接！',
    'Nothing to fix here. If something else is wrong, export a bug report below.': '连接一切正常！如遇其他异常可在下方导出问题报告。',
    'What is the light on the NotePin doing?': '现在 NotePin 机身上的指示灯是什么状态？',
    'Steady white': '常亮白灯（待机可连）',
    'Flashing purple': '闪烁紫灯（电量低）',
    'Steady purple': '常亮紫灯（正在充电）',
    'Green': '常亮绿灯（已充满电）',
    'No light': '灯没亮（休眠或没电，按一下按键试试）',
    'Something else': '其他灯光状态',
    "Is Plaud's app open on a phone or tablet nearby?": '旁边的手机或平板上是否开着官方 Plaud App？',
    "Has this NotePin been set up in Plaud's app before?": '这台 NotePin 之前在手机官方 Plaud App 里绑定过吗？',
    'Yes': '是',
    'No': '否',
    'Not sure': '不确定',
    'Welcome to Open Pin': '欢迎使用 Open Pin',
    'Bluetooth access': '蓝牙访问权限',
    'Tap a device to connect.': '点击下方扫描到的设备即可连接配对。',
    'No devices found': '附近暂未扫到设备'
  };

  // Dynamic interpolated string regex translations
  const PATTERNS = [
    [/^Version\s+([0-9A-Za-z._-]+)$/i, '版本 $1（简体中文国行增强版）'],
    [/^Serial number\s+([0-9A-Fa-f]+)$/i, '序列号 $1'],
    [/^Serial\s+([0-9A-Fa-f]+)$/i, '序列号 $1'],
    [/^Ending\s+([0-9A-Fa-f]+)$/i, '尾号 $1'],
    [/^ending\s+([0-9A-Fa-f]+)$/i, '尾号 $1'],
    [/^\(([0-9.]+)h remaining\)$/i, '（剩余约 $1 小时可录）'],
    [/^([0-9]+)%\s*\(charging\)$/i, '$1%（充电中）'],
    [/^Signal:\s*(-?[0-9]+)\s*dBm\s*\((Excellent|Good|Fair|Weak)\)$/i, function (_, dbm, q) {
      const qMap = { excellent: '极佳', good: '良好', fair: '一般', weak: '较弱' };
      return '信号：' + dbm + ' dBm（' + (qMap[q.toLowerCase()] || q) + '）';
    }],
    [/^Connected to\s+(.+)$/i, '已连接 $1'],
    [/^Reconnected to\s+(.+)$/i, '已重新连接 $1'],
    [/^Found\s+(.+)$/i, '已发现 $1'],
    [/^Connection failed:\s*(.+)$/i, '连接失败：$1'],
    [/^Scan error:\s*(.+)$/i, '扫描出错：$1'],
    [/^Sync error:\s*(.+)$/i, '同步出错：$1'],
    [/^Sync failed:\s*(.+)$/i, '同步失败：$1'],
    [/^Error:\s*(.+)$/i, '错误：$1'],
    [/^(\d+)\s+new recording\(s\) found,\s*syncing via Bluetooth\.{3}$/i, '发现 $1 条新录音，正在通过蓝牙同步…'],
    [/^(\d+)\s+new recording\(s\),\s*syncing\.{3}$/i, '发现 $1 条新录音，正在同步…'],
    [/^(\d+)\s+recording\(s\) found,\s*syncing\.{3}$/i, '发现 $1 条录音，正在同步…'],
    [/^Sync complete:\s*(\d+)\s*new,\s*(\d+)\s*total$/i, '同步完成：本次新增 $1 条，本地共 $2 条'],
    [/^Synced\s+(\d+)\s+recording\(s\)$/i, '已同步 $1 条录音'],
    [/^(\d+)\s+recordings?\s+synced\.$/i, '已成功同步 $1 条录音。'],
    [/^Syncing recording\s+(\d+)\s+of\s+(\d+)$/i, '正在同步录音（第 $1 / $2 条）'],
    [/^Cloud sync:\s*(\d+)\s+new recording\(s\)$/i, '云端同步完成：新增 $1 条录音'],
    [/^Transcribing\s+(\d+)\s+new recording\(s\) in the background$/i, '正在后台转写 $1 条新录音'],
    [/^Finished processing\s+(\d+)\s+new recording\(s\)$/i, '已完成 $1 条新录音的处理'],
    [/^Transcribing\.{3}\s*~(\d+)m$/i, '正在转写… 预计约 $1 分钟'],
    [/^Transcribing\.{3}\s*~(\d+)s$/i, '正在转写… 预计约 $1 秒'],
    [/^Speaker detection complete:\s*(\d+)\s+speaker\(s\) found$/i, '说话人分离完成：识别出 $1 位说话人'],
    [/^(\d+)\s+speakers?$/i, '$1 位说话人'],
    [/^Today at\s+(.+)$/i, '今天 $1'],
    [/^Yesterday at\s+(.+)$/i, '昨天 $1'],
    [/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+at\s+(.+)$/i, function (_, day, t) {
      const dMap = {
        monday: '周一', tuesday: '周二', wednesday: '周三',
        thursday: '周四', friday: '周五', saturday: '周六', sunday: '周日'
      };
      return (dMap[day.toLowerCase()] || day) + ' ' + t;
    }],
    [/^Paired:\s*(.+?)\.\s*Backed up in your login Keychain\.$/i, '已配对设备：$1（密钥已永久备份至系统登录钥匙串）'],
    [/^Paired:\s*(.+?)\.\s*Not backed up in your Keychain yet.*$/i, '已配对设备：$1（尚未备份至钥匙串，建议点击上方导出备份）'],
    [/^This Mac:\s*([0-9.]+)\s*GB memory,\s*([0-9.]+)\s*GB in use,\s*([0-9.]+)\s*GB free$/i,
      '本机内存：共 $1 GB，已用 $2 GB，空闲 $3 GB'],
    [/^Needs about\s*([0-9.]+)\s*GB of free memory(.*)$/i, '约需 $1 GB 可用内存$2'],
    [/^Model set to\s+(.+)$/i, '模型已切换为 $1'],
    [/^Delete\s+(\d+)\s+recordings?\?$/i, '确认删除这 $1 条录音吗？'],
    [/^Moved\s+(\d+)\s+recordings?$/i, '已移动 $1 条录音'],
    [/^Moving\s+(\d+)\s+recordings?…$/i, '正在移动 $1 条录音…'],
    [/^No duplicates found\s*\((\d+)\s*pages checked\)\.$/i, '未发现重复页面（共检查 $1 页）。'],
    [/^(\d+)\s+selected$/i, '已选 $1 项'],
    [/^This NotePin is paired with another app, such as Plaud's phone app\. Unpair or remove it there, close that app, then connect again here\.$/i,
      '这台 NotePin 内部仍缓存着手机 Plaud App 的加密公钥：请先在手机 App 内连接设备并点「解绑设备」，关闭手机蓝牙后再回此处点击连接。'],
    [/^This Mac doesn't have the pairing credentials for this NotePin \(serial ending ([0-9A-Fa-f]+)\)\..*$/i,
      '本机尚无这台 NotePin（尾号 $1）的配对密钥：请先在「设置 → 账号与存储 → Plaud 账号」登录一次国行/国际服账号，连上设备后即可随时退出并永久离线使用。'],
    [/^No NotePin found nearby\..*$/i,
      '附近未扫到 NotePin：请确认设备已短按亮白灯唤醒、靠近 Mac，且手机端未占用蓝牙连接。']
  ];

  // Rich paragraph replacements (for elements with inline <strong> or links)
  const RICH_HTML = [
    {
      selector: '#wifi-confirm-overlay .modal-body',
      zh: '<p style="font-size: var(--text-sm); line-height: 1.6; color: var(--text-secondary);">Wi-Fi 快传通过直连 Plaud 设备的内置热点传输录音，速度<strong>比蓝牙快约 50 倍</strong>。</p><p style="font-size: var(--text-sm); line-height: 1.6; color: var(--text-secondary); margin-top: var(--sp-3);">传输期间本机外网会<strong>短暂断开</strong>，传完后约 15 秒自动切回你原有的 Wi-Fi 网络。</p>'
    },
    {
      selector: '#cloud-login-waiting .settings-hint',
      zh: '请在弹出的浏览器页面登录你的 Plaud 账号并点击 <strong>启动 Plaud 桌面端</strong>（或 Continue to desktop），Open Pin 会自动接收回调完成登录。'
    }
  ];

  const origTextMap = new WeakMap();
  const origAttrMap = new WeakMap();
  const origHtmlMap = new WeakMap();

  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'SVG', 'PATH', 'CIRCLE', 'RECT', 'LINE', 'POLYLINE', 'TEXT']);
  const SKIP_SELECTORS = [
    '#transcript-title',
    '.segment-text',
    '#transcript-summary',
    '#save-dir-label',
    '.historical-dirs-list',
    '#dm-device-name',
    '#gdrive-email',
    '#vocab-list'
  ];

  function shouldSkipElement(el) {
    if (!el || el.nodeType !== 1) return true;
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.isContentEditable) return true;
    for (let i = 0; i < SKIP_SELECTORS.length; i++) {
      if (el.matches && el.matches(SKIP_SELECTORS[i])) return true;
      if (el.closest && el.closest(SKIP_SELECTORS[i])) return true;
    }
    if (el.classList && el.classList.contains('rec-title')) {
      const t = (el.textContent || '').trim();
      return t !== 'Untitled recording' && t !== '未命名录音';
    }
    if (el.id === 'cloud-user-name') {
      const t = (el.textContent || '').trim();
      return t !== 'Plaud user' && t !== 'Plaud 已登录用户';
    }
    return false;
  }

  function translateString(raw) {
    if (!raw) return raw;
    const trimmed = raw.trim();
    if (!trimmed) return raw;
    const collapsed = trimmed.replace(/\s+/g, ' ');
    const norm = collapsed.replace(/\u2019/g, "'");
    let hit = EXACT[trimmed] || EXACT[collapsed] || EXACT[norm];
    if (!hit) {
      for (let i = 0; i < PATTERNS.length; i++) {
        const [re, rep] = PATTERNS[i];
        if (re.test(collapsed)) {
          hit = collapsed.replace(re, rep);
          break;
        }
        if (re.test(norm)) {
          hit = norm.replace(re, rep);
          break;
        }
      }
    }
    if (!hit) return raw;
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];
    return lead + hit + trail;
  }

  function processTextNode(node) {
    const parent = node.parentElement;
    if (!parent || shouldSkipElement(parent)) return;

    const cur = node.nodeValue || '';
    if (!origTextMap.has(node)) {
      if (currentLang === 'zh') {
        const zh = translateString(cur);
        if (zh !== cur) {
          origTextMap.set(node, cur);
          node.nodeValue = zh;
        }
      }
    } else {
      const orig = origTextMap.get(node);
      if (currentLang === 'en') {
        if (cur !== orig) node.nodeValue = orig;
      } else {
        // If dynamic JS overwrote nodeValue with a new English string, update orig!
        const expectedZh = translateString(orig);
        if (cur !== expectedZh) {
          const freshZh = translateString(cur);
          if (freshZh !== cur) {
            origTextMap.set(node, cur);
            node.nodeValue = freshZh;
          }
        }
      }
    }
  }

  const ATTRS = ['title', 'placeholder', 'aria-label', 'data-tooltip', 'data-placeholder'];

  function processElementAttrs(el) {
    if (!el || el.nodeType !== 1 || SKIP_TAGS.has(el.tagName)) return;
    let saved = origAttrMap.get(el);
    for (let i = 0; i < ATTRS.length; i++) {
      const attr = ATTRS[i];
      if (!el.hasAttribute(attr)) continue;
      const val = el.getAttribute(attr) || '';
      if (!val) continue;
      if (currentLang === 'zh') {
        const origVal = saved && saved[attr] ? saved[attr] : val;
        const candidate = (saved && saved[attr] && val === translateString(saved[attr])) ? saved[attr] : val;
        const zh = translateString(candidate);
        if (zh !== candidate) {
          if (!saved) {
            saved = {};
            origAttrMap.set(el, saved);
          }
          saved[attr] = candidate;
          if (el.getAttribute(attr) !== zh) el.setAttribute(attr, zh);
        }
      } else if (saved && saved[attr]) {
        if (el.getAttribute(attr) !== saved[attr]) el.setAttribute(attr, saved[attr]);
      }
    }
  }

  function processRichBlocks() {
    for (let i = 0; i < RICH_HTML.length; i++) {
      const item = RICH_HTML[i];
      const el = document.querySelector(item.selector);
      if (!el) continue;
      if (!origHtmlMap.has(el)) {
        origHtmlMap.set(el, el.innerHTML);
      }
      const target = currentLang === 'zh' ? item.zh : origHtmlMap.get(el);
      if (target && el.innerHTML !== target) {
        el.innerHTML = target;
      }
    }
  }

  let _applying = false;

  function translateSubtree(root) {
    if (!root || _applying) return;
    _applying = true;
    try {
      if (root === document.body || root === document.documentElement) {
        document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
        processRichBlocks();
      }
      if (root.nodeType === 3) {
        processTextNode(root);
        return;
      }
      if (root.nodeType !== 1) return;
      processElementAttrs(root);
      const elWalker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
      let eNode;
      while ((eNode = elWalker.nextNode())) {
        processElementAttrs(eNode);
      }
      const txtWalker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const textNodes = [];
      let tNode;
      while ((tNode = txtWalker.nextNode())) {
        textNodes.push(tNode);
      }
      for (let i = 0; i < textNodes.length; i++) {
        processTextNode(textNodes[i]);
      }
    } finally {
      _applying = false;
    }
  }

  function wrapGlobalToast() {
    if (typeof window.toast === 'function' && !window.toast.__zhWrapped) {
      const rawToast = window.toast;
      const wrapped = function (msg, type, opts) {
        const outMsg = currentLang === 'zh' && typeof msg === 'string' ? translateString(msg) : msg;
        return rawToast.call(this, outMsg, type, opts);
      };
      wrapped.__zhWrapped = true;
      window.toast = wrapped;
    }
  }

  function setLanguage(lang) {
    if (lang !== 'zh' && lang !== 'en') return;
    currentLang = lang;
    localStorage.setItem(STORAGE_KEY, lang);
    document.querySelectorAll('#ui-lang-setting [data-ui-lang]').forEach((btn) => {
      const active = btn.getAttribute('data-ui-lang') === lang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    translateSubtree(document.body);
  }

  function bindLanguageAndRegionControls() {
    document.querySelectorAll('#ui-lang-setting [data-ui-lang]').forEach((btn) => {
      const active = btn.getAttribute('data-ui-lang') === currentLang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
      if (!btn.__zhBound) {
        btn.__zhBound = true;
        btn.addEventListener('click', () => setLanguage(btn.getAttribute('data-ui-lang')));
      }
    });

    const regionSel = document.getElementById('cloud-region-select');
    const webLink = document.getElementById('plaud-web-link');
    if (regionSel && !regionSel.__zhBound) {
      regionSel.__zhBound = true;
      const savedRegion = localStorage.getItem('openpin_plaud_region') || 'cn';
      regionSel.value = savedRegion;
      const syncWebLink = () => {
        const r = regionSel.value || 'cn';
        localStorage.setItem('openpin_plaud_region', r);
        if (webLink) {
          webLink.textContent = r === 'cn' ? 'web.plaud.cn' : 'web.plaud.ai';
        }
      };
      regionSel.addEventListener('change', syncWebLink);
      syncWebLink();
    }
  }

  function initI18n() {
    wrapGlobalToast();
    bindLanguageAndRegionControls();
    translateSubtree(document.body);

    const observer = new MutationObserver((mutations) => {
      if (_applying) return;
      wrapGlobalToast();
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type === 'characterData' && m.target) {
          translateSubtree(m.target);
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((n) => {
            if (n.nodeType === 1 || n.nodeType === 3) translateSubtree(n);
          });
        }
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  window.OpenPinI18n = {
    setLanguage,
    getLanguage: () => currentLang,
    translate: translateString
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initI18n);
  } else {
    initI18n();
  }
})();
