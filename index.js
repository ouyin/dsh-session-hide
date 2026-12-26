/**
 * Host half of the archived session cleanup bundle.
 *
 * The core keeps archived sessions forever; this plugin adds a user command
 * that permanently removes one archived session: its stored log, its
 * projection cache, its overview-cache entries, its archive marker and its
 * workspace accounting slot. The Client half calls this command from the
 * session context menu.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const name = 'archived-session-cleanup'
export const inject = ['commands', 'workspaceRegistry']

const COMMAND_NAME = 'purge-archived-session'
const SESSION_ID = /^session-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

function dshHome() {
  return process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
}

function hiddenFile() {
  return path.join(dshHome(), 'storages', 'archived-session-cleanup-hidden.json')
}

function readHidden() {
  try {
    const data = JSON.parse(readFileSync(hiddenFile(), 'utf8'))
    return Array.isArray(data) ? data.filter(id => typeof id === 'string') : []
  } catch {
    return []
  }
}

function writeHidden(ids) {
  const file = hiddenFile()
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify([...new Set(ids)]))
}

function hideSessionId(sessionId) {
  const hidden = readHidden()
  if (!hidden.includes(sessionId)) writeHidden([...hidden, sessionId])
  removeOverviewEntries(sessionId)
}

function unhideSessionId(sessionId) {
  writeHidden(readHidden().filter(id => id !== sessionId))
}

function unhideAllSessions() {
  const count = readHidden().length
  if (count > 0) writeHidden([])
  return count
}

/**
 * Hide selected sessions from Host session lists. Both the sidebar list
 * (api-session-controller) and the dsh-context overview read
 * `ctx.sessionQuery.listSessions`, so filtering that method hides a session
 * from both places without touching its stored log.
 */
function installHiddenFilter(ctx) {
  if (typeof ctx.get !== 'function') return
  const wrapList = (service, method, idOf, label, isAsync) => {
    if (!service || typeof service[method] !== 'function') return
    let original = service[method]
    let guard = 0
    while (original && original.__archivedSessionCleanupHidden && guard++ < 16) {
      if (original.__archivedSessionCleanupOriginal) {
        original = original.__archivedSessionCleanupOriginal
        continue
      }
      // A wrapper installed by an earlier plugin generation may not carry
      // the back-pointer; recover the original class method from the prototype.
      const proto = Object.getPrototypeOf(service)
      const protoFn = proto ? proto[method] : undefined
      if (typeof protoFn === 'function' && protoFn !== original && !protoFn.__archivedSessionCleanupHidden) {
        original = protoFn
      }
      break
    }
    const applyFilter = (records) => {
      let hidden
      try {
        hidden = new Set(readHidden())
      } catch {
        return records
      }
      if (hidden.size === 0 || !Array.isArray(records)) return records
      return records.filter(record => !hidden.has(idOf(record)))
    }
    const patched = isAsync
      ? async function (...args) {
        return applyFilter(await original.apply(this, args))
      }
      : function (...args) {
        return applyFilter(original.apply(this, args))
      }
    patched.__archivedSessionCleanupHidden = true
    patched.__archivedSessionCleanupOriginal = original
    service[method] = patched
    ctx.effect(() => () => {
      if (service[method] === patched) service[method] = original
    }, `archived-session-cleanup: hidden filter (${label})`)
  }
  // The session controller and dsh-context call sessionQuery.listSessions
  // through captures taken before this plugin loaded, so filter the lower
  // layers they resolve at call time as well.
  wrapList(ctx.get('sessionQuery'), 'listSessions', r => r?.header?.id ?? r?.id, 'sessionQuery', true)
  wrapList(ctx.get('sessions'), 'list', s => s?.id, 'sessions', false)
  wrapList(ctx.get('sessionPersistence'), 'list', r => r?.header?.id ?? r?.id, 'sessionPersistence', true)
}

