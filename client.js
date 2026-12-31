/**
 * dsh-opencode-go-quota — Client half.
 *
 * 槽位：sidebar.footer.action（侧栏底部常驻入口，可展开为完整卡片或收起为单行胶囊）。
 * 数据来自同源 GET /api/opencode-go-quota，密钥只留在 DSH 宿主进程。
 */
window.__ModuleLoader__.load({
  id: 'dsh-opencode-go-quota',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    const React = require('react')
    const h = React.createElement
    const { useEffect, useState } = React

    const WINDOWS = [
      ['rolling', '滚动窗口 (5h)', '5 小时'],
      ['weekly', '周窗口', '本周'],
      ['monthly', '月窗口', '本月'],
    ]
    const STORAGE_KEY = 'dsh-opencode-go-quota.collapsed'
    const T = {
      bg: 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,.06))',
      border: 'var(--dsw-alias-border-l1, rgba(127,127,127,.18))',
      label: 'var(--dsw-alias-label-primary, inherit)',
      secondary: 'var(--dsw-alias-label-secondary, rgba(127,127,127,.75))',
      hover: 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.1))',
      ok: 'var(--dsw-alias-state-success-primary, #16a34a)',
      warn: 'var(--dsw-alias-state-warn-primary, #d97706)',
      err: 'var(--dsw-alias-state-error-primary, #dc2626)',
    }

    const CSS = `
      .qg-card { width: 100%; padding: 9px 10px 7px; border: 1px solid ${T.border}; border-radius: 10px; color: ${T.label}; font-size: 12px; line-height: 16px; box-sizing: border-box; }
      .qg-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
      .qg-head-left { display: flex; align-items: baseline; gap: 6px; }
      .qg-title { font-size: 13px; font-weight: 600; }
      .qg-domain { font-size: 11px; color: ${T.secondary}; }
      .qg-actions { display: flex; align-items: center; gap: 1px; flex: 0 0 auto; }
      .qg-icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; padding: 0; border: 0; border-radius: 6px; background: transparent; color: ${T.secondary}; font-family: inherit; cursor: pointer; }
      .qg-icon-btn:hover { background: ${T.hover}; color: ${T.label}; }
      .qg-status { display: flex; align-items: center; gap: 6px; margin: 7px 0 9px; font-size: 12px; color: ${T.secondary}; }
      .qg-status::before { content: ""; width: 6px; height: 6px; border-radius: 999px; background: ${T.ok}; }
      .qg-status.is-error::before { background: ${T.err}; }
      .qg-rows { display: grid; gap: 11px; }
      .qg-row { display: grid; gap: 5px; }
      .qg-row-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
      .qg-name { font-size: 12px; }
      .qg-right { display: flex; align-items: center; gap: 8px; white-space: nowrap; }
      .qg-pct { font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
      .qg-time { font-size: 11px; font-variant-numeric: tabular-nums; color: ${T.secondary}; }
      .qg-bar { height: 6px; border-radius: 999px; overflow: hidden; background: ${T.hover}; }
      .qg-fill { height: 100%; border-radius: 999px; }
      .qg-footer { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 11px; }
      .qg-text-btn { padding: 2px 6px; border: 0; border-radius: 6px; background: transparent; color: ${T.secondary}; font-family: inherit; font-size: 11px; cursor: pointer; }
      .qg-text-btn:hover { background: ${T.hover}; color: ${T.label}; }
      .qg-sync { font-size: 11px; color: ${T.secondary}; }
      .qg-meta { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 7px; font-size: 11px; color: ${T.secondary}; }
      .qg-link { padding: 0; border: 0; background: transparent; font-family: inherit; font-size: 11px; color: ${T.secondary}; cursor: pointer; }
      .qg-link:hover { color: ${T.label}; text-decoration: underline; }
      .qg-chip { display: flex; align-items: center; gap: 7px; width: 100%; padding: 4px 8px; border-radius: 8px; color: ${T.label}; font-size: 12px; cursor: pointer; box-sizing: border-box; }
      .qg-chip:hover { background: ${T.hover}; }
      .qg-chip-dot { width: 6px; height: 6px; border-radius: 999px; background: ${T.ok}; flex: 0 0 auto; }
      .qg-chip-label { font-weight: 500; }
      .qg-chip-value { font-weight: 600; font-variant-numeric: tabular-nums; }
      .qg-detail-view { display: grid; gap: 10px; }
      .qg-detail-body { display: grid; gap: 8px; }
      .qg-detail-item { padding-bottom: 8px; border-bottom: 1px solid ${T.border}; }
      .qg-detail-item:last-child { padding-bottom: 0; border-bottom: 0; }
      .qg-detail-head { display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 600; }
      .qg-detail-when { margin-top: 2px; font-size: 11px; font-variant-numeric: tabular-nums; color: ${T.secondary}; }
    `

    const remaining = (meter) =>
      meter && Number.isFinite(meter.percent)
        ? Math.max(0, Math.min(100, Math.round((100 - meter.percent) * 10) / 10))
        : null

    const colorFor = (left) =>
      left <= 20 ? T.err : left <= 50 ? T.warn : T.ok

    const fullDate = (iso) => {
      const d = new Date(iso)
      return Number.isNaN(d.getTime()) ? '未知' : d.toLocaleString('zh-CN', { hour12: false })
    }

    const shortReset = (iso) => {
      const ms = Date.parse(iso) - Date.now()
      if (!Number.isFinite(ms)) return '—'
      if (ms <= 0) return '已重置'
      const mins = Math.floor(ms / 60000)
      if (mins < 60) return `${mins}m`
      const hours = Math.floor(mins / 60)
      const days = Math.floor(hours / 24)
      if (days > 0) return `${days}d${hours % 24}h`
      const remMins = mins % 60
      return remMins ? `${hours}h${remMins}m` : `${hours}h`
    }

    const sinceSync = (ts) => {
      if (!ts) return '—'
      const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
      if (sec < 60) return '刚刚'
      if (sec < 3600) return `${Math.floor(sec / 60)} 分钟前`
      return `${Math.floor(sec / 3600)} 小时前`
    }

    function FooterEntry() {
      const [collapsed, setCollapsed] = useState(() => {
        try { return localStorage.getItem(STORAGE_KEY) === '1' } catch { return false }
      })
      const [detailsView, setDetailsView] = useState(false)
      const [data, setData] = useState(null)
      const [lastSync, setLastSync] = useState(0)
      const [, setTick] = useState(0)

      const setCollapsedState = (next) => {
        setCollapsed(next)
        if (!next) setDetailsView(false)
        try { localStorage.setItem(STORAGE_KEY, next ? '1' : '0') } catch {}
      }

      const load = async (force = false) => {
        try {
          const res = await fetch('/api/opencode-go-quota' + (force ? '?force=1' : ''), { credentials: 'same-origin' })
          if (res.ok) setData(await res.json())
          else setData({ error: `接口返回 ${res.status}` })
        } catch {
          setData({ error: '额度接口请求失败' })
        }
        setLastSync(Date.now())
      }

      useEffect(() => {
        load()
        const poll = setInterval(() => load(), 60_000)
        const clock = setInterval(() => setTick((t) => t + 1), 30_000)
        return () => { clearInterval(poll); clearInterval(clock) }
      }, [])

      const error = data?.error
      const monthlyLeft = remaining(data?.monthly)
      const chipColor = error ? T.err : colorFor(monthlyLeft ?? 0)

      const actions = h('div', { className: 'qg-actions' },
        h('button', {
          type: 'button', className: 'qg-icon-btn', title: '收起',
          onClick: () => setCollapsedState(true),
        }, '⌄'),
        h('button', {
          type: 'button', className: 'qg-icon-btn', title: '刷新额度',
          onClick: () => load(true),
        }, '↻'),
      )

      if (collapsed) {
        return h('div', {
          className: 'qg-chip',
          title: '展开 OpenCode Go 用量',
          onClick: () => setCollapsedState(false),
        },
          h('span', { className: 'qg-chip-dot', style: { background: chipColor } }),
          h('span', { className: 'qg-chip-label' }, 'OpenCode GO'),
          h('span', {
            className: 'qg-chip-value',
            style: { color: chipColor },
          }, error ? '额度不可用' : monthlyLeft === null ? '剩余 —' : `月剩余 ${Math.round(monthlyLeft)}%`),
        )
      }

      if (detailsView) {
        return h('div', { className: 'qg-card' },
          h('div', { className: 'qg-detail-view' },
            h('div', { className: 'qg-head' },
              h('button', {
                type: 'button', className: 'qg-text-btn', title: '返回用量视图',
                onClick: () => setDetailsView(false),
              }, '← 返回'),
              actions,
            ),
            h('div', { className: 'qg-detail-body' },
              error || !data
                ? h('div', { className: 'qg-detail-when' }, error ? `额度不可用 · ${error}` : '额度加载中…')
                : WINDOWS.map(([key, , fullLabel]) => {
                  const meter = data[key]
                  const left = remaining(meter)
                  const color = colorFor(left ?? 0)
                  return h('div', { key, className: 'qg-detail-item' },
                    h('div', { className: 'qg-detail-head' },
                      h('span', null, fullLabel),
                      h('span', { style: { color } }, left === null ? '—' : `剩余 ${Math.round(left)}%`),
                    ),
                    h('div', { className: 'qg-detail-when' },
                      meter?.resetsAt ? `重置时间：${fullDate(meter.resetsAt)}` : '重置时间未知',
                    ),
                  )
                }),
            ),
          ),
        )
      }

      const monthlyReset = data?.monthly?.resetsAt
      const monthlyDate = monthlyReset ? new Date(monthlyReset) : null
      const estimate = monthlyDate && !Number.isNaN(monthlyDate.getTime())
        ? `预计可用至 ${monthlyDate.getMonth() + 1}月${monthlyDate.getDate()}日`
        : '预计可用至 —'

      return h('div', { className: 'qg-card' },
        h('div', { className: 'qg-head' },
          h('div', { className: 'qg-head-left' },
            h('span', { className: 'qg-title' }, 'OpenCode Go 用量'),
            h('span', { className: 'qg-domain' }, 'opencode.ai'),
          ),
          actions,
        ),
        h('div', { className: 'qg-status' + (error ? ' is-error' : '') },
          error ? `连接异常 · ${error}` : data ? '已连接' : '连接中…',
        ),
        h('div', { className: 'qg-rows' },
          error || !data
            ? h('div', { className: 'qg-detail-when' }, error ? `额度不可用 · ${error}` : '额度加载中…')
            : WINDOWS.map(([key, label, fullLabel]) => {
              const meter = data[key]
              const left = remaining(meter)
              const color = colorFor(left ?? 0)
              const reset = shortReset(meter?.resetsAt)
              const full = meter?.resetsAt ? `${fullLabel}重置：${fullDate(meter.resetsAt)}` : `${fullLabel}重置时间未知`
              return h('div', { key, className: 'qg-row' },
                h('div', { className: 'qg-row-top' },
                  h('span', { className: 'qg-name' }, label),
                  h('span', { className: 'qg-right' },
                    h('span', { className: 'qg-pct', style: { color } }, left === null ? '剩余 —' : `剩余 ${Math.round(left)}%`),
                    h('span', { className: 'qg-time', title: full }, `⏱ ${reset}`),
                  ),
                ),
                h('div', {
                  className: 'qg-bar',
                  title: left === null ? `${fullLabel}：额度暂不可用` : `${fullLabel}：剩余 ${left}%，已用 ${Math.round((100 - left) * 10) / 10}%`,
                },
                  h('div', { className: 'qg-fill', style: { width: left === null ? '0%' : `${left}%`, backgroundColor: color } }),
                ),
              )
            }),
        ),
        h('div', { className: 'qg-footer' },
          h('button', { type: 'button', className: 'qg-text-btn', onClick: () => load(true) }, '↻ 刷新'),
          h('span', { className: 'qg-sync' }, `上次同步 ${sinceSync(lastSync)}`),
        ),
        h('div', { className: 'qg-meta' },
          h('span', { title: monthlyReset ? `月度额度重置：${fullDate(monthlyReset)}` : '月度额度重置时间未知' }, estimate),
          h('button', { type: 'button', className: 'qg-link', onClick: () => setDetailsView(true) }, '详情'),
        ),
      )
    }

    function apply(ctx) {
      ctx.effect(() => {
        const el = document.createElement('style')
        el.id = 'dsh-opencode-go-quota-styles'
        el.textContent = CSS
        document.head.appendChild(el)
        return () => el.remove()
      })
      ctx.effect(() =>
        ctx.slots.inject('sidebar.footer.action', () =>
          ctx.slots.register({ name: 'sidebar.footer.action', id: 'opencode-go-quota', order: 0 }, () => h(FooterEntry)),
        ),
      )
    }

    exports.apply = apply
    exports.inject = ['slots']
    return module.exports
  },
})
