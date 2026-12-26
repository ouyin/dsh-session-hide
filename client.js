window.__ModuleLoader__.load({
  id: 'dsh-session-hide',
  factory() {
    const NS = 'archivedSessionCleanup'
    const zh = {
      action: '永久删除已归档会话…',
      hide: '隐藏会话',
      showAll: '显示已隐藏的会话',
      confirm: '永久删除已归档会话“{title}”？\n\n该会话的日志与缓存将被删除，无法恢复。',
      noCurrent: '请先打开任意其他会话，再执行此操作。',
      failed: '操作失败：{message}',
      failure: '永久删除失败，请重试',
      hideFailure: '隐藏会话失败，请重试',
      deleted: '已永久删除已归档会话“{title}”',
      hiddenToast: '已隐藏会话“{title}”',
      show: '显示',
      shownAll: '已显示全部已隐藏的会话',
    }
    const en = {
      action: 'Permanently delete archived session…',
      hide: 'Hide session',
      showAll: 'Show hidden sessions',
      confirm: 'Permanently delete archived session “{title}”?\n\nIts log and caches will be removed. This cannot be undone.',
      noCurrent: 'Open any other session first, then run this action from the session menu.',
      failed: 'Action failed: {message}',
      failure: 'Could not permanently delete the archived session. Try again.',
      hideFailure: 'Could not hide the session. Try again.',
      deleted: 'Permanently deleted archived session “{title}”',
      hiddenToast: 'Session hidden: “{title}”',
      show: 'Show',
      shownAll: 'All hidden sessions are shown again',
    }

    return {
      inject: ['contextMenus', 'remote', 'remote.commands', 'uiSession', 'workspaces', 'sessions', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'archived-session-cleanup: dictionaries')
        const t = ctx.locale.bind(NS)

        const runCommand = async (line) => {
          const binding = ctx.uiSession.current.getSnapshot()
          const currentSessionId = binding && binding.key
          if (!currentSessionId) throw new Error(t('noCurrent'))
          const result = await ctx.remote.commands.execute(currentSessionId, line, [])
          if (!result.ok) {
            throw new Error(t('failed', { message: result.error?.message || result.error?.code || 'unknown' }))
          }
          const outcome = result.value && result.value.result
          if (!outcome || outcome.kind !== 'success') {
            throw new Error(outcome?.text || t('failed', { message: 'unknown' }))
          }
          return outcome
        }

        const refreshSessions = async () => {
          try {
            await ctx.sessions.refresh()
          } catch {
            /* the list also refreshes on reconnect */
          }
        }

        const removeArchived = async (target) => {
          const title = target.displayTitle || target.sessionId
          const binding = ctx.uiSession.current.getSnapshot()
          if (!(binding && binding.key)) {
            ctx.contextMenus.notify(t('noCurrent'), false)
            return
          }
          if (!window.confirm(t('confirm', { title }))) return
          await runCommand('/purge-archived-session ' + target.sessionId)
          ctx.contextMenus.notify(t('deleted', { title }), true)
        }

        const postHideApi = async (payload) => {
          const response = await fetch('api/archived-session-cleanup/hide', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload),
          })
          let data = null
          try {
            data = await response.json()
          } catch {
            data = null
          }
          if (!response.ok || !data || data.ok !== true) {
            throw new Error((data && data.error) || ('HTTP ' + response.status))
          }
          return data
        }

        const hideSession = async (target) => {
          const title = target.displayTitle || target.sessionId
          await postHideApi({ action: 'hide', sessionId: target.sessionId })
          await refreshSessions()
          ctx.contextMenus.notify(t('hiddenToast', { title }), true, {
            label: t('show'),
            run: async () => {
              await postHideApi({ action: 'unhide', sessionId: target.sessionId })
              await refreshSessions()
            },
            failureLabel: t('hideFailure'),
          })
        }

        const showHidden = async () => {
          await postHideApi({ action: 'unhide-all' })
          await refreshSessions()
          ctx.contextMenus.notify(t('shownAll'), true)
        }

        ctx.effect(() => ctx.contextMenus.register({
          id: 'archived-session-cleanup',
          target: 'session',
          order: 700,
          observe: () => [ctx.workspaces.list, ctx.uiSession.current, ctx.locale],
          resolve: (target) => {
            const snapshot = ctx.workspaces.list.getSnapshot()
            if (!snapshot.archivedSessionIds.includes(target.sessionId)) return []
            const current = ctx.uiSession.current.getSnapshot()
            if (current && current.key === target.sessionId) return []
            return [{
              id: 'delete-archived',
              label: t('action'),
              danger: true,
              separatorBefore: true,
              failureLabel: t('failure'),
              run: () => removeArchived(target),
            }]
          },
        }), 'archived-session-cleanup: session menu')

        ctx.effect(() => ctx.contextMenus.register({
          id: 'archived-session-cleanup-hide',
          target: 'session',
          order: 650,
          observe: () => [ctx.uiSession.current, ctx.locale],
          resolve: (target) => {
            return [
              {
                id: 'hide-session',
                label: t('hide'),
                failureLabel: t('hideFailure'),
                run: () => hideSession(target),
              },
              {
                id: 'show-hidden-sessions',
                label: t('showAll'),
                separatorBefore: true,
                run: () => showHidden(),
              },
            ]
          },
        }), 'archived-session-cleanup: hide session menu')

        ctx.effect(() => ctx.contextMenus.register({
          id: 'archived-session-cleanup-unhide',
          target: 'workspace',
          order: 900,
          observe: () => [ctx.locale],
          resolve: () => [{
            id: 'show-hidden-sessions',
            label: t('showAll'),
            run: () => showHidden(),
          }],
        }), 'archived-session-cleanup: workspace show-hidden menu')
      },
    }
  },
})
