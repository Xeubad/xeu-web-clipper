<p align="center">
  <img src="assets/logo.svg" width="128" alt="Xeu Article Clipper logo">
</p>

<h1 align="center">Xeu Article Clipper</h1>

<p align="center">Chrome / Edge 网页剪藏扩展：提取正文为 Markdown，直接写入 Obsidian vault 的收件箱。</p>

<p align="center">
  <a href="https://github.com/Xeubad/xeu-web-clipper/actions/workflows/ci.yml"><img src="https://github.com/Xeubad/xeu-web-clipper/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/Xeubad/xeu-web-clipper?style=flat-square" alt="MIT license"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/version-0.2.1-2563eb?style=flat-square" alt="Version 0.2.1"></a>
  <a href="src/manifest.json"><img src="https://img.shields.io/badge/Chrome%20%2F%20Edge-MV3-2563eb?style=flat-square" alt="Chrome / Edge Manifest V3"></a>
</p>

<p align="center">
  <a href="https://github.com/Xeubad/xeu-web-clipper/commits/main"><img src="https://img.shields.io/github/last-commit/Xeubad/xeu-web-clipper?style=flat-square" alt="Last commit"></a>
  <a href="https://github.com/Xeubad/xeu-web-clipper/issues"><img src="https://img.shields.io/github/issues/Xeubad/xeu-web-clipper?style=flat-square" alt="Issues"></a>
  <a href="https://github.com/Xeubad/xeu-web-clipper/pulls"><img src="https://img.shields.io/github/issues-pr/Xeubad/xeu-web-clipper?style=flat-square" alt="Pull requests"></a>
  <a href="https://github.com/Xeubad/xeu-web-clipper/stargazers"><img src="https://img.shields.io/github/stars/Xeubad/xeu-web-clipper?style=flat-square" alt="Stars"></a>
</p>

## 简介

Xeu Article Clipper 是一个不依赖云端服务的浏览器扩展：在当前文章页点击图标，提取正文并转换为 Markdown，通过 File System Access API 写入本地目录（默认是知识库里的 `content/原始资料/收件箱/`），等后续用 AI 提炼归档。

参考了 Obsidian Web Clipper 的核心流程：

```
Readability 提取正文 → Turndown 转 Markdown → 模板变量渲染 → 写入目录
```

## 功能特性

- **正文提取**：使用 `@mozilla/readability` 提取文章标题、正文、作者、发布日期与站点信息；也可以只保存当前选中的内容。
- **Markdown 输出**：通过 Turndown 与 GFM 插件生成 Markdown，保留标题、列表、代码块、表格、链接和图片地址。
- **模板化保存**：子目录、文件名和 frontmatter 均支持模板变量，默认与现有剪藏格式一致。
- **多保存位置**：支持默认路径、常用路径、多个自定义目录，以及浏览器下载目录；切换只影响当前剪藏。
- **本地优先**：正文解析、模板渲染和文件写入都在本地完成，不会把页面内容上传到服务器。
- **隐私脱敏**：可把内网 IP、密码字段替换为 `x`，降低剪藏内容泄露敏感信息的风险。
- **最小权限**：不申请常驻的「读取所有网站」权限，仅在点击扩展时通过 `activeTab` / `scripting` 提取当前页。

## 快速开始

### 环境要求

- Chrome 110+ 或 Edge（基于 Chromium，支持 Manifest V3 与 File System Access API）
- Node.js 22+
- pnpm 9+

当前未提供应用商店安装包，需要从源码构建后在浏览器以开发者模式加载。

### 构建扩展

```bash
git clone https://github.com/Xeubad/xeu-web-clipper.git
cd xeu-web-clipper
pnpm install
pnpm build
```

### 加载到浏览器

1. 打开 `chrome://extensions` 或 `edge://extensions`
2. 开启「开发者模式」
3. 点击「加载已解压的扩展程序」→ 选择本仓库根目录下的 `dist`

> `dist/` 是构建产物，已在 `.gitignore` 中忽略。修改 `src/` 后重新执行 `pnpm build`（或使用 `pnpm watch`）。

## 首次配置

点击扩展图标 → 右上角「设置」：

1. 点击「选择 content 目录」，选择知识库仓库里的 `content/`（只选一次，目录句柄会被记住）
2. 确认默认子目录（`原始资料/收件箱`）；「常用保存位置」每行填写一个相对于 `content/` 的路径
3. 需要保存到 `content/` 之外时，在「其他保存位置」点击「添加目录…」，选择任意文件夹；支持多个目录，也可以随时移除
4. 按需修改文件名模板、默认标签、重名处理策略和 frontmatter 模板
5. 保存设置

如果目录授权丢失，保存时会重新弹出授权提示，点击允许即可。

