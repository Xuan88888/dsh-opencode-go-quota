/**
 * dsh-opencode-go-quota — Client half.
 *
 * 槽位：
 *   sidebar.footer.action  宽侧栏时显示完整卡片（可收起为胶囊）；窄轨（wide === false）时只显示紧凑徽标
 *   shell.overlay          窄轨下点击徽标打开的浮层面板
 *
 * 数据来自同源 GET /api/opencode-go-quota，密钥只留在 DSH 宿主进程。
 * 失败时保留上次成功读数并标记「数据可能已过期」，不清空。
 */
window.__ModuleLoader__.load({
  id: 'dsh-opencode-go-quota',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    const React = require('react')
    const h = React.createElement
    const { useEffect, useState, useRef } = React

    const STORAGE_KEY = 'dsh-opencode-go-quota.collapsed'
    const isZh = (() => {
      try { return String(navigator.language || '').toLowerCase().startsWith('zh') } catch { return false }
    })()

    const TEXT = {
      zh: {
        title: 'OpenCode Go 用量',
        windows: [['rolling', '滚动窗口 (5h)', '5 小时'], ['weekly', '周窗口', '本周'], ['monthly', '月窗口', '本月']],
        connected: '已连接',
        connecting: '连接中…',
        loading: '额度加载中…',
        error: (e) => `连接异常 · ${e}`,
        stale: '刷新失败 · 显示上次数据',
        staleBadge: '数据可能已过期',
        unavailable: (e) => `额度不可用 · ${e}`,
        left: (n) => `剩余 ${n}%`,
        leftNA: '剩余 —',
        low: '偏低',
        critical: '即将耗尽',
        limited: '已限流',
        resets: (label, d) => `${label}重置：${d}`,
        resetUnknown: (label) => `${label}重置时间未知`,
        resetAt: (d) => `重置时间：${d}`,
        resetAtUnknown: '重置时间未知',
        barTip: (label, left, used) => `${label}：剩余 ${left}%，已用 ${used}%`,
        barTipNA: (label) => `${label}：额度暂不可用`,
        refresh: '↻ 刷新',
        refreshing: '刷新中…',
        lastSync: (rel) => `上次同步 ${rel}`,
        justNow: '刚刚',
        minutesAgo: (n) => `${n} 分钟前`,
        hoursAgo: (n) => `${n} 小时前`,
        details: '详情',
        back: '← 返回',
        collapse: '收起',
        expand: '展开 OpenCode Go 用量',
        refreshQuota: '刷新额度',
        chipLabel: 'OpenCode GO',
        chipRemaining: (n) => `月剩余 ${n}%`,
        chipUnavailable: '额度不可用',
        cycleUntil: (m, d) => `本月周期至 ${m}月${d}日`,
        cycleTitle: (d) => `本月额度重置时间：${d}`,
        railAria: (v) => `OpenCode Go 月剩余 ${v}`,
        region: 'OpenCode Go 额度',
        unknown: '未知',
        resetDone: '已重置',
        dash: '—',
      },
      en: {
        title: 'OpenCode Go usage',
        windows: [['rolling', 'Rolling (5h)', '5-hour'], ['weekly', 'Weekly', 'Weekly'], ['monthly', 'Monthly', 'Monthly']],
        connected: 'Connected',
        connecting: 'Connecting…',
        loading: 'Loading quota…',
        error: (e) => `Connection error · ${e}`,
        stale: 'Refresh failed · showing last data',
        staleBadge: 'May be out of date',
        unavailable: (e) => `Quota unavailable · ${e}`,
        left: (n) => `${n}% left`,
        leftNA: '— left',
        low: 'Low',
        critical: 'Almost out',
        limited: 'Rate limited',
        resets: (label, d) => `${label} resets: ${d}`,
        resetUnknown: (label) => `${label} reset time unknown`,
        resetAt: (d) => `Resets: ${d}`,
        resetAtUnknown: 'Reset time unknown',
        barTip: (label, left, used) => `${label}: ${left}% left, ${used}% used`,
        barTipNA: (label) => `${label}: quota unavailable`,
        refresh: '↻ Refresh',
        refreshing: 'Refreshing…',
        lastSync: (rel) => `Last synced ${rel}`,
        justNow: 'just now',
        minutesAgo: (n) => `${n}m ago`,
        hoursAgo: (n) => `${n}h ago`,
        details: 'Details',
        back: '← Back',
        collapse: 'Collapse',
        expand: 'Expand OpenCode Go usage',
        refreshQuota: 'Refresh quota',
        chipLabel: 'OpenCode GO',
        chipRemaining: (n) => `Monthly left ${n}%`,
        chipUnavailable: 'Unavailable',
        cycleUntil: (m, d) => `Cycle ends ${m}/${d}`,
        cycleTitle: (d) => `Monthly quota resets: ${d}`,
        railAria: (v) => `OpenCode Go monthly left ${v}`,
        region: 'OpenCode Go quota',
        unknown: 'unknown',
        resetDone: 'Reset',
        dash: '—',
      },
    }
    const L = isZh ? TEXT.zh : TEXT.en
    const WINDOWS = L.windows

    const T = {
      border: 'var(--dsw-alias-border-l1, rgba(127,127,127,.18))',
      border2: 'var(--dsw-alias-border-l2, rgba(127,127,127,.28))',
      label: 'var(--dsw-alias-label-primary, inherit)',
      secondary: 'var(--dsw-alias-label-secondary, rgba(127,127,127,.75))',
      hover: 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.1))',
      overlay: 'var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1, #fff))',
      ok: 'rgb(65, 118, 230)',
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
      .qg-icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; padding: 0; border: 0; border-radius: 6px; background: transparent; color: ${T.secondary}; font-family: inherit; font-size: 12px; cursor: pointer; }
      .qg-icon-btn:hover:not(:disabled) { background: ${T.hover}; color: ${T.label}; }
      .qg-icon-btn:disabled { opacity: .5; cursor: default; }
      .qg-icon-btn.is-busy { animation: qg-spin .9s linear infinite; }
      @keyframes qg-spin { to { transform: rotate(360deg) } }
      .qg-status { display: flex; align-items: center; gap: 6px; margin: 7px 0 9px; font-size: 12px; color: ${T.secondary}; }
      .qg-status::before { content: ""; width: 6px; height: 6px; border-radius: 999px; background: ${T.secondary}; flex: 0 0 auto; }
      .qg-status.is-ok::before { background: ${T.ok}; }
      .qg-status.is-error::before, .qg-status.is-stale::before { background: ${T.err}; }
      .qg-status-badge { font-size: 10px; padding: 0 4px; border-radius: 4px; border: 1px solid ${T.border2}; color: ${T.secondary}; white-space: nowrap; }
      .qg-rows { display: grid; gap: 11px; }
      .qg-row { display: grid; gap: 5px; }
      .qg-row-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
      .qg-name { font-size: 12px; }
      .qg-right { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
      .qg-pct { font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
      .qg-badge { font-size: 10px; line-height: 14px; padding: 0 4px; border-radius: 4px; border: 1px solid currentColor; font-weight: 500; }
      .qg-time { font-size: 11px; font-variant-numeric: tabular-nums; color: ${T.secondary}; }
      .qg-bar { height: 6px; border-radius: 999px; overflow: hidden; background: ${T.hover}; }
      .qg-fill { height: 100%; border-radius: 999px; transition: width .3s ease; }
      .qg-footer { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 11px; }
      .qg-text-btn { padding: 2px 6px; border: 0; border-radius: 6px; background: transparent; color: ${T.secondary}; font-family: inherit; font-size: 11px; cursor: pointer; }
      .qg-text-btn:hover:not(:disabled) { background: ${T.hover}; color: ${T.label}; }
      .qg-text-btn:disabled { opacity: .55; cursor: default; }
      .qg-sync { font-size: 11px; color: ${T.secondary}; }
      .qg-meta { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 7px; font-size: 11px; color: ${T.secondary}; }
      .qg-link { padding: 0; border: 0; background: transparent; font-family: inherit; font-size: 11px; color: ${T.secondary}; cursor: pointer; }
      .qg-link:hover { color: ${T.label}; text-decoration: underline; }
      .qg-note { padding: 4px 0; font-size: 11px; color: ${T.secondary}; }
      .qg-chip { display: flex; align-items: center; gap: 7px; width: 100%; padding: 4px 8px; border: 0; border-radius: 8px; background: transparent; color: ${T.label}; font-family: inherit; font-size: 12px; text-align: left; cursor: pointer; box-sizing: border-box; }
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
      .qg-rail { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; width: 36px; height: 32px; margin: 0 auto; padding: 0; border: 0; border-radius: 8px; background: transparent; color: ${T.label}; font-family: inherit; font-size: 10px; font-variant-numeric: tabular-nums; cursor: pointer; }
      .qg-rail:hover { background: ${T.hover}; }
      .qg-rail-value { line-height: 12px; }
      .qg-rail-panel { position: fixed; left: 64px; bottom: 16px; width: 288px; max-width: calc(100vw - 80px); z-index: 60; border-radius: 12px; background: ${T.overlay}; box-shadow: 0 8px 28px rgba(0,0,0,.18); }
    `

    const remaining = (meter) =>
      meter && Number.isFinite(meter.percent)
        ? Math.max(0, Math.min(100, Math.round((100 - meter.percent) * 10) / 10))
        : null

    const colorFor = (left) => (left <= 20 ? T.err : left <= 50 ? T.warn : T.ok)

    const levelFor = (meter, left) => {
      if (meter?.status === 'rate-limited') return L.limited
      if (left === null) return null
      if (left <= 20) return L.critical
      if (left <= 50) return L.low
      return null
    }

    const fullDate = (iso) => {
      const d = new Date(iso)
      return Number.isNaN(d.getTime()) ? L.unknown : d.toLocaleString(isZh ? 'zh-CN' : 'en-US', { hour12: false })
    }

    const shortReset = (iso) => {
      const ms = Date.parse(iso) - Date.now()
      if (!Number.isFinite(ms)) return L.dash
      if (ms <= 0) return L.resetDone
      const mins = Math.floor(ms / 60000)
      if (mins < 60) return `${mins}m`
      const hours = Math.floor(mins / 60)
      const days = Math.floor(hours / 24)
      if (days > 0) return `${days}d${hours % 24}h`
      const remMins = mins % 60
      return remMins ? `${hours}h${remMins}m` : `${hours}h`
    }

    const sinceSync = (ts) => {
      if (!ts) return L.dash
      const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
      if (sec < 60) return L.justNow
      if (sec < 3600) return L.minutesAgo(Math.floor(sec / 60))
      return L.hoursAgo(Math.floor(sec / 3600))
    }

    // ---------- 共享数据与轮询 ----------
    const store = { data: null, error: null, lastSync: 0, loading: false, listeners: new Set() }
    function setStore(patch) {
      Object.assign(store, patch)
      for (const fn of [...store.listeners]) fn()
    }
    function useStore() {
      const [, bump] = useState(0)
      useEffect(() => {
        const fn = () => bump((n) => n + 1)
        store.listeners.add(fn)
        return () => store.listeners.delete(fn)
      }, [])
      return store
    }
    async function loadQuota(force = false) {
      if (store.loading) return
      setStore({ loading: true })
      try {
        const res = await fetch('/api/opencode-go-quota' + (force ? '?force=1' : ''), { credentials: 'same-origin' })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = await res.json()
        if (json?.error) setStore({ error: String(json.error) })
        else setStore({ data: json, error: null, lastSync: Date.now() })
      } catch (e) {
        setStore({ error: String(e?.message || e) })
      } finally {
        setStore({ loading: false })
      }
    }

    // ---------- 窄轨浮层的开关 ----------
    const railUi = { open: false, listeners: new Set() }
    function setRailOpen(next) {
      railUi.open = next
      for (const fn of [...railUi.listeners]) fn()
    }
    function useRailOpen() {
      const [, bump] = useState(0)
      useEffect(() => {
        const fn = () => bump((n) => n + 1)
        railUi.listeners.add(fn)
        return () => railUi.listeners.delete(fn)
      }, [])
      return railUi.open
    }

    function QuotaActions({ onCollapse }) {
      const s = useStore()
      return h(React.Fragment, null,
        h('button', {
          type: 'button', className: 'qg-icon-btn', title: L.collapse, 'aria-label': L.collapse,
          onClick: onCollapse,
        }, '⌄'),
        h('button', {
          type: 'button',
          className: 'qg-icon-btn' + (s.loading ? ' is-busy' : ''),
          title: L.refreshQuota, 'aria-label': L.refreshQuota, disabled: s.loading,
          onClick: () => loadQuota(true),
        }, '↻'),
      )
    }

    function StatusLine() {
      const s = useStore()
      const hasData = Boolean(s.data)
      const stale = Boolean(s.error && hasData)
      const cls = 'qg-status' + (!hasData && s.error ? ' is-error' : stale ? ' is-stale' : hasData ? ' is-ok' : '')
      const text = !hasData && s.error ? L.error(s.error) : stale ? L.stale : hasData ? L.connected : L.connecting
      return h('div', { className: cls, role: 'status', 'aria-live': 'polite' },
        text,
        stale ? h('span', { className: 'qg-status-badge' }, L.staleBadge) : null,
      )
    }

    function QuotaCard({ onCollapse }) {
      const s = useStore()
      const [detailsView, setDetailsView] = useState(false)
      const [, setTick] = useState(0)
      useEffect(() => {
        const clock = setInterval(() => setTick((t) => t + 1), 30_000)
        return () => clearInterval(clock)
      }, [])

      const data = s.data
      const hasData = Boolean(data)
      const actions = h('div', { className: 'qg-actions' }, h(QuotaActions, { onCollapse }))

      if (detailsView) {
        return h('div', { className: 'qg-card', role: 'region', 'aria-label': L.region },
          h('div', { className: 'qg-detail-view' },
            h('div', { className: 'qg-head' },
              h('button', {
                type: 'button', className: 'qg-text-btn', title: L.back, 'aria-label': L.back,
                onClick: () => setDetailsView(false),
              }, L.back),
              actions,
            ),
            h('div', { className: 'qg-detail-body' },
              hasData
                ? WINDOWS.map(([key, , fullLabel]) => {
                  const meter = data[key]
                  const left = remaining(meter)
                  const color = colorFor(left ?? 0)
                  return h('div', { key, className: 'qg-detail-item' },
                    h('div', { className: 'qg-detail-head' },
                      h('span', null, fullLabel),
                      h('span', { style: { color } }, left === null ? L.dash : L.left(Math.round(left))),
                    ),
                    h('div', { className: 'qg-detail-when' },
                      meter?.resetsAt ? L.resetAt(fullDate(meter.resetsAt)) : L.resetAtUnknown,
                    ),
                  )
                })
                : h('div', { className: 'qg-detail-when' }, s.error ? L.unavailable(s.error) : L.loading),
            ),
          ),
        )
      }

      const monthlyReset = data?.monthly?.resetsAt
      const monthlyDate = monthlyReset ? new Date(monthlyReset) : null
      const hasDate = monthlyDate && !Number.isNaN(monthlyDate.getTime())

      return h('div', { className: 'qg-card', role: 'region', 'aria-label': L.region },
        h('div', { className: 'qg-head' },
          h('div', { className: 'qg-head-left' },
            h('span', { className: 'qg-title' }, L.title),
            h('span', { className: 'qg-domain' }, 'opencode.ai'),
          ),
          actions,
        ),
        h(StatusLine),
        h('div', { className: 'qg-rows' },
          hasData
            ? WINDOWS.map(([key, label, fullLabel]) => {
              const meter = data[key]
              const left = remaining(meter)
              const color = colorFor(left ?? 0)
              const badge = levelFor(meter, left)
              const used = left === null ? null : Math.round((100 - left) * 10) / 10
              const full = meter?.resetsAt ? L.resets(fullLabel, fullDate(meter.resetsAt)) : L.resetUnknown(fullLabel)
              return h('div', { key, className: 'qg-row' },
                h('div', { className: 'qg-row-top' },
                  h('span', { className: 'qg-name' }, label),
                  h('span', { className: 'qg-right' },
                    badge ? h('span', { className: 'qg-badge', style: { color } }, badge) : null,
                    h('span', { className: 'qg-pct', style: { color } }, left === null ? L.leftNA : L.left(Math.round(left))),
                    h('span', { className: 'qg-time', title: full }, `⏱ ${shortReset(meter?.resetsAt)}`),
                  ),
                ),
                h('div', {
                  className: 'qg-bar', role: 'progressbar',
                  'aria-label': fullLabel, 'aria-valuemin': 0, 'aria-valuemax': 100,
                  'aria-valuenow': left === null ? 0 : Math.round(left),
                  'aria-valuetext': left === null ? L.barTipNA(fullLabel) : L.barTip(fullLabel, left, used),
                  title: left === null ? L.barTipNA(fullLabel) : L.barTip(fullLabel, left, used),
                },
                  h('div', { className: 'qg-fill', style: { width: left === null ? '0%' : `${left}%`, backgroundColor: color } }),
                ),
              )
            })
            : h('div', { className: 'qg-note' }, s.error ? L.unavailable(s.error) : L.loading),
        ),
        h('div', { className: 'qg-footer' },
          h('button', {
            type: 'button', className: 'qg-text-btn', disabled: s.loading,
            onClick: () => loadQuota(true),
          }, s.loading ? L.refreshing : L.refresh),
          h('span', { className: 'qg-sync' }, s.loading ? L.refreshing : L.lastSync(sinceSync(s.lastSync))),
        ),
        h('div', { className: 'qg-meta' },
          h('span', { title: hasDate ? L.cycleTitle(fullDate(monthlyReset)) : L.resetAtUnknown },
            hasDate ? L.cycleUntil(monthlyDate.getMonth() + 1, monthlyDate.getDate()) : L.cycleUntil(L.dash, L.dash)),
          h('button', { type: 'button', className: 'qg-link', onClick: () => setDetailsView(true) }, L.details),
        ),
      )
    }

    function FooterEntry(props) {
      const s = useStore()
      const [collapsed, setCollapsedState] = useState(() => {
        try { return localStorage.getItem(STORAGE_KEY) === '1' } catch { return false }
      })
      const [railOpen, setRailOpenState] = useState(railUi.open)
      const wide = props?.wide !== false

      useEffect(() => {
        const fn = () => setRailOpenState(railUi.open)
        railUi.listeners.add(fn)
        return () => railUi.listeners.delete(fn)
      }, [])

      useEffect(() => { if (wide && railUi.open) setRailOpen(false) }, [wide])

      const error = s.error
      const hasData = Boolean(s.data)
      const monthlyLeft = remaining(s.data?.monthly)
      const valueColor = error && !hasData ? T.err : colorFor(monthlyLeft ?? 0)

      if (!wide) {
        const label = monthlyLeft === null ? L.dash : `${Math.round(monthlyLeft)}%`
        return h('button', {
          type: 'button', className: 'qg-rail', title: L.expand, 'aria-label': L.railAria(label),
          'aria-expanded': railOpen, onClick: () => setRailOpen(!railUi.open),
        },
          h('span', { className: 'qg-chip-dot', style: { background: valueColor } }),
          h('span', { className: 'qg-rail-value' }, label),
        )
      }

      if (collapsed) {
        return h('button', {
          type: 'button', className: 'qg-chip', title: L.expand, 'aria-label': L.expand,
          'aria-expanded': false, onClick: () => setCollapsedState(false),
        },
          h('span', { className: 'qg-chip-dot', style: { background: valueColor } }),
          h('span', { className: 'qg-chip-label' }, L.chipLabel),
          h('span', { className: 'qg-chip-value', style: { color: valueColor } },
            error && !hasData ? L.chipUnavailable : monthlyLeft === null ? L.leftNA : L.chipRemaining(Math.round(monthlyLeft))),
        )
      }

      return h(QuotaCard, {
        onCollapse: () => {
          setCollapsedState(true)
          try { localStorage.setItem(STORAGE_KEY, '1') } catch {}
        },
      })
    }

    function RailPanel() {
      const open = useRailOpen()
      const ref = useRef(null)
      useEffect(() => {
        if (!open) return
        const onDown = (e) => {
          if (ref.current && !ref.current.contains(e.target) && !(e.target.closest && e.target.closest('.qg-rail'))) setRailOpen(false)
        }
        const onKey = (e) => { if (e.key === 'Escape') setRailOpen(false) }
        document.addEventListener('mousedown', onDown)
        document.addEventListener('keydown', onKey)
        return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
      }, [open])
      if (!open) return null
      return h('div', { className: 'qg-rail-panel', ref, role: 'dialog', 'aria-label': L.region },
        h(QuotaCard, { onCollapse: () => setRailOpen(false) }))
    }

    function apply(ctx) {
      ctx.effect(() => {
        const el = document.createElement('style')
        el.id = 'dsh-opencode-go-quota-styles'
        el.textContent = CSS
        document.head.appendChild(el)
        return () => el.remove()
      })
      ctx.effect(() => {
        loadQuota()
        const poll = setInterval(() => { if (!document.hidden) loadQuota() }, 60_000)
        const onVisible = () => { if (!document.hidden) loadQuota() }
        document.addEventListener('visibilitychange', onVisible)
        return () => {
          clearInterval(poll)
          document.removeEventListener('visibilitychange', onVisible)
        }
      })
      ctx.effect(() =>
        ctx.slots.inject('sidebar.footer.action', () =>
          ctx.slots.register({ name: 'sidebar.footer.action', id: 'opencode-go-quota', order: 0 }, (props) => h(FooterEntry, props)),
        ),
      )
      ctx.effect(() =>
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register({ name: 'shell.overlay', id: 'opencode-go-quota-panel', order: 5 }, () => h(RailPanel)),
        ),
      )
    }

    exports.apply = apply
    exports.inject = ['slots']
    return module.exports
  },
})
