# AGENTS.md — xeu-web-clipper 仓库规则

本文件供在此仓库工作的 AI Agent 阅读。用户未明确指定的细节，按这里的约定执行。

## 项目命令

- 安装依赖：`pnpm install --frozen-lockfile`（Node.js 22+，pnpm 9+）
- 运行测试：`pnpm test`
- 构建扩展：`pnpm build`

## 日常改动流程

- 不直接向 `main` 推送；改动走分支 → Conventional Commits 提交 → PR → CI 全绿 → Merge Commit。
- PR 标题和正文使用中文；分支保护要求 `ci` 汇总检查通过。
- 合并后核对合并 SHA，以及 `main` 上最新 GitHub Actions 是否成功。
- 修改剪藏行为、保存路径、权限、模板或配置项时，同步更新 README 和测试。
- 公开仓库不提交密钥、token、真实知识库内容或本地私有配置。

## 版本号规则（Agent 自主决定）

正式版本统一使用三段式 SemVer：Git 标签和 GitHub Release 使用 `vX.Y.Z`，`package.json` 与 `src/manifest.json` 使用 `X.Y.Z`；三个版本段都不能省略（例如 `v0.2.2` / `0.2.2`）。

当用户要求发版或明确授权发布时，由 Agent 根据上一个版本以来的变更自行决定 `X.Y.Z`，不需要再询问用户选择具体数字：

- 破坏性变更或不兼容改动：递增 `X`；
- 新增向后兼容的功能：递增 `Y`；
- 修复、文档、CI、依赖升级、重构等：递增 `Z`。

发版时必须同步更新以下版本面：

1. `package.json` 的 `version`
2. `src/manifest.json` 的 `version`
3. `README.md` 顶部的版本徽章
4. `CHANGELOG.md`：将 `[Unreleased]` 整理为 `[X.Y.Z] - YYYY-MM-DD`

发版前必须运行 `pnpm test` 和 `pnpm build`。版本提交使用 `chore: release vX.Y.Z`，并在通过 CI 的发布提交上创建 annotated tag `vX.Y.Z`；推送 tag 后，用 `CHANGELOG.md` 中对应版本段落创建 GitHub Release，标题为 `vX.Y.Z`。

已推送的 tag 和版本提交不重写、不移动、不删除（除非用户明确要求）。不要未经用户要求自行创建 release 或递增版本号。
