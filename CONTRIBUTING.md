# 贡献指南

感谢你愿意改进 Xeu Article Clipper。本文说明本地开发、提交 Issue 和发起 Pull Request 的基本约定。

## 行为准则

参与本项目（包括 Issue、PR、讨论和其他社区空间）即表示同意遵守 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

## 报告问题与提出建议

- 使用仓库内置的 Issue 模板：
  - 缺陷：`.github/ISSUE_TEMPLATE/bug_report.md`
  - 功能建议：`.github/ISSUE_TEMPLATE/feature_request.md`
- 提交缺陷前先搜索已有 Issue，避免重复。
- 缺陷报告请尽量包含：浏览器与版本、扩展版本、复现步骤、预期结果、实际结果，以及已脱敏的截图或报错信息。
- 安全问题不要发到公开 Issue，请先阅读 [SECURITY.md](SECURITY.md)。

## 本地开发

环境要求：Node.js 22+、pnpm 9+、Chrome 110+ 或 Edge。

```bash
git clone https://github.com/Xeubad/xeu-web-clipper.git
cd xeu-web-clipper
pnpm install
pnpm test
pnpm build
```

- `pnpm build` 会把扩展构建到 `dist/`，在浏览器「加载已解压的扩展程序」中选择该目录。
- 修改 `src/` 后可以使用 `pnpm watch` 自动重建，然后到扩展管理页重新加载扩展。
- 提交前请运行 `pnpm test` 与 `pnpm build`，确保两者都通过。

## 分支与提交

从 `main` 创建分支，分支名前缀与提交类型对应：

```text
feat/<简短描述>      新功能
fix/<简短描述>       缺陷修复
docs/<简短描述>      文档
refactor/<简短描述>  重构
test/<简短描述>      测试
ci/<简短描述>        CI 与仓库配置
chore/<简短描述>     杂项维护
```

提交信息使用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/v1.0.0/)：

```text
<type>(<scope>): <subject>

<body>

<footer>
```

- `type` 使用 `feat` / `fix` / `docs` / `style` / `refactor` / `test` / `chore` / `perf` / `ci` / `build` / `revert`
- `subject` 用一句话说明改动，动词开头，不加句号
- 正文说明**为什么改**、**改了什么**；破坏性改动写 `BREAKING CHANGE:` footer
- 相关 Issue 使用 `Closes #123`

示例：

```text
fix(popup): 修复切换自定义目录后目标路径未刷新

保存位置变化时同步更新目标路径提示。

Closes #42
```

## Pull Request

发起 PR 时请填写仓库的 PR 模板，至少说明：

- 改动内容与动机
- 本地验证命令及结果（`pnpm test`、`pnpm build` 等）
- 是否包含 Breaking Changes
- 关联 Issue

要求：

1. PR 标题同样使用 Conventional Commits 格式。
2. 所有 CI 检查通过后再请求合并；合并方式为 Merge Commit。
3. 一次 PR 聚焦一个主题，避免混入无关改动或格式化噪声。
4. 不要提交 `node_modules/`、`dist/`、个人配置、真实知识库文章或任何密钥。
5. 涉及界面或交互的改动，请在 PR 中附上截图或简要说明手动验证步骤。

## 代码风格

- 使用原生 ES Modules 编写扩展与现代 JavaScript；保持 `src/` 与 `test/` 现有风格一致（缩进、引号、命名）。
- 共享逻辑放在 `src/lib/`，页面注入代码放在 `src/content.js`，弹窗与设置页逻辑分别放在 `popup.*` 和 `options.*`。
- 新增行为请补充对应测试，优先覆盖纯函数与可离线验证的逻辑。

## 许可证

提交贡献即表示你同意以 [MIT License](LICENSE) 授权你的改动。
