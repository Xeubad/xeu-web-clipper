# Changelog

本文件记录项目的显著改动，格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。Git 标签与 GitHub Release 使用三段式 `vX.Y.Z`，具体增量由 Agent 按仓库 `AGENTS.md` 规则决定。

## [Unreleased]

### Changed

- 版本号规则明确为三段式、非负整数不补零，并约定首次发版默认 `v0.1.0`

## [0.2.2] - 2026-12-29

### Added

- README 增加项目 Logo、CI / License / Version 等徽章和完整的安装、配置、开发说明
- 新增 `CONTRIBUTING.md`、`SECURITY.md`、`CODE_OF_CONDUCT.md` 与中文 Issue / Pull Request 模板
- 新增 `AGENTS.md`，记录仓库开发规范与 `vX.Y.Z` 三段式版本规则
- 新增 Dependabot 配置，定期检查 npm 与 GitHub Actions 依赖
- CI 增加 Node.js 22 / 24 测试矩阵和 `ci` 汇总检查，便于分支保护统一校验

### Changed

- 完善仓库元数据（许可证字段、主页、Issues、主题标签与合并策略）
- `.gitignore` 补充 `.scratch/`、`*.local.*`、`.env.local`
- 升级 GitHub Actions 与依赖：`actions/checkout` v7、`actions/setup-node` v7、`pnpm/action-setup` v6、`esbuild` 0.28.2、`linkedom` 0.18.15、`turndown` 7.2.5

## [0.2.1]

### Added

- Chrome / Edge Manifest V3 网页剪藏扩展，支持 Readability 正文提取与 Turndown GFM 转换
- 支持编辑标题、作者、日期、标签与 frontmatter 模板
- 支持多保存位置：默认子目录、常用路径、多个自定义目录与系统下载目录
- 支持「选中内容」提取、重名处理与本地脱敏
- 默认将原文写入知识库的 `content/原始资料/收件箱/`
- 提供正文提取测试、弹窗保存位置测试和 `pnpm build` 构建流程
