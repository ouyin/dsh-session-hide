# GitHub Discussion 草稿（deepseek-ai/deepseek-harness）

建议分类：**Ideas**（或 Show and tell，看官方仓库实际提供的分类）

标题：
> [Idea] Native support for hiding / permanently deleting sessions — and a community plugin (dsh-session-hide)

---

## 正文（英文）

Hi DSH team and community,

First, thanks for the plugin-first architecture — it made a small but useful plugin possible without touching the core.

**The pain**

DSH currently only offers "Archive". Archived sessions still appear in the sidebar filter views ("仅显示已归档" / "全部对话（显示已归档）") and are still counted in the 上下文洞察 (dsh-context) overview. There is no way to permanently remove sessions that are no longer needed.

**What I built**

`dsh-session-hide` — a community plugin (MIT, for DSH 0.3.0-rc.5):

- **Hide session (reversible)**: from any session's context menu. Hidden sessions disappear from the sidebar and from the dsh-context overview; the log is kept. Restore via the toast's "显示" button, the "显示已隐藏的会话" menu entry, or `/unhide-all-sessions`.
- **Permanently delete an archived session**: filter by "仅显示已归档" → right-click → "永久删除已归档会话…". Removes the log, projection cache, dsh-context cache entries, archive marker and workspace accounting, and detaches the live Session from the Host store.

Links: npm https://www.npmjs.com/package/dsh-session-hide · GitHub https://github.com/ouyin/dsh-session-hide · 知乎文章 https://zhuanlan.zhihu.com/p/2120162084541539030

**What I'd like to suggest**

1. Consider supporting **hide** and **delete archived session** natively in DSH (or exposing a small official API for it). Since both actions are about session management, users would benefit from having them built-in.
2. If you prefer community plugins to cover this area, it would be great if `dsh-session-hide` could be listed in a community plugin index / recommended list.

**Caveats**

It's an experimental plugin that relies on internal DSH mechanics (wrapping `ctx.sessions.list` / `ctx.sessionPersistence.list` / `ctx.sessionQuery.listSessions`, a `connection.fetch.register` route, and detaching the live Session), so it may need updating when DSH changes. Happy to adapt the code if parts of it would be useful upstream.

Thanks for reading!

---

## 正文（中文）

各位 DSH 团队和社区朋友：

首先感谢「一切皆插件」的架构——不碰核心也能做出一个小而实用的插件。

**痛点**

DSH 目前只有「归档」。归档后的会话还会出现在侧栏的筛选视图里（「仅显示已归档」/「全部对话（显示已归档）」），也仍然被「上下文洞察（dsh-context）」统计。那些不再需要的会话没有办法永久删掉。

**我做了什么**

`dsh-session-hide` —— 一个社区插件（MIT，适配 DSH 0.3.0-rc.5）：

- **隐藏会话（可恢复）**：任意会话右键 →「隐藏会话」。隐藏后从侧栏和 dsh-context 总览中消失，日志保留；点提示里的「显示」、菜单「显示已隐藏的会话」或 `/unhide-all-sessions` 可恢复。
- **永久删除已归档会话**：筛选「仅显示已归档」→ 右键 →「永久删除已归档会话…」。日志、投影缓存、dsh-context 缓存、归档标记、工作区记账都会清掉，并把 Host 内存里的 Session detach。

链接：npm https://www.npmjs.com/package/dsh-session-hide · GitHub https://github.com/ouyin/dsh-session-hide · 知乎 https://zhuanlan.zhihu.com/p/2120162084541539030

**两点建议**

1. 考虑在 DSH 原生支持**隐藏**和**删除已归档会话**（或开放一个小的官方 API 来做这件事）。这两个都是会话管理的基础操作，内置会方便很多。
2. 如果希望由社区插件来覆盖这类需求，也可以考虑把 `dsh-session-hide` 收录进社区插件索引 / 推荐列表。

**说明**

这是一个实验性插件，用到了部分 DSH 内部机制（包装 `ctx.sessions.list`、`ctx.sessionPersistence.list`、`ctx.sessionQuery.listSessions`，`connection.fetch.register` 路由，detach Session 等），DSH 升级后可能需要适配。如果其中有些代码对上游有用，很乐意配合调整。

感谢阅读！