## 使用

1. 在文章页点击扩展图标
2. 等待正文提取完成，检查并编辑标题、作者、日期、标签
3. 在「保存位置」下拉中切换目标：`默认：<路径>`、常用路径、`系统：下载目录` 或 `自定义：<目录名>`；选择「＋ 选择新目录…」会打开系统目录选择器，选中的文件夹会加入列表
4. 选中自定义目录后，点击「更换目录…」可以把该条目重新指向另一个文件夹
5. 确认下方显示的目标路径，点击「保存到 …」；切换只影响本次剪藏，不修改默认设置

系统「下载」文件夹受浏览器保护，不能作为自定义目录授权；直接选择「系统：下载目录」即可。该方式使用 `chrome.downloads`，无需目录授权，重名处理遵循浏览器下载策略。没有目录权限时，也可以点击「下载 .md」导出文件。

## 与知识库仓库的收件箱约定

剪藏只负责「进」：新的原文落在 `原始资料/收件箱/`，代表**未处理**。

配合 xeu-atlas 知识库使用时，AI 把原文提炼到 `content/知识库/` 后，将原文 `git mv` 到 `content/原始资料/文章/`；收件箱清空即表示没有积压。可以在知识库仓库运行 `python3 scripts/wiki-inbox.py` 检查状态。

## 配置项

| 配置 | 说明 | 默认 |
|---|---|---|
| 默认子目录模板 | 相对 `content/` 的路径，支持 `/` 分层 | `原始资料/收件箱` |
| 常用保存位置 | 每行一个相对子目录模板，供剪藏弹窗切换 | 无 |
| 其他保存位置 | `content/` 之外的目录（通过系统目录选择器添加，可多个），剪藏弹窗直接切换 | 无 |
| 系统下载目录 | 内置保存位置，通过 `chrome.downloads` 写入浏览器下载目录；不支持自定义子目录 | 无 |
| 文件名模板 | 生成 `.md` 文件名，非法字符自动替换 | `{{title}}` |
| 重名处理 | 自动加 `-2` / 覆盖 / 跳过 | 自动加 `-2` |
| 提取方式 | Readability 正文 / 选中内容 | 正文 |
| 默认标签 | 逗号分隔 | `clippings` |
| 脱敏 | 内网 IP、密码字段替换为 `x` | 开启 |
| Frontmatter 模板 | 完全可编辑 | 与现有剪藏一致 |

## 模板变量

```text
{{title}} {{title_yaml}}
{{url}} {{url_yaml}}
{{author}} {{author_yaml}}
{{published}} {{published_yaml}}
{{description}} {{description_yaml}}
{{site}} {{site_yaml}} {{host}}
{{date}} {{time}} {{year}} {{month}} {{day}}
{{tags}} {{tags_inline}} {{tags_yaml}}
{{content}}
```

带 `_yaml` 的变量会自动转义引号和换行；默认模板使用这些变量。`{{content}}` 是正文位置。

路径和文件名模板也可以使用这些变量，例如：

- 子目录：`原始资料/收件箱/{{year}}`
- 文件名：`{{date}}-{{title}}`

## 权限与安全

扩展只申请以下权限：

- `activeTab` / `scripting`：点击图标时提取当前页面
- `storage`：保存设置
- `downloads`：「下载 .md」兜底与内置「系统：下载目录」保存位置

不需要「读取所有网站」的常驻权限，也不会把内容发送到任何服务器；所有解析和写入都在本地完成。

如果发现安全问题，请不要在公开 Issue 中披露利用细节，按照 [SECURITY.md](SECURITY.md) 的方式报告。

## 已知限制

- 只支持 Chrome / Edge（依赖 File System Access API）
- 图片保留远程 URL，不下载到本地
- 特殊页面（`chrome://`、扩展商店等）无法注入脚本
- 登录墙 / 付费墙页面只能提取当前可见的正文，或改用「选中内容」模式

## 开发

```bash
pnpm install
pnpm build    # 构建到 dist/
pnpm watch    # 监听 src/ 并自动重建
pnpm test     # 运行正文提取与弹窗保存位置测试
```

`src/` 结构：

```text
content.js   页面注入脚本：Readability + Turndown
lib/         settings / template / path / fs / sanitize 等共享逻辑
popup.*      预览、编辑与保存弹窗
options.*    目录选择与模板配置页面
icons/       扩展图标与商店图标
manifest.json
```

## 贡献

欢迎提交 Issue 和 Pull Request。开始之前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)；提交问题时可以使用仓库内置的 Issue 模板，提供复现步骤、浏览器版本和截图。

参与本项目即表示同意遵守 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

## 许可证

本项目基于 [MIT License](LICENSE) 开源，Copyright © 2026 Xeubad。
