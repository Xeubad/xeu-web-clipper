# Xeu Article Clipper

Chrome / Edge 剪藏扩展：把当前网页正文提取成 Markdown，直接写入 Obsidian vault 的
`content/原始资料/收件箱/`（或你配置的任意子目录），等 AI 提炼后再归档到 `文章/`。

参考了 Obsidian Web Clipper 的核心逻辑：

```
Readability 提取正文 → Turndown 转 Markdown → 模板变量渲染 → 写入目录
```

## 安装

```bash
cd tools/web-clipper
pnpm install
pnpm build
```

然后在浏览器加载：

1. 打开 `chrome://extensions` 或 `edge://extensions`
2. 打开「开发者模式」
3. 「加载已解压的扩展程序」→ 选择 `tools/web-clipper/dist`

> `dist/` 是构建产物，已在根 `.gitignore` 中忽略；改源码后重新 `pnpm build`。

## 首次配置

点扩展图标 → 右上角「设置」：

1. 点「选择 content 目录」，选项目里的 `content/`（只选一次，句柄会记住）
2. 确认默认子目录（`原始资料/收件箱`），可在「常用保存位置」每行填一个相对于 `content/` 的路径
3. 需要存到 `content/` 之外时，在「其他保存位置」点「添加目录…」，选任意文件夹；可加多个，也能随时移除
4. 按需改文件名模板、标签、冲突策略、frontmatter 模板
5. 保存设置

目录授权丢失时，保存会重新弹一次授权，点允许即可。

## 与博客仓库的收件箱约定

剪藏只管「进」：新原文落 `原始资料/收件箱/`，代表**未处理**。
AI 提炼进 `知识库/` 后把原文 `git mv` 到 `原始资料/文章/`，收件箱清空即无积压。
检查：`python3 scripts/wiki-inbox.py`。

## 使用

1. 在文章页点扩展图标
2. 等正文提取完成，检查标题/作者/日期/标签
3. 在「保存位置」下拉里直接切换：`默认：<路径>` / 常用路径 / `系统：下载目录` / `自定义：<目录名>`；选「＋ 选择新目录…」会弹出系统目录选择器，选中的文件夹会加入列表，下次可直接切换
4. 选中自定义目录后，点「更换目录…」可把该条目重新指向另一个文件夹
5. 确认下方显示的目标路径，点「保存到 …」；切换只影响本次剪藏，不改默认设置

系统「下载」文件夹受浏览器保护，不能作为自定义目录授权；直接选「系统：下载目录」即可（走 `chrome.downloads`，无需授权，按「重名处理」使用浏览器下载策略）。没有目录权限时也可以点「下载 .md」导出。

## 配置项

| 配置 | 说明 | 默认 |
|---|---|---|
| 默认子目录模板 | 相对 `content/` 的路径，支持 `/` 分层 | `原始资料/收件箱` |
| 常用保存位置 | 每行一个相对子目录模板，供剪藏弹窗切换 | 无 |
| 其他保存位置 | `content/` 之外的目录（系统目录选择器添加，可多个），剪藏弹窗直接切换 | 无 |
| 系统下载目录 | 内置保存位置，经 `chrome.downloads` 写入浏览器下载目录；不支持自定义子目录 | 无 |
| 文件名模板 | 生成 `.md` 文件名，非法字符自动替换 | `{{title}}` |
| 重名处理 | 自动加 `-2` / 覆盖 / 跳过 | 自动加 `-2` |
| 提取方式 | Readability 正文 / 选中内容 | 正文 |
| 默认标签 | 逗号分隔 | `clippings` |
| 脱敏 | 内网 IP、密码字段替换为 `x` | 开启 |
| Frontmatter 模板 | 完全可编辑 | 与现有剪藏一致 |

## 模板变量

```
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

带 `_yaml` 的变量会自动转义引号和换行；默认模板使用它们。`{{content}}` 是正文位置。

路径/文件名模板也可以使用这些变量，例如：

- 子目录：`原始资料/收件箱/{{year}}`
- 文件名：`{{date}}-{{title}}`

## 权限与安全

只申请：

- `activeTab` / `scripting`：点击图标时提取当前页
- `storage`：保存设置
- `downloads`：「下载 .md」兜底与内置「系统：下载目录」保存位置

不需要「读取所有网站」的常驻权限，也不会把内容发送到任何服务器；所有解析和写入都在本地完成。

## 已知限制

- 只支持 Chrome / Edge（依赖 File System Access API）
- 图片保留远程 URL，不下载到本地
- 特殊页面（`chrome://`、扩展商店等）无法注入脚本
- 登录墙/付费墙页面只能提取当前能看到的正文，或改用「选中内容」模式

## 开发

```bash
pnpm watch   # 改 src/ 后自动重建
pnpm test    # 验证正文提取和弹窗保存位置切换
```

`src/` 结构：

```
content.js   Readability + Turndown，注入到页面
popup.*      预览、编辑、保存
options.*    目录选择与模板配置
lib/         settings / template / path / fs / sanitize
```
