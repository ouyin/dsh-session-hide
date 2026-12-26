# DSH 会话太多？我写了个插件：一键隐藏 / 永久删除，上下文洞察同步消失

用 DeepSeek Harness（DSH）久了，你会发现两个很烦的小问题：

1. **会话只会越来越多，删不掉**。官方只提供「归档」——归档后会话还在，筛选「全部对话（显示已归档）」或者「仅显示已归档」还是能翻到它。工作里那些临时测试、跑废了的会话，积少成多。
2. **归档了，「上下文洞察」里还在统计**。装过第三方 dsh-context 插件的同学应该懂：会话卡片、Token 统计、会话列表那里，被归档的会话依然占着一块位置。

我干脆自己写了一个 DSH 插件：**dsh-session-hide**（中文名「会话隐藏与清理」）。

## 它能干什么

### 隐藏会话（可恢复）

- 任意会话的右键菜单里多了一个 **「隐藏会话」**，当前正在聊的也可以隐藏；
- 隐藏后：侧栏里消失，**上下文洞察（dsh-context）里也同步消失**；
- 日志保留，随时能恢复：
  - 隐藏成功的提示里点 **「显示」**；
  - 或任意会话 / 工作区右键菜单点 **「显示已隐藏的会话」**；
  - 或命令 `/unhide-all-sessions`。

> 适合：暂时不想看到、但以后可能还要翻的会话。

### 永久删除已归档会话

- 筛选「仅显示已归档」→ 右键已归档会话 → **「永久删除已归档会话…」**；
- 确认后一次性清掉：会话日志、投影缓存、上下文洞察缓存、归档标记和工作区记账；
- 删除前有确认框，**不可恢复**；
- 删除后侧栏和上下文洞察都会同步移除。

> 适合：确定不要了的废弃会话。

## 安装

- 在 DSH 的「插件 → 添加插件」里填 `dsh-session-hide`
- 或者：`npm install dsh-session-hide`
- npm 包：<https://www.npmjs.com/package/dsh-session-hide>
- GitHub 仓库：<https://github.com/ouyin/dsh-session-hide>

适用版本：DSH 0.3.0-rc.5（`engines.dsh: ^0.3.0-rc.5`），MIT 协议，源码开源。

## 实现上的一点分享（给技术同学）

- 纯 DSH bundle：`dsh.bundle.patch` + `dsh.client`，Host 侧是普通 ESM 插件，Client 侧用 `contextMenus` 注册会话菜单操作；
- 隐藏集合存在本地 JSON 里，Host 侧对 `ctx.sessions.list`、`ctx.sessionPersistence.list` 和 `ctx.sessionQuery.listSessions` 做了包装过滤——因为 dsh-context 在加载时就把 `listSessions` 缓存了下来，只过滤最外层是不够的；
- 隐藏/恢复走插件自己注册的 HTTP 路由（`connection.fetch.register`），所以不要求「当前必须打开一个会话」；
- 永久删除除了删文件，还要把 Host 内存 store 里的 Session detach 掉，才会从侧栏和上下文洞察里真正消失；
- 注意：这些是 DSH 的内部机制，升级后可能失效，所以我是按「实验性」插件发布的，README 里也写了风险。

## 注意事项

- 这是社区插件，非官方出品；
- 用到了部分 DSH 内部 API，升级大版本后可能需要适配；
- 屏幕上看到的截图来自实测：归档菜单、确认框、以及隐藏成功后的提示。

如果你也在用 DSH，欢迎试试，顺手 star 一下或者提个 issue：

- npm：<https://www.npmjs.com/package/dsh-session-hide>
- GitHub：<https://github.com/ouyin/dsh-session-hide>

---

截图占位（发布时上传）：`docs/screenshots/menu-hide.png`、`menu-delete.png`、`confirm.png`、`toast-hide.png`
