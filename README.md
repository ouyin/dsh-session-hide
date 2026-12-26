# dsh-session-hide

一个 DSH（DeepSeek Harness）插件：在会话的右键菜单里增加 **隐藏会话** 和 **永久删除已归档会话** 两个操作，并让「上下文洞察（dsh-context）」同步隐藏/移除对应会话。

[![npm version](https://img.shields.io/npm/v/dsh-session-hide.svg)](https://www.npmjs.com/package/dsh-session-hide)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![GitHub](https://img.shields.io/badge/GitHub-ouyin%2Fdsh--session-hide-181717?logo=github)](https://github.com/ouyin/dsh-session-hide)

**GitHub 仓库**：<https://github.com/ouyin/dsh-session-hide> （欢迎 star / 提 issue）

## 截图

| 右键菜单：隐藏会话 | 隐藏成功，可点「显示」恢复 |
|---|---|
| ![右键菜单：隐藏会话](https://cdn.jsdelivr.net/npm/dsh-session-hide@0.1.4/docs/screenshots/menu-hide.png) | ![隐藏成功的 Toast](https://cdn.jsdelivr.net/npm/dsh-session-hide@0.1.4/docs/screenshots/toast-hide.png) |

| 归档会话菜单：永久删除 | 删除确认框 |
|---|---|
| ![已归档会话菜单](https://cdn.jsdelivr.net/npm/dsh-session-hide@0.1.4/docs/screenshots/menu-delete.png) | ![永久删除确认框](https://cdn.jsdelivr.net/npm/dsh-session-hide@0.1.4/docs/screenshots/confirm.png) |

## 功能

### 隐藏会话（可恢复）

- 任何会话（包括当前打开的会话）的右键菜单里都有「隐藏会话」，不需要先归档。
- 隐藏后：侧栏会话行消失，上下文洞察（dsh-context）的总览/统计也不再包含它；日志保留。
- 恢复显示：隐藏成功提示里的「显示」按钮；或任意会话/工作区菜单里的「显示已隐藏的会话」；或命令 `/unhide-all-sessions`、`/unhide-session <id>`。
- 隐藏集合保存在 `$DSH_HOME/storages/archived-session-cleanup-hidden.json`，重启后仍保持隐藏。

### 永久删除已归档会话

- 侧栏筛选选「仅显示已归档」或「全部对话（显示已归档）」，打开已归档会话的右键菜单 →「永久删除已归档会话…」。
- 确认后删除：会话日志目录、投影缓存、dsh-context 总览缓存条目、归档标记与工作区记账，并把会话从 Host 内存 Store 里 detach；侧栏和上下文洞察都会同步消失。
- 不可恢复；仅对已归档会话显示；当前正在打开的已归档会话不显示删除项（先打开别的会话再删）。
- 若日志已先被删、但内存里仍有残留（幽灵会话），可在任意会话的输入框运行 `/purge-archived-session <session-id>` 清理。

## 安装

- DSH 插件页 →「添加插件」→ 输入 `dsh-session-hide`（或安装 `npm pack` 产出的 `.tgz` / 本目录）。
- GitHub 源码：<https://github.com/ouyin/dsh-session-hide>
- 安装后启用该 bundle，刷新页面或重进会话。
- 需要 DSH 0.3.0-rc.5（`engines.dsh: ^0.3.0-rc.5`）。

## 斜杠命令

`/hide-session <id>`、`/unhide-session <id>`、`/unhide-all-sessions`、`/list-hidden-sessions`、`/purge-archived-session <id>`

## 说明与限制（实验性）

- 插件用到了 DSH 的内部机制（session store 的 `entry.detach()`、包装 `ctx.sessions.list` / `ctx.sessionPersistence.list` / `ctx.sessionQuery.listSessions`、`connection.fetch` 路由 `/api/archived-session-cleanup/hide` 等），DSH 升级后可能失效。
- 隐藏后需要重新进入上下文洞察（或刷新页面）才会重新取数显示最新状态。
- 删除归档会话的确认框是浏览器原生 confirm。
- 隐藏/删除操作会在当前会话日志里留下 `command/run`、`command/done` 记录（不会发起模型请求）。

## License

MIT — see [LICENSE](LICENSE).

---

# English

A DSH (DeepSeek Harness) plugin that adds **Hide session** and **Permanently delete
archived session** actions to the session context menu, and also hides/removes the
session from the 上下文洞察 (dsh-context) overview.

- **Hide session (reversible)**: offered on every session, including the open one.
  The session disappears from the sidebar and from the dsh-context overview; its
  log is kept. Restore via the toast's 显示 action, the 显示已隐藏的会话 menu entry,
  or `/unhide-all-sessions` / `/unhide-session <id>`.
- **Permanently delete an archived session**: choose 仅显示已归档 or 全部对话（显示已归档）
  in the sidebar filter, open the archived session's menu, choose 永久删除已归档会话….
  Removes the log directory, projection cache, dsh-context cache entries, archive
  marker, workspace accounting, and detaches the live Session from the Host store.
  It cannot be undone. Not offered on the currently open session.
- **Install**: DSH Plugins page → Add plugin → `dsh-session-hide`
  (or install the `.tgz` from `npm pack`). Requires DSH 0.3.0-rc.5
  (`engines.dsh: ^0.3.0-rc.5`).
- **Experimental**: relies on internal DSH mechanics (`ctx.sessions` store entries,
  wrapping Host list methods, `connection.fetch` routes) that may change in later
  DSH releases.