/** Remove every stored log directory named after this session. */
function removeSessionLogs(sessionId) {
  const root = path.join(dshHome(), 'sessions')
  let entries = []
  try {
    entries = readdirSync(root, { withFileTypes: true })
  } catch {
    return 0
  }
  let removed = 0
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const workspaceDir = path.join(root, entry.name)
    const sessionDir = path.join(workspaceDir, sessionId)
    if (!existsSync(sessionDir)) continue
    rmSync(sessionDir, { recursive: true, force: true })
    removed += 1
    try {
      if (readdirSync(workspaceDir).length === 0) rmSync(workspaceDir, { recursive: true, force: true })
    } catch {
      /* an empty leftover directory is harmless */
    }
  }
  return removed
}

function hasSessionLog(sessionId) {
  const root = path.join(dshHome(), 'sessions')
  let entries = []
  try {
    entries = readdirSync(root, { withFileTypes: true })
  } catch {
    return false
  }
  return entries.some(entry => entry.isDirectory() && existsSync(path.join(root, entry.name, sessionId)))
}

function removeProjectionCache(sessionId) {
  const file = path.join(dshHome(), 'storages', 'session_projcache', 'sessions', `${sessionId}.json`)
  if (existsSync(file)) rmSync(file, { force: true })
}

/** Drop this session from the optional context-overview cache when that plugin is present. */
function removeOverviewEntries(sessionId) {
  const dir = path.join(dshHome(), 'storages', 'dsh-context', 'overview-cache.v3')
  let files = []
  try {
    files = readdirSync(dir).filter(file => file.endsWith('.json'))
  } catch {
    return
  }
  for (const file of files) {
    const target = path.join(dir, file)
    try {
      const data = JSON.parse(readFileSync(target, 'utf8'))
      if (!data || !Array.isArray(data.sessions)) continue
      const kept = data.sessions.filter(item => item?.materialization?.facts?.id !== sessionId)
      if (kept.length === data.sessions.length) continue
      data.sessions = kept
      data.savedAt = Date.now()
      writeFileSync(target, JSON.stringify(data))
    } catch {
      /* an unreadable cache file must not block deletion */
    }
  }
}

async function purgeArchivedSession(ctx, sessionId) {
  const registry = ctx.workspaceRegistry
  const archived = registry.archivedSessionIds.includes(sessionId)
  let liveEntry
  try {
    const sessions = ctx.get('sessions')
    liveEntry = sessions && sessions.store && typeof sessions.store.get === 'function'
      ? sessions.store.get(sessionId)
      : undefined
  } catch {
    liveEntry = undefined
  }
  // A session whose log was already deleted but that is still held in Host
  // memory can also be cleaned up by its id (residual cleanup).
  if (!archived && !(liveEntry !== undefined && !hasSessionLog(sessionId))) {
    return { kind: 'error', text: '该会话不在已归档列表中，已取消删除。' }
  }

  // Remove the live Session from the Host store first: session lists and the
  // dsh-context overview are derived from it, so they drop the session too.
  let detachedLive = false
  if (liveEntry && typeof liveEntry.detach === 'function') {
    try {
      liveEntry.detach()
      detachedLive = true
    } catch {
      detachedLive = false
    }
  }
  await new Promise(resolve => setTimeout(resolve, 60))

  if (archived) await registry.unarchiveSession(sessionId)
  for (const workspace of registry.list()) {
    if (workspace.sessionIds.includes(sessionId)) await workspace.detachSession(sessionId)
  }
  const removedLogs = removeSessionLogs(sessionId)
  removeProjectionCache(sessionId)
  removeOverviewEntries(sessionId)
  // Fallback when the session was not in the live store: tell the Client list
  // directly so the row still disappears from the page.
  if (!detachedLive) ctx.emit('api-session/removed', sessionId)
  return {
    kind: 'success',
    text: removedLogs > 0
      ? `已永久删除已归档会话 ${sessionId}`
      : `已清除已归档会话 ${sessionId} 的残留索引（未找到日志文件）`,
  }
}

