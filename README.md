# Douyin Pulse OpenCLI

> 用 OpenCLI 把抖音公开视频搜索结果变成可读、可管道化、可交给 Agent 继续处理的数据流。

[![OpenCLI](https://img.shields.io/badge/OpenCLI-adapter-111827)](https://github.com/jackwener/opencli)
[![Runtime](https://img.shields.io/badge/runtime-Chrome%20Bridge-2563eb)](#运行前提)
[![License](https://img.shields.io/badge/license-MIT-16a34a)](LICENSE)

`douyin-pulse-opencli` 是一个本地 OpenCLI adapter，提供：

```bash
opencli douyin search "大学生 实习 简历" --limit 10 -f json
```

它会在已连接的 Chrome Browser Bridge 中打开抖音搜索页，并使用浏览器登录态请求公开搜索接口，返回视频标题、作者、互动数据和视频链接。它适合做选题调研、素材池建设、竞品内容观察，以及后续接入转写/归档 Agent 工作流。

## 特性

- 关键词搜索抖音公开视频
- 支持 `json`、`yaml`、`table` 等 OpenCLI 输出格式
- 输出字段适合后续批处理：`aweme_id`、`title`、`author`、`digg_count`、`collect_count`、`url`
- 使用 OpenCLI Browser Bridge 与浏览器 cookie，不在代码中保存账号凭据
- 限制单次最多 50 条，默认偏向小批量、低频率使用

## 运行前提

- Node.js 22+
- OpenCLI 1.8+
- OpenCLI Browser Bridge 扩展已安装并连接
- Chrome 中能正常访问抖音网页版

检查连接状态：

```bash
opencli doctor
```

期望看到：

```text
[OK] Daemon
[OK] Extension
[OK] Connectivity
```

## 安装

将 adapter 放到 OpenCLI 用户目录：

```bash
mkdir -p ~/.opencli/clis/douyin
cp clis/douyin/search.js ~/.opencli/clis/douyin/search.js
```

Windows PowerShell：

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.opencli\clis\douyin"
Copy-Item .\clis\douyin\search.js "$env:USERPROFILE\.opencli\clis\douyin\search.js" -Force
```

验证：

```bash
opencli validate douyin/search
opencli douyin search --help
```

## 使用

基础搜索：

```bash
opencli douyin search "大学生 实习 简历" --limit 10 -f json
```

按点赞排序：

```bash
opencli douyin search "求职 简历" --sort likes --limit 20 -f yaml
```

只看近一周：

```bash
opencli douyin search "暑期实习" --publish_time week -f table
```

## 输出示例

```json
[
  {
    "rank": 1,
    "aweme_id": "7645979834337824041",
    "title": "0实习写简历教程（进阶版）...",
    "author": "example-author",
    "digg_count": 38000,
    "comment_count": 400,
    "share_count": 6000,
    "collect_count": 40000,
    "create_time": 1780218416,
    "url": "https://www.douyin.com/video/7645979834337824041"
  }
]
```

## 和转写 Skill 串联

这个 adapter 只负责发现内容，不负责下载视频或识别口播。推荐把 `url` 字段交给转写工具，例如：

```bash
opencli douyin search "大学生 实习 简历" --limit 20 -f json > candidates.json
```

再由 Agent 或脚本读取 `candidates.json`，调用独立的抖音文案转写 Skill。

## 能力边界

- 依赖抖音网页版接口状态，平台变更可能导致失败
- 依赖 OpenCLI Browser Bridge，扩展未连接时无法运行
- 只处理公开视频搜索结果，不绕过私密、删除、登录墙或风控限制
- 不保证搜索排序与抖音 App 内完全一致

## 合规提醒

请只在你有权访问的公开视频范围内使用。本项目不鼓励高频抓取、批量搬运、规避平台限制或侵犯创作者权益。对采集结果进行研究、引用、归档时，请保留来源链接并遵守目标平台规则。

## 开发

语法检查：

```bash
node --check clis/douyin/search.js
```

本地验证：

```bash
opencli validate douyin/search
opencli douyin search "测试关键词" --limit 3 -f json
```

## License

MIT
