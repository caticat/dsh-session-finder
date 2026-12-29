# dsh-session-finder（会话快搜）

> **已废弃**：本插件功能已完整整合至 **[dsh-session-manager](https://github.com/caticat/dsh-session-manager)**（集成会话与工作区快搜、侧栏字母排序、永久删除及工作区隐藏归档），后续不再更新。请卸载本插件并迁移至 `github:caticat/dsh-session-manager`。

[English](README.md) | 中文

为 [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness) 打造的快捷会话搜索浮层插件，在搜索框内置类 VSCode 的**「含已归档」**二态切换按钮。

![会话快搜浮层：支持空格多词高亮与内置「含已归档」切换按钮](assets/screenshot-1.png)

## 核心特性

- **搜索框内嵌「含已归档」二态开关（`Alt+A` / macOS `⌥A`）**：与侧栏视图选项解耦；输入关键词后点击按钮立即刷新当前搜索结果，开关状态持久化保存（重启 DSH 后保留上次选择）。
- **空格分隔多词检索**：支持输入多个以空格分隔的关键词（如 `redis 超时`），不限顺序同时匹配标题、工作区名、Session ID 与会话正文，并高亮命中关键词。
- **相关度 + 活跃优先 + 最近更新排序 & 精确更新时间展示**：按「标题完全匹配 > 标题含全部词（不区分开头/中间）> 跨字段命中 > 工作区/ID > 正文命中」分层，同层级内活跃会话优先于已归档，再按最后更新时间倒序；每行右侧显示带 `HH:mm` 的时间/日期（悬停显示完整 `YYYY-MM-DD HH:mm`）。
- **已归档会话一键恢复并打开**：选中已归档结果按回车或点击，自动取消归档并打开对话。
- **零冲突共存 + 桌面端可选一键接管 `Ctrl+K`**：
  - 默认快捷键 `Ctrl+Shift+K`（macOS `Cmd+Shift+K`），并在侧栏「新会话」旁提供紧凑搜索按钮。
  - 桌面端浮层右下角支持一键「设为 Ctrl+K / 还原原生 Ctrl+K」（换绑前自动检测第三方快捷键冲突）。

## 安装

### DSH CLI

```sh
dsh plugin --profile web add github:caticat/dsh-session-finder
```

### DSH Desktop

在应用内打开 **插件 → 添加插件**，输入 `github:caticat/dsh-session-finder` 或选择本地目录安装。

## 兼容性

- 已在 DeepSeek Harness `0.2.2-rc.5` 上验证（`engines.dsh`: `>=0.2.2-rc.1 <0.3.0`）。
- 纯前端 UI 插件包（`dsh.bundle` + `dsh.client`），零外部运行依赖，不发起任何外部网络请求。

## 许可

[MIT](LICENSE)