export function apply(ctx) {
  installHiddenFilter(ctx)

  // HTTP endpoint for the hide toggles: unlike a slash command it needs no
  // open session/Agent, so hiding works from a blank "选择工作区开始" page.
  const connection = ctx.get('connection')
  if (connection && connection.fetch && typeof connection.fetch.register === 'function') {
    ctx.effect(() => connection.fetch.register({
      path: '/api/archived-session-cleanup/hide',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = await request.json()
          const action = body && body.action
          const sessionId = body && body.sessionId
          if (action === 'hide') {
            if (!SESSION_ID.test(sessionId)) return Response.json({ ok: false, error: 'invalid session id' }, { status: 400 })
            hideSessionId(sessionId)
            return Response.json({ ok: true })
          }
          if (action === 'unhide') {
            if (!SESSION_ID.test(sessionId)) return Response.json({ ok: false, error: 'invalid session id' }, { status: 400 })
            unhideSessionId(sessionId)
            return Response.json({ ok: true })
          }
          if (action === 'unhide-all') {
            return Response.json({ ok: true, count: unhideAllSessions() })
          }
          return Response.json({ ok: false, error: 'unknown action' }, { status: 400 })
        } catch (error) {
          return Response.json({ ok: false, error: error instanceof Error ? error.message : String(error) }, { status: 500 })
        }
      },
    }), 'archived-session-cleanup: hide route')
  }

  ctx.effect(() => ctx.commands.register({
    name: 'hide-session',
    description: '隐藏一个会话（会话列表与上下文洞察都不再显示，可再取消隐藏）',
    input: { hint: '<会话 id>' },
    recordInput: false,
    handler: async (invocation) => {
      const target = invocation.rawInput.trim()
      if (!SESSION_ID.test(target)) return { kind: 'error', text: '无效的会话 id。' }
      const hidden = readHidden()
      if (!hidden.includes(target)) writeHidden([...hidden, target])
      removeOverviewEntries(target)
      return { kind: 'success', text: `已隐藏会话 ${target}` }
    },
  }), 'archived-session-cleanup: hide command')

  ctx.effect(() => ctx.commands.register({
    name: 'unhide-session',
    description: '取消隐藏一个会话（恢复在会话列表与上下文洞察中显示）',
    input: { hint: '<会话 id>' },
    recordInput: false,
    handler: async (invocation) => {
      const target = invocation.rawInput.trim()
      if (!SESSION_ID.test(target)) return { kind: 'error', text: '无效的会话 id。' }
      const hidden = readHidden()
      if (hidden.includes(target)) writeHidden(hidden.filter(id => id !== target))
      return { kind: 'success', text: `已取消隐藏会话 ${target}` }
    },
  }), 'archived-session-cleanup: unhide command')

  ctx.effect(() => ctx.commands.register({
    name: 'unhide-all-sessions',
    description: '显示全部已隐藏的会话',
    recordInput: false,
    handler: async () => {
      const count = readHidden().length
      if (count > 0) writeHidden([])
      return { kind: 'success', text: `已显示全部已隐藏会话（${count} 个）` }
    },
  }), 'archived-session-cleanup: unhide-all command')

  ctx.effect(() => ctx.commands.register({
    name: 'list-hidden-sessions',
    description: '列出当前已隐藏的会话 id',
    recordInput: false,
    handler: async () => {
      const hidden = readHidden()
      return { kind: 'success', text: hidden.length > 0 ? `已隐藏会话：${hidden.join(', ')}` : '当前没有已隐藏的会话。' }
    },
  }), 'archived-session-cleanup: list-hidden command')

  ctx.effect(() => ctx.commands.register({
    name: COMMAND_NAME,
    description: '永久删除一个已归档会话（由已归档会话的右键菜单调用）',
    input: { hint: '<已归档会话 id>' },
    recordInput: false,
    handler: async (invocation) => {
      const target = invocation.rawInput.trim()
      if (!SESSION_ID.test(target)) return { kind: 'error', text: '无效的已归档会话 id。' }
      if (invocation.agent?.session?.id === target) {
        return { kind: 'error', text: '不能删除当前正在使用的会话。' }
      }
      try {
        return await purgeArchivedSession(ctx, target)
      } catch (error) {
        return { kind: 'error', text: `删除失败：${error instanceof Error ? error.message : String(error)}` }
      }
    },
  }), 'archived-session-cleanup: purge command')
}
