window.__ModuleLoader__.load({
  id: '@duma520/dsh-skill-manager',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    const React = require('react')
    const { useState, useEffect, useCallback, useMemo } = React
    const h = React.createElement

    const API_BASE = '/@duma520/dsh-skill-manager/api'
    const STYLE_ID = 'dsh-skill-manager-style'
    const PANEL_ID = 'skill-manager'
    const inject = ['slots']

    const CSS = [
      '.sm-root{box-sizing:border-box;width:100%;max-width:1120px;margin:0 auto;padding:22px 20px 48px;color:inherit;font-family:inherit;font-size:14px;line-height:1.55}',
      '.sm-root.sm-mode-panel{height:100%;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-gutter:stable}',
      '.sm-root *{box-sizing:border-box}',
      '.sm-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}',
      '.sm-title{display:flex;align-items:center;gap:10px;margin:0;font-size:22px;font-weight:700;letter-spacing:.2px}',
      '.sm-logo{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#2563eb,#60a5fa);color:#fff;flex:0 0 auto}',
      '.sm-sub{margin:6px 0 0;opacity:.62;font-size:13px}',
      '.sm-ver{font-size:11px;opacity:.55;border:1px solid color-mix(in srgb,currentColor 22%,transparent);border-radius:999px;padding:1px 8px;align-self:center}',
      '.sm-progress{height:3px;border-radius:2px;background:color-mix(in srgb,currentColor 10%,transparent);overflow:hidden;margin-top:16px;opacity:0;transition:opacity .15s}',
      '.sm-progress.sm-on{opacity:1}',
      '.sm-progress-bar{height:100%;width:35%;border-radius:2px;background:linear-gradient(90deg,#2563eb,#60a5fa);animation:sm-indeterminate 1.1s ease-in-out infinite}',
      '@keyframes sm-indeterminate{0%{transform:translateX(-110%)}100%{transform:translateX(320%)}}',
      '.sm-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:18px}',
      '.sm-stat{border:1px solid color-mix(in srgb,currentColor 12%,transparent);border-radius:12px;padding:12px 14px;background:color-mix(in srgb,currentColor 3%,transparent)}',
      '.sm-stat-num{font-size:24px;font-weight:700;line-height:1.15}',
      '.sm-stat-label{font-size:12px;opacity:.62;margin-top:2px}',
      '.sm-tabs{display:flex;gap:4px;flex-wrap:wrap;border-bottom:1px solid color-mix(in srgb,currentColor 14%,transparent);margin:18px 0 16px}',
      '.sm-tab{display:inline-flex;align-items:center;gap:7px;padding:9px 12px 10px;border:0;border-bottom:2px solid transparent;border-radius:8px 8px 0 0;background:transparent;color:inherit;cursor:pointer;font:inherit;font-size:13.5px;opacity:.72;white-space:nowrap}',
      '.sm-tab:hover{opacity:1;background:color-mix(in srgb,currentColor 6%,transparent)}',
      '.sm-tab.sm-active{opacity:1;color:#2563eb;border-bottom-color:#2563eb;font-weight:600}',
      '.sm-badge{display:inline-flex;align-items:center;justify-content:center;min-width:20px;padding:0 6px;height:18px;border-radius:999px;background:color-mix(in srgb,currentColor 10%,transparent);font-size:11px;font-weight:600}',
      '.sm-tab.sm-active .sm-badge{background:color-mix(in srgb,#2563eb 16%,transparent);color:#2563eb}',
      '.sm-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}',
      '.sm-search{position:relative;flex:1;min-width:220px}',
      '.sm-search .sm-input{padding-left:34px}',
      '.sm-search-icon{position:absolute;left:10px;top:50%;transform:translateY(-50%);opacity:.5;pointer-events:none;display:inline-flex}',
      '.sm-muted{opacity:.62;font-size:12.5px}',
      '.sm-list{display:flex;flex-direction:column;gap:10px}',
      '.sm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px}',
      '.sm-card{border:1px solid color-mix(in srgb,currentColor 12%,transparent);border-radius:12px;padding:14px 16px;background:color-mix(in srgb,currentColor 3%,transparent);min-width:0}',
      '.sm-skill{display:flex;align-items:flex-start;gap:12px;padding:13px 15px;border-radius:11px;border:1px solid color-mix(in srgb,currentColor 12%,transparent);background:color-mix(in srgb,currentColor 2.5%,transparent);transition:border-color .15s,background .15s}',
      '.sm-skill:hover{border-color:color-mix(in srgb,#2563eb 35%,transparent);background:color-mix(in srgb,currentColor 4.5%,transparent)}',
      '.sm-avatar{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;flex:0 0 auto;border-radius:9px;background:color-mix(in srgb,#2563eb 12%,transparent);color:#2563eb;font-weight:700;font-size:14px;text-transform:uppercase}',
      '.sm-skill-main{flex:1;min-width:0}',
      '.sm-skill-head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}',
      '.sm-skill-name{font-weight:600;font-size:14.5px;word-break:break-word}',
      '.sm-dir{font-size:11.5px;opacity:.52;font-family:ui-monospace,Consolas,monospace;word-break:break-all}',
      '.sm-desc{margin-top:4px;opacity:.78;font-size:13px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word;white-space:pre-line}',
      '.sm-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;flex-shrink:0}',
      '.sm-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 11px;border-radius:8px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);background:transparent;color:inherit;font:inherit;font-size:12.5px;line-height:1.2;cursor:pointer;text-decoration:none;white-space:nowrap;transition:background .15s,border-color .15s,opacity .15s}',
      '.sm-btn:hover:not(:disabled){background:color-mix(in srgb,currentColor 8%,transparent)}',
      '.sm-btn:disabled{opacity:.45;cursor:not-allowed}',
      '.sm-btn-sm{padding:5px 9px;font-size:12px}',
      '.sm-btn-primary{background:#2563eb;border-color:#2563eb;color:#fff}',
      '.sm-btn-primary:hover:not(:disabled){background:#1d4ed8;border-color:#1d4ed8}',
      '.sm-btn-danger{color:#d14343;border-color:color-mix(in srgb,#d14343 40%,transparent)}',
      '.sm-btn-danger:hover:not(:disabled){background:color-mix(in srgb,#d14343 12%,transparent)}',
      '.sm-btn-ok{color:#15803d;border-color:color-mix(in srgb,#16a34a 40%,transparent)}',
      '.sm-btn-ok:hover:not(:disabled){background:color-mix(in srgb,#16a34a 12%,transparent)}',
      '.sm-input{width:100%;padding:9px 11px;border-radius:8px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);background:color-mix(in srgb,currentColor 3%,transparent);color:inherit;font:inherit;font-size:13px;outline:none;transition:border-color .15s,box-shadow .15s}',
      '.sm-input::placeholder{color:currentColor;opacity:.4}',
      '.sm-input:focus{border-color:#2563eb;box-shadow:0 0 0 3px color-mix(in srgb,#2563eb 14%,transparent)}',
      'textarea.sm-input{min-height:70px;resize:vertical;line-height:1.5}',
      '.sm-field{display:flex;flex-direction:column;gap:5px;min-width:0}',
      '.sm-label{font-size:12.5px;font-weight:600;opacity:.85}',
      '.sm-hint{font-size:12px;opacity:.58;line-height:1.5}',
      '.sm-code{font-family:ui-monospace,Consolas,monospace;font-size:12px;padding:8px 10px;border-radius:8px;border:1px solid color-mix(in srgb,currentColor 12%,transparent);background:color-mix(in srgb,currentColor 4%,transparent);word-break:break-all;user-select:all}',
      '.sm-banner{display:flex;align-items:flex-start;gap:9px;padding:10px 12px;border-radius:10px;border:1px solid transparent;margin-top:14px;font-size:13px;word-break:break-word}',
      '.sm-banner-error{border-color:color-mix(in srgb,#d14343 40%,transparent);background:color-mix(in srgb,#d14343 9%,transparent)}',
      '.sm-banner-ok{border-color:color-mix(in srgb,#16a34a 40%,transparent);background:color-mix(in srgb,#16a34a 9%,transparent)}',
      '.sm-banner-icon{flex:0 0 auto;margin-top:2px;display:inline-flex}',
      '.sm-banner-body{flex:1;min-width:0}',
      '.sm-close{border:0;background:transparent;color:inherit;cursor:pointer;padding:2px;opacity:.6;display:inline-flex;border-radius:6px}',
      '.sm-close:hover{opacity:1;background:color-mix(in srgb,currentColor 10%,transparent)}',
      '.sm-empty{text-align:center;padding:42px 20px;border:1px dashed color-mix(in srgb,currentColor 22%,transparent);border-radius:12px;opacity:.75}',
      '.sm-empty-title{font-size:14.5px;font-weight:600;margin-bottom:4px}',
      '.sm-tag{display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;font-size:11px;background:color-mix(in srgb,#2563eb 13%,transparent);color:#2563eb;white-space:nowrap}',
      '.sm-tag-warn{background:color-mix(in srgb,#d97706 15%,transparent);color:#b45309}',
      '.sm-tag-ok{background:color-mix(in srgb,#16a34a 14%,transparent);color:#15803d}',
      '.sm-check{display:inline-flex;align-items:flex-start;padding-top:2px;flex:0 0 auto;cursor:pointer}',
      '.sm-check input{width:16px;height:16px;margin:0;cursor:pointer;accent-color:#2563eb}',
      '.sm-skill.sm-ghost{opacity:.72;border-style:dashed;background:color-mix(in srgb,#16a34a 4%,transparent)}',
      '.sm-source{display:flex;flex-direction:column;gap:8px;min-width:0}',
      '.sm-source-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}',
      '.sm-source-name{font-weight:600;font-size:14.5px;word-break:break-word}',
      '.sm-source-url{font-size:11.5px;opacity:.55;font-family:ui-monospace,Consolas,monospace;word-break:break-all;line-height:1.45}',
      '.sm-source-desc{font-size:12.5px;opacity:.78;flex:1;word-break:break-word}',
      '.sm-source-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:2px}',
      '.sm-form-card{display:flex;flex-direction:column;gap:12px}',
      '.sm-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
      '.sm-form-grid .sm-full{grid-column:1/-1}',
      '.sm-import-box{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end}',
      '.sm-import-box .sm-field{flex:1;min-width:220px}',
      '.sm-cand{display:flex;align-items:flex-start;gap:12px;padding:12px 14px;border-radius:10px;border:1px solid color-mix(in srgb,currentColor 12%,transparent)}',
      '.sm-cand .sm-actions{padding-top:2px}',
      '.sm-note{font-size:12px;opacity:.62;margin:8px 0 0;line-height:1.6}',
      '@media (max-width:640px){.sm-root{padding:16px 12px 36px}.sm-title{font-size:19px}.sm-skill{flex-wrap:wrap}.sm-skill .sm-actions{width:100%;justify-content:flex-end}.sm-avatar{width:30px;height:30px}.sm-form-grid{grid-template-columns:1fr}.sm-cand{flex-wrap:wrap}.sm-import-box .sm-field{min-width:100%}.sm-import-box .sm-btn{width:100%}}',
    ].join('\n')

    const ICON_PATHS = {
      grid: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
      archive: ['M3 4h18v4H3z', 'M5 8v12h14V8', 'M9 12h6'],
      download: ['M12 3v12', 'M7 10l5 5 5-5', 'M5 21h14'],
      globe: ['M12 3a9 9 0 100 18 9 9 0 000-18z', 'M3 12h18', 'M12 3c3 3.5 3 14 0 18', 'M12 3c-3 3.5-3 14 0 18'],
      settings: ['M12 8a4 4 0 100 8 4 4 0 000-8z', 'M12 2v3', 'M12 19v3', 'M4.9 4.9l2.1 2.1', 'M17 17l2.1 2.1', 'M2 12h3', 'M19 12h3', 'M4.9 19.1L7 17', 'M17 7l2.1-2.1'],
      refresh: ['M20 11a8 8 0 10-2.3 6.3', 'M20 4v7h-7'],
      search: ['M11 4a7 7 0 100 14 7 7 0 000-14z', 'M20 20l-4-4'],
      trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v6', 'M14 11v6'],
      undo: ['M9 14l-5-5 5-5', 'M4 9h10a6 6 0 010 12h-3'],
      open: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5'],
      plus: ['M12 5v14', 'M5 12h14'],
      x: ['M6 6l12 12', 'M18 6L6 18'],
      warning: ['M12 3l9 16H3z', 'M12 9v5', 'M12 17h.01'],
      check: ['M4 12l5 5L20 6'],
      folder: ['M3 6a2 2 0 012-2h5l2 3h7a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z'],
      spark: ['M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z'],
    }

    function Icon(props) {
      const name = props && props.name ? props.name : 'grid'
      const size = props && typeof props.size === 'number' && props.size > 0 ? props.size : 16
      const paths = ICON_PATHS[name] || ICON_PATHS.grid
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': 'true', focusable: 'false',
      }, paths.map((d, i) => h('path', { key: i, d })))
    }

    function ManagerIcon(props) {
      const size = props && typeof props.size === 'number' && props.size > 0 ? props.size : 16
      return h('span', { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } }, h(Icon, { name: 'grid', size }))
    }

    async function api(sub, body) {
      const init = body === undefined
        ? { method: 'GET' }
        : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
      const res = await fetch(API_BASE + sub, init)
      let payload = null
      try { payload = await res.json() } catch { /* 保留 HTTP 错误 */ }
      if (!res.ok || !payload || payload.ok === false) {
        throw new Error(payload && payload.error ? payload.error : `请求失败（HTTP ${res.status}）`)
      }
      return payload
    }

    function fmtTime(iso) {
      if (!iso) return ''
      const d = new Date(iso)
      if (Number.isNaN(d.getTime())) return String(iso)
      const p = (n) => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
    }

    function reasonLabel(reason) {
      if (reason === 'replace-before-import') return '覆盖前备份'
      if (reason === 'delete') return '删除前备份'
      if (reason === 'uninstall') return '在线卸载备份'
      return '主动移入备份'
    }

    function Banner(props) {
      const kind = props.kind === 'error' ? 'sm-banner-error' : 'sm-banner-ok'
      return h('div', { className: `sm-banner ${kind}`, role: props.kind === 'error' ? 'alert' : 'status' },
        h('span', { className: 'sm-banner-icon' }, h(Icon, { name: props.kind === 'error' ? 'warning' : 'check', size: 15 })),
        h('div', { className: 'sm-banner-body' }, props.kind === 'error' ? h('strong', null, '操作失败：') : null, props.kind === 'error' ? ' ' : null, props.text),
        props.onClose ? h('button', { type: 'button', className: 'sm-close', onClick: props.onClose, title: '关闭' }, h(Icon, { name: 'x', size: 14 })) : null)
    }

    function Empty(props) {
      return h('div', { className: 'sm-empty' },
        h('div', { style: { display: 'inline-flex', opacity: 0.55, marginBottom: 6 } }, h(Icon, { name: props.icon || 'folder', size: 28 })),
        h('div', { className: 'sm-empty-title' }, props.title),
        props.text ? h('div', { className: 'sm-muted' }, props.text) : null)
    }

    function SkillManager(props) {
      const mode = props && props.mode ? props.mode : 'panel'
      const [data, setData] = useState(null)
      const [tab, setTab] = useState('skills')
      const [loading, setLoading] = useState(true)
      const [busy, setBusy] = useState(false)
      const [busyText, setBusyText] = useState('')
      const [error, setError] = useState('')
      const [toast, setToast] = useState('')
      const [query, setQuery] = useState('')
      const [importPath, setImportPath] = useState('')
      const [candidates, setCandidates] = useState(null)
      const [scannedPath, setScannedPath] = useState('')
      const [showAddSource, setShowAddSource] = useState(false)
      const [sourceForm, setSourceForm] = useState({ name: '', url: '', description: '', tag: '自定义' })
      const [settingsForm, setSettingsForm] = useState(null)
      const [settingsDirty, setSettingsDirty] = useState(false)
      const [storeSourceId, setStoreSourceId] = useState('')
      const [storeListing, setStoreListing] = useState(null)
      const [storeQuery, setStoreQuery] = useState('')
      const [selectedDirs, setSelectedDirs] = useState({})
      const [movedGhosts, setMovedGhosts] = useState({})
      const [order, setOrder] = useState([])

      const load = useCallback(async (force = false) => {
        setLoading(true)
        setError('')
        try {
          const p = await api(force ? '/state?refresh=1' : '/state')
          setData(p)
          setOrder((p.skills || []).map((s) => s.dirName))
          setMovedGhosts({})
          setSelectedDirs({})
          setImportPath((v) => v || p.config.importDir || '')
          setSettingsForm({ backupRoot: p.config.backupRoot, importDir: p.config.importDir })
        } catch (err) {
          setError(err.message || String(err))
        } finally {
          setLoading(false)
        }
      }, [])

      useEffect(() => { load() }, [load])

      useEffect(() => {
        if (data && data.config && !settingsDirty) {
          setSettingsForm({ backupRoot: data.config.backupRoot, importDir: data.config.importDir })
        }
      }, [data ? data.config.backupRoot : '', data ? data.config.importDir : '', settingsDirty])

      useEffect(() => {
        if (!toast) return undefined
        const t = setTimeout(() => setToast(''), 3600)
        return () => clearTimeout(t)
      }, [toast])

      const busyRun = useCallback(async (text, fn) => {
        setBusy(true)
        setBusyText(text)
        setError('')
        try {
          return await fn()
        } catch (err) {
          setError(err.message || String(err))
          return null
        } finally {
          setBusy(false)
          setBusyText('')
        }
      }, [])

      // 列表增量刷新：不整页重载。保留仍在本地的技能顺序；移入备份的技能保留在原位置
      // 显示为“已移入备份”（可一键恢复），直到用户手动点“刷新”才重新对齐磁盘。
      function applyPayload(p, options = {}) {
        const active = new Set((p.skills || []).map((s) => s.dirName))
        const updates = options.ghostUpdates || {}
        setData(p)
        setMovedGhosts((prev) => {
          const next = { ...prev }
          for (const [dir, val] of Object.entries(updates)) {
            if (val === null || val === undefined) delete next[dir]
            else next[dir] = val
          }
          for (const dir of Object.keys(next)) {
            if (active.has(dir)) delete next[dir]
          }
          return next
        })
        setOrder((prev) => {
          // 旧顺序原样保留（包括已移入备份、位置不变的 ghost 行），新出现的技能追加到末尾。
          const next = prev.slice()
          for (const s of (p.skills || [])) if (!next.includes(s.dirName)) next.push(s.dirName)
          return next
        })
        setSelectedDirs((prev) => {
          const next = {}
          for (const [dir, on] of Object.entries(prev)) if (on && active.has(dir)) next[dir] = true
          return next
        })
      }

      // 设置自动保存（输入停顿约 0.9 秒后落盘，无需手动保存按钮）
      useEffect(() => {
        if (!settingsDirty || !settingsForm || !data) return undefined
        const timer = setTimeout(async () => {
          const p = await busyRun('正在保存设置…', () => api('/config', {
            backupRoot: settingsForm.backupRoot,
            importDir: settingsForm.importDir,
          }))
          setSettingsDirty(false)
          if (p) {
            applyPayload(p)
            setToast(p.message || '设置已自动保存')
          }
        }, 900)
        return () => clearTimeout(timer)
      }, [settingsForm, settingsDirty, data, busyRun])

      const skills = data ? data.skills : []
      const backups = data ? data.backups : []
      const sources = data ? data.sources : []
      const config = data ? data.config : null
      const ghostCount = Object.keys(movedGhosts).filter((dir) => !skills.some((s) => s.dirName === dir)).length

      const displaySkills = useMemo(() => {
        const activeMap = new Map(skills.map((s) => [s.dirName, s]))
        const rows = []
        const seen = new Set()
        for (const dir of order) {
          if (seen.has(dir)) continue
          if (activeMap.has(dir)) { rows.push(activeMap.get(dir)); seen.add(dir) }
          else if (movedGhosts[dir]) { rows.push(movedGhosts[dir]); seen.add(dir) }
        }
        for (const s of skills) if (!seen.has(s.dirName)) rows.push(s)
        return rows
      }, [skills, order, movedGhosts])

      const filteredSkills = useMemo(() => {
        const q = query.trim().toLowerCase()
        if (!q) return displaySkills
        return displaySkills.filter((s) => `${s.name || s.dirName} ${s.dirName} ${s.description || ''}`.toLowerCase().includes(q))
      }, [displaySkills, query])
      const selectableFiltered = useMemo(() => filteredSkills.filter((s) => !s.ghost), [filteredSkills])
      const selectedNames = useMemo(() => Object.keys(selectedDirs).filter((dir) => selectedDirs[dir] && skills.some((s) => s.dirName === dir)), [selectedDirs, skills])
      const allFilteredSelected = selectableFiltered.length > 0 && selectableFiltered.every((s) => selectedDirs[s.dirName])

      const filteredStore = useMemo(() => {
        const rows = storeListing && Array.isArray(storeListing.skills) ? storeListing.skills : []
        const q = storeQuery.trim().toLowerCase()
        if (!q) return rows
        return rows.filter((s) => `${s.name || ''} ${s.dirName || ''} ${s.path || ''} ${s.description || ''}`.toLowerCase().includes(q))
      }, [storeListing, storeQuery])

      async function loadStore(sourceId, force = false) {
        const sourcesNow = data && Array.isArray(data.sources) ? data.sources : []
        const id = sourceId || storeSourceId || (sourcesNow[0] ? sourcesNow[0].id : '')
        if (!id) { setError('请先在“技能源站”添加一个 GitHub 技能来源'); return }
        setStoreSourceId(id)
        const r = await busyRun('正在在线读取来源仓库的技能列表…', () => api('/store/list', { sourceId: id, force: Boolean(force) }))
        if (r) {
          setStoreListing(r)
          if (!r.skills || r.skills.length === 0) setToast('这个来源仓库里没有找到包含 SKILL.md 的技能')
        }
      }

      async function onInstallStore(skill) {
        if (!storeListing) return
        const p = await busyRun(`正在下载并安装技能「${skill.name}」…`, () => api('/store/install', { sourceId: storeListing.sourceId, path: skill.path }))
        if (p) {
          applyPayload(p)
          setStoreListing((prev) => (prev && prev.sourceId === storeListing.sourceId
            ? { ...prev, skills: prev.skills.map((s) => (s.path === skill.path ? { ...s, installed: true } : s)) }
            : prev))
          setToast(p.message || `已安装技能：${skill.name}`)
        }
      }

      async function onUninstallStore(skill) {
        if (!storeListing) return
        const p = await busyRun(`正在卸载技能「${skill.dirName}」…`, () => api('/store/uninstall', { sourceId: storeListing.sourceId, dirName: skill.dirName, path: skill.path }))
        if (p) {
          applyPayload(p, skill.dirName ? { ghostUpdates: { [skill.dirName]: { dirName: skill.dirName, name: skill.name || skill.dirName, description: skill.description || '', skillBytes: 0, backupId: p.result && p.result.id, movedAt: p.result && p.result.movedAt, ghost: true } } } : {})
          setStoreListing((prev) => (prev && prev.sourceId === storeListing.sourceId
            ? { ...prev, skills: prev.skills.map((s) => (s.path === skill.path ? { ...s, installed: false } : s)) }
            : prev))
          setToast(p.message || '已卸载技能（已移至备份，可恢复）')
        }
      }

      async function loadAgain() {
        await load(true)
        setToast('已刷新')
      }

      async function onMove(skill) {
        if (!config) return
        const p = await busyRun('正在移入备份…', () => api('/skills/move', { dirName: skill.dirName }))
        if (p) {
          const r = p.result || {}
          applyPayload(p, { ghostUpdates: { [skill.dirName]: { dirName: skill.dirName, name: skill.name || skill.dirName, description: skill.description || '', skillBytes: skill.skillBytes || 0, backupId: r.id, movedAt: r.movedAt, ghost: true } } })
          setToast(`${p.message || '已移入备份'}（已留在原位，可点“恢复”）`)
        }
      }

      async function onBatchMove() {
        if (!config || selectedNames.length === 0) return
        const dirNames = selectedNames.slice()
        const p = await busyRun(`正在把 ${dirNames.length} 个技能移入备份…`, () => api('/skills/move-batch', { dirNames }))
        if (p) {
          const updates = {}
          for (const r of (p.result && p.result.moved) || []) {
            const s = skills.find((x) => x.dirName === r.dirName) || {}
            updates[r.dirName] = { dirName: r.dirName, name: r.skillName || s.name || r.dirName, description: s.description || '', skillBytes: s.skillBytes || 0, backupId: r.id, movedAt: r.movedAt, ghost: true }
          }
          applyPayload(p, { ghostUpdates: updates })
          setSelectedDirs({})
          setToast(p.message || `已移入备份 ${dirNames.length} 个技能`)
          if (p.result && p.result.failed && p.result.failed.length) {
            setError(`有 ${p.result.failed.length} 个技能未能移入备份：${p.result.failed.map((f) => `${f.dirName}（${f.error}）`).join('；')}`)
          }
        }
      }

      async function onRestore(backup) {
        const p = await busyRun('正在恢复技能…', () => api('/skills/restore', { id: backup.id }))
        if (p) {
          const restoredDir = backup.dirName || (p.result && p.result.dirName)
          applyPayload(p, restoredDir ? { ghostUpdates: { [restoredDir]: null } } : {})
          setToast(p.message || '已恢复技能')
        }
      }

      async function onScanImports() {
        const p = importPath.trim()
        if (!p) { setError('请填写下载目录或 .zip 压缩包路径'); return }
        setCandidates(null)
        setScannedPath('')
        const r = await busyRun('正在扫描可导入的技能…', () => api('/import/scan', { path: p }))
        if (r) {
          setCandidates(r.candidates || [])
          setScannedPath(r.inputPath || p)
          if (!r.candidates || r.candidates.length === 0) setToast('这个路径里没有找到包含 SKILL.md 的技能')
        }
      }

      async function onImport(candidate) {
        const ok = window.confirm(`把技能「${candidate.skillName}」导入本地技能目录？\n\n如果已存在同名技能，导入会被拒绝，不会覆盖。`)
        if (!ok) return
        const p = await busyRun('正在导入技能…', () => api('/import/apply', { path: importPath.trim(), relPath: candidate.relPath }))
        if (p) {
          applyPayload(p)
          setCandidates((prev) => (prev ? prev.filter((x) => !(x.relPath === candidate.relPath && x.skillName === candidate.skillName)) : prev))
          setToast(p.message || '已导入技能')
        }
      }

      async function onAddSource(e) {
        if (e && e.preventDefault) e.preventDefault()
        const p = await busyRun('正在添加来源…', () => api('/sources', { action: 'add', source: sourceForm }))
        if (p) {
          applyPayload(p)
          setSourceForm({ name: '', url: '', description: '', tag: '自定义' })
          setShowAddSource(false)
          setToast(p.message || '已添加来源')
        }
      }

      async function onRemoveSource(source) {
        const ok = window.confirm(`删除自定义来源「${source.name}」？\n（只删除列表条目，不影响已安装的技能）`)
        if (!ok) return
        const p = await busyRun('正在删除来源…', () => api('/sources', { action: 'remove', id: source.id }))
        if (p) { applyPayload(p); setToast(p.message || '已删除来源') }
      }

      function updateSettings(patch) {
        setSettingsForm((prev) => ({ ...(prev || { backupRoot: '', importDir: '' }), ...patch }))
        setSettingsDirty(true)
      }

      function renderHeader() {
        return h('div', { className: 'sm-header' },
          h('div', null,
            h('h2', { className: 'sm-title' },
              h('span', { className: 'sm-logo' }, h(Icon, { name: 'spark', size: 19 })),
              '技能管理',
            h('span', { className: 'sm-ver' }, `v${data ? data.version : '1.0.3'}`)),
            h('p', { className: 'sm-sub' }, '本地技能查看 · 移入备份 / 一键恢复 · 从下载目录或 zip 导入 · 在线安装精选技能')),
          h('div', { className: 'sm-actions' },
            h('button', { type: 'button', className: 'sm-btn', disabled: busy || loading, onClick: loadAgain, title: '重新读取' },
              h(Icon, { name: 'refresh', size: 14 }), '刷新')))
      }

      function renderStats() {
        const validBackups = backups.filter((b) => b.ok).length
        const customCount = sources.filter((s) => !s.builtin).length
        const items = [
          { n: skills.length, label: '本地技能' },
          { n: validBackups, label: '备份中可恢复' },
          { n: sources.filter((s) => s.builtin).length, label: '精选来源站' },
          { n: `${customCount}`, label: '自定义来源' },
        ]
        return h('div', { className: 'sm-stats' }, items.map((it) => h('div', { className: 'sm-stat', key: it.label },
          h('div', { className: 'sm-stat-num' }, String(it.n)),
          h('div', { className: 'sm-stat-label' }, it.label))))
      }

      function renderTabs() {
        const tabs = [
          { id: 'skills', label: '本地技能', icon: 'grid', count: skills.length },
          { id: 'backups', label: '备份恢复', icon: 'archive', count: backups.length },
          { id: 'import', label: '导入技能', icon: 'download' },
          { id: 'install', label: '技能安装', icon: 'spark' },
          { id: 'sources', label: '技能源站', icon: 'globe', count: sources.length },
          { id: 'settings', label: '设置', icon: 'settings' },
        ]
        return h('div', { className: 'sm-tabs', role: 'tablist' }, tabs.map((t) => h('button', {
          key: t.id, type: 'button', role: 'tab', 'aria-selected': tab === t.id,
          className: `sm-tab${tab === t.id ? ' sm-active' : ''}`,
          onClick: () => {
            setTab(t.id)
            if (t.id === 'install' && !storeListing) loadStore(storeSourceId, false)
          },
        }, h(Icon, { name: t.icon, size: 15 }), t.label, t.count !== undefined ? h('span', { className: 'sm-badge' }, String(t.count)) : null)))
      }

      function toggleSelect(dirName, checked) {
        setSelectedDirs((prev) => {
          const next = { ...prev }
          if (checked) next[dirName] = true
          else delete next[dirName]
          return next
        })
      }

      function toggleSelectAll() {
        setSelectedDirs((prev) => {
          const next = { ...prev }
          if (allFilteredSelected) {
            for (const s of selectableFiltered) delete next[s.dirName]
          } else {
            for (const s of selectableFiltered) next[s.dirName] = true
          }
          return next
        })
      }

      function renderSkills() {
        const list = filteredSkills.length === 0
          ? h(Empty, { icon: 'folder', title: skills.length === 0 ? '本地技能目录为空' : '没有匹配的技能', text: skills.length === 0 ? `当前技能目录：${config ? config.skillRoot : ''}` : '换个关键词试试，或清空搜索框。' })
          : h('div', { className: 'sm-list' }, filteredSkills.map((s) => {
            if (s.ghost) {
              return h('div', { className: 'sm-skill sm-ghost', key: s.dirName },
                h('span', { style: { width: 16, flex: '0 0 auto' } }),
                h('div', { className: 'sm-avatar' }, (s.name || s.dirName || '?').slice(0, 1)),
                h('div', { className: 'sm-skill-main' },
                  h('div', { className: 'sm-skill-head' },
                    h('span', { className: 'sm-skill-name' }, s.name || s.dirName),
                    h('span', { className: 'sm-tag sm-tag-ok' }, '已移入备份'),
                    s.dirName !== (s.name || s.dirName) ? h('span', { className: 'sm-dir' }, s.dirName) : null),
                  h('div', { className: 'sm-dir', style: { opacity: 0.55 } }, `已留在原位 · 移入时间：${fmtTime(s.movedAt)} · 编号：${s.backupId || '—'}`),
                  h('div', { className: 'sm-desc', title: s.description }, s.description || '（这个技能没有填写简介）')),
                h('div', { className: 'sm-actions' },
                  h('button', { type: 'button', className: 'sm-btn sm-btn-ok sm-btn-sm', disabled: busy || !s.backupId, onClick: () => onRestore({ id: s.backupId, dirName: s.dirName, skillName: s.name || s.dirName }), title: '恢复这个技能到本地技能目录' },
                    h(Icon, { name: 'undo', size: 13 }), '恢复')))
            }
            return h('div', { className: 'sm-skill', key: s.dirName },
              h('label', { className: 'sm-check', title: '勾选后可批量移入备份' },
                h('input', { type: 'checkbox', checked: Boolean(selectedDirs[s.dirName]), onChange: (e) => toggleSelect(s.dirName, e.target.checked), 'aria-label': `选择技能 ${s.name || s.dirName}` })),
              h('div', { className: 'sm-avatar' }, (s.name || s.dirName || '?').slice(0, 1)),
              h('div', { className: 'sm-skill-main' },
                h('div', { className: 'sm-skill-head' },
                  h('span', { className: 'sm-skill-name' }, s.name || s.dirName),
                  s.dirName !== (s.name || s.dirName) ? h('span', { className: 'sm-dir' }, s.dirName) : null),
                h('div', { className: 'sm-dir', style: { opacity: 0.45 } }, `SKILL.md · ${(Number(s.skillBytes || 0) / 1024).toFixed(1)} KB`),
                h('div', { className: 'sm-desc', title: s.description }, s.description || '（这个技能没有填写简介）')),
              h('div', { className: 'sm-actions' },
                h('button', { type: 'button', className: 'sm-btn sm-btn-danger sm-btn-sm', disabled: busy, onClick: () => onMove(s), title: '移入备份目录，可恢复；移入后保留在原位' },
                  h(Icon, { name: 'trash', size: 13 }), '移入备份')))
          }))
        return h('div', null,
          h('div', { className: 'sm-toolbar' },
            h('div', { className: 'sm-search' },
              h('span', { className: 'sm-search-icon' }, h(Icon, { name: 'search', size: 15 })),
              h('input', { className: 'sm-input', type: 'search', placeholder: '搜索技能名称、目录名或简介…', value: query, onChange: (e) => setQuery(e.target.value), 'aria-label': '搜索技能' })),
            h('button', { type: 'button', className: 'sm-btn sm-btn-sm', disabled: busy || selectableFiltered.length === 0, onClick: toggleSelectAll, title: '全选或取消当前筛选结果里的未移入技能' },
              allFilteredSelected ? '取消全选' : '全选当前'),
            h('button', { type: 'button', className: 'sm-btn sm-btn-danger sm-btn-sm', disabled: busy || selectedNames.length === 0, onClick: onBatchMove, title: '把勾选的技能一次性移入备份目录' },
              h(Icon, { name: 'trash', size: 13 }), `批量移入备份（${selectedNames.length}）`),
            h('span', { className: 'sm-muted' }, `显示 ${filteredSkills.length} / ${displaySkills.length} 个${ghostCount ? ` · 已移入待刷新 ${ghostCount} 个` : ''}`)),
          list,
          h('p', { className: 'sm-note' }, '勾选多个技能可“批量移入备份”。移入后条目不会跳出，而是留在原位置标记“已移入备份”，可随时点“恢复”；点右上角“刷新”才会按磁盘重新对齐列表。移入备份相当于安全删除，不会永久丢失。'))
      }

      function renderBackups() {
        if (!backups.length) return h(Empty, { icon: 'archive', title: '暂无备份', text: `被移入备份的技能会出现在这里。备份目录：${config ? config.backupRoot : ''}` })
        return h('div', null,
          h('div', { className: 'sm-list' }, backups.map((b) => h('div', { className: 'sm-skill', key: b.id },
            h('div', { className: 'sm-avatar' }, h(Icon, { name: 'archive', size: 16 })),
            h('div', { className: 'sm-skill-main' },
              h('div', { className: 'sm-skill-head' },
                h('span', { className: 'sm-skill-name' }, b.skillName || b.dirName),
                h('span', { className: 'sm-tag sm-tag-warn' }, reasonLabel(b.reason))),
              h('div', { className: 'sm-dir' }, `目录：${b.dirName}  ·  备份时间：${fmtTime(b.movedAt)}  ·  编号：${b.id}`),
              h('div', { className: 'sm-desc', title: b.description }, b.description || '（无简介）')),
            h('div', { className: 'sm-actions' },
              h('button', { type: 'button', className: 'sm-btn sm-btn-ok sm-btn-sm', disabled: busy || !b.ok, onClick: () => onRestore(b), title: b.ok ? '恢复到本地技能目录' : '备份内容不完整' },
                h(Icon, { name: 'undo', size: 13 }), '恢复技能'))))),
          h('p', { className: 'sm-note' }, `备份目录：${config ? config.backupRoot : ''}。恢复时如果本地已有同名技能目录，会拒绝覆盖并提示错误；恢复成功后对应备份条目会被移除。`))
      }

      function renderImport() {
        return h('div', null,
          h('div', { className: 'sm-card sm-form-card' },
            h('div', null,
              h('div', { className: 'sm-label' }, '下载目录或 .zip 压缩包路径'),
              h('div', { className: 'sm-hint', style: { marginTop: 3 } }, '把下载好的技能文件夹或压缩包路径填在这里（支持 ~ 开头），点“扫描”查找其中所有包含 SKILL.md 的技能，再逐个导入。')),
            h('div', { className: 'sm-import-box' },
              h('div', { className: 'sm-field' },
                h('input', { className: 'sm-input', value: importPath, placeholder: '例如 C:\\Users\\<用户名>\\Downloads', onChange: (e) => { setImportPath(e.target.value); setCandidates(null); setScannedPath('') }, 'aria-label': '导入路径' })),
              h('button', { type: 'button', className: 'sm-btn', disabled: busy, onClick: () => { const d = config ? config.importDir : ''; setImportPath(d); setCandidates(null); setScannedPath('') }, title: '填入设置中的下载目录' }, h(Icon, { name: 'folder', size: 14 }), '用下载目录'),
              h('button', { type: 'button', className: 'sm-btn sm-btn-primary', disabled: busy || !importPath.trim(), onClick: onScanImports }, h(Icon, { name: 'search', size: 14 }), '扫描可导入技能')),
            h('div', { className: 'sm-hint' }, '压缩包由系统 tar.exe 解压到临时目录扫描，不会改动原压缩包；扫描路径支持文件夹或 .zip；同名技能已存在时默认不覆盖。')),
          candidates === null ? null : h('div', { style: { marginTop: 16 } },
            h('div', { className: 'sm-toolbar' },
              h('strong', { style: { fontSize: 14 } }, `发现 ${candidates.length} 个技能`),
              h('span', { className: 'sm-muted', style: { flex: 1, minWidth: 0, wordBreak: 'break-all' } }, `来源：${scannedPath}`)),
            candidates.length === 0
              ? h(Empty, { icon: 'download', title: '没有找到可导入的技能', text: '确认路径里包含技能文件夹（里面要有 SKILL.md），或者把压缩包直接作为路径。' })
              : h('div', { className: 'sm-list' }, candidates.map((c, idx) => h('div', { className: 'sm-cand', key: `${c.relPath}-${idx}` },
                h('div', { className: 'sm-avatar' }, (c.skillName || c.dirName || '?').slice(0, 1)),
                h('div', { className: 'sm-skill-main' },
                  h('div', { className: 'sm-skill-head' },
                    h('span', { className: 'sm-skill-name' }, c.skillName || c.dirName),
                    h('span', { className: 'sm-dir' }, c.relPath === '.' ? '压缩包/文件夹根目录' : c.relPath)),
                  h('div', { className: 'sm-desc' }, c.description || '（无简介）')),
                h('div', { className: 'sm-actions' },
                  h('button', { type: 'button', className: 'sm-btn sm-btn-primary sm-btn-sm', disabled: busy, onClick: () => onImport(c) }, h(Icon, { name: 'plus', size: 13 }), '导入')))))))
      }

      function renderSources() {
        return h('div', null,
          h('div', { className: 'sm-toolbar' },
            h('div', { style: { flex: 1, minWidth: 200 } },
              h('strong', { style: { fontSize: 14 } }, '技能来源网站'),
              h('div', { className: 'sm-hint' }, '内置来源均已验证可访问；点“查看技能”直接在本页列出可安装技能，不需要自己到处找。')),
            h('button', { type: 'button', className: 'sm-btn sm-btn-primary', disabled: busy, onClick: () => setShowAddSource((v) => !v) },
              h(Icon, { name: showAddSource ? 'x' : 'plus', size: 14 }), showAddSource ? '收起添加表单' : '添加来源网站')),
          showAddSource ? h('form', { className: 'sm-card sm-form-card', style: { marginBottom: 14 }, onSubmit: onAddSource },
            h('div', { className: 'sm-form-grid' },
              h('div', { className: 'sm-field' },
                h('label', { className: 'sm-label' }, '名称 *'),
                h('input', { className: 'sm-input', value: sourceForm.name, placeholder: '例如 某某技能仓库', onChange: (e) => setSourceForm((p) => ({ ...p, name: e.target.value })) })),
              h('div', { className: 'sm-field' },
                h('label', { className: 'sm-label' }, '网址 *'),
                h('input', { className: 'sm-input', value: sourceForm.url, placeholder: 'https://github.com/...', onChange: (e) => setSourceForm((p) => ({ ...p, url: e.target.value })) })),
              h('div', { className: 'sm-field' },
                h('label', { className: 'sm-label' }, '标签'),
                h('input', { className: 'sm-input', value: sourceForm.tag, placeholder: '自定义', onChange: (e) => setSourceForm((p) => ({ ...p, tag: e.target.value })) })),
              h('div', { className: 'sm-field' },
                h('label', { className: 'sm-label' }, '简介'),
                h('input', { className: 'sm-input', value: sourceForm.description, placeholder: '这个站主要提供什么技能？', onChange: (e) => setSourceForm((p) => ({ ...p, description: e.target.value })) })),
              h('div', { className: 'sm-full', style: { display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' } },
                h('button', { type: 'button', className: 'sm-btn', onClick: () => setShowAddSource(false) }, '取消'),
                h('button', { type: 'submit', className: 'sm-btn sm-btn-primary', disabled: busy }, h(Icon, { name: 'plus', size: 14 }), '保存来源')))) : null,
          h('div', { className: 'sm-grid' }, sources.map((s) => h('div', { className: 'sm-card sm-source', key: s.id },
            h('div', { className: 'sm-source-top' },
              h('div', { className: 'sm-source-name' }, s.name),
              h('span', { className: 'sm-tag' }, s.builtin ? '内置' : '自定义')),
            h('div', { className: 'sm-source-desc' }, s.description || '（无简介）'),
            h('div', { className: 'sm-source-url' }, s.url),
            h('div', { className: 'sm-source-actions' },
              s.builtin ? h('span', { className: 'sm-tag sm-tag-warn' }, s.tag || '来源') : null,
              h('button', { type: 'button', className: 'sm-btn sm-btn-primary sm-btn-sm', disabled: busy, onClick: () => { setTab('install'); setStoreSourceId(s.id); setStoreListing(null); setStoreQuery(''); loadStore(s.id, false) } }, h(Icon, { name: 'download', size: 13 }), '查看技能 / 安装'),
              h('a', { className: 'sm-btn sm-btn-sm', href: s.url, target: '_blank', rel: 'noreferrer noopener' }, h(Icon, { name: 'open', size: 13 }), '打开网站'),
              !s.builtin ? h('button', { type: 'button', className: 'sm-btn sm-btn-danger sm-btn-sm', disabled: busy, onClick: () => onRemoveSource(s) }, h(Icon, { name: 'trash', size: 13 }), '删除') : null)))),
          h('p', { className: 'sm-note' }, '内置来源：Anthropic 官方技能库、Superpowers、DeepSeek Harness 官方仓库、dsh-reverse-skill、vercel-labs/skills。在线安装目前支持 GitHub 仓库（包括带 /tree/分支/目录 的链接）；也可以把自己发现的好仓库加到“自定义来源”。'))
      }

      function renderInstall() {
        const selected = sources.find((s) => s.id === storeSourceId) || sources[0] || null
        const effectiveId = selected ? selected.id : ''
        const listing = storeListing
        const total = listing && Array.isArray(listing.skills) ? listing.skills.length : 0
        const installedCount = listing && Array.isArray(listing.skills) ? listing.skills.filter((s) => s.installed).length : 0
        const renderRow = (s) => h('div', { className: 'sm-skill', key: `${s.path || 'root'}-${s.dirName}` },
          h('div', { className: 'sm-avatar' }, (s.name || s.dirName || '?').slice(0, 1)),
          h('div', { className: 'sm-skill-main' },
            h('div', { className: 'sm-skill-head' },
              h('span', { className: 'sm-skill-name' }, s.name || s.dirName),
              s.dirName !== (s.name || s.dirName) ? h('span', { className: 'sm-dir' }, s.dirName) : null,
              s.installed ? h('span', { className: 'sm-tag' }, '已安装') : null,
              s.fileCount ? h('span', { className: 'sm-tag' }, `${s.fileCount} 个文件`) : null),
            h('div', { className: 'sm-dir', style: { opacity: 0.45 } }, s.path ? `仓库路径：${s.path}` : '仓库根目录技能'),
            h('div', { className: 'sm-desc', title: s.description }, s.description || '（这个技能没有填写简介）')),
          h('div', { className: 'sm-actions' },
            s.installed
              ? h('button', { type: 'button', className: 'sm-btn sm-btn-danger sm-btn-sm', disabled: busy, onClick: () => onUninstallStore(s), title: '卸载后会移入备份目录，可恢复' }, h(Icon, { name: 'trash', size: 13 }), '卸载')
              : h('button', { type: 'button', className: 'sm-btn sm-btn-primary sm-btn-sm', disabled: busy, onClick: () => onInstallStore(s), title: '下载并安装到本地技能目录' }, h(Icon, { name: 'download', size: 13 }), '安装')))
        let listNode = null
        if (!sources.length) {
          listNode = h(Empty, { icon: 'globe', title: '还没有可用的技能来源', text: '请先到“技能源站”添加一个 GitHub 技能仓库，再回来安装。' })
        } else if (busy && !listing) {
          listNode = h(Empty, { icon: 'spark', title: '正在读取来源仓库…', text: busyText || '首次读取会拉取仓库文件树和每个技能的 SKILL.md 简介。' })
        } else if (listing) {
          const notice = listing.truncated
            ? '这个仓库文件列表被 GitHub 截断，列表可能不全，且无法保证完整安装；建议换较小仓库或手动下载导入。'
            : null
          listNode = h('div', { style: { marginTop: 16 } },
            h('div', { className: 'sm-toolbar' },
              h('div', { className: 'sm-search' },
                h('span', { className: 'sm-search-icon' }, h(Icon, { name: 'search', size: 15 })),
                h('input', { className: 'sm-input', type: 'search', placeholder: '搜索可安装技能名称、目录或简介…', value: storeQuery, onChange: (e) => setStoreQuery(e.target.value), 'aria-label': '搜索可安装技能' })),
              h('span', { className: 'sm-muted' }, `共 ${total} 个可安装技能 · 已安装 ${installedCount} 个`),
              h('button', { type: 'button', className: 'sm-btn sm-btn-sm', disabled: busy, onClick: () => loadStore(effectiveId, true), title: '忽略 5 分钟缓存，重新从 GitHub 读取' }, h(Icon, { name: 'refresh', size: 13 }), '重新读取')),
            listing.truncated ? h('p', { className: 'sm-note', style: { color: '#b45309' } }, notice) : null,
            h('p', { className: 'sm-note', style: { marginTop: 0 } }, `仓库：${listing.owner}/${listing.repo}  ·  分支：${listing.ref}  ·  读取时间：${fmtTime(listing.fetchedAt)}${listing.repoDescription ? `  ·  ${listing.repoDescription}` : ''}`),
            total === 0
              ? h(Empty, { icon: 'download', title: '仓库里没有找到可安装的技能', text: '这个仓库没有包含 SKILL.md 的技能目录；可以换一个来源，或到“导入技能”手动导入。' })
              : filteredStore.length === 0
                ? h(Empty, { icon: 'search', title: '没有匹配的技能', text: '换个关键词试试，或清空搜索框。' })
                : h('div', { className: 'sm-list' }, filteredStore.map(renderRow)))
        }
        return h('div', null,
          h('div', { className: 'sm-card sm-form-card' },
            h('div', { className: 'sm-field' },
              h('label', { className: 'sm-label' }, '选择技能来源网站'),
              h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
                h('select', { className: 'sm-input', style: { flex: '1 1 260px', minWidth: 220 }, value: effectiveId, onChange: (e) => { const id = e.target.value; setStoreSourceId(id); setStoreListing(null); setStoreQuery(''); loadStore(id, false) }, disabled: busy || !sources.length, 'aria-label': '选择技能来源网站' },
                  sources.map((s) => h('option', { key: s.id, value: s.id }, `${s.name}${s.builtin ? '' : '（自定义）'}`))),
                h('button', { type: 'button', className: 'sm-btn sm-btn-primary', disabled: busy || !effectiveId, onClick: () => loadStore(effectiveId, false) }, h(Icon, { name: 'search', size: 14 }), '读取技能列表'))),
            selected ? h('div', { className: 'sm-hint', style: { wordBreak: 'break-all' } }, `来源：${selected.url}${selected.description ? ` — ${selected.description}` : ''}`) : null,
            h('div', { className: 'sm-hint' }, '选好来源后，插件会直接列出这个仓库里所有包含 SKILL.md 的技能；点“安装”即下载到本地技能目录并生效，点“卸载”会移入备份（可恢复），不用自己去找网站。')),
          listNode)
      }

      function renderSettings() {
        const form = settingsForm || { backupRoot: '', importDir: '' }
        return h('div', { className: 'sm-list' },
          h('div', { className: 'sm-card sm-form-card' },
            h('div', { className: 'sm-skill-head' },
              h('strong', { style: { fontSize: 14.5 } }, '目录设置'),
              h('span', { className: 'sm-muted', style: { marginLeft: 'auto' } }, busy && busyText ? busyText : (settingsDirty ? '输入中… 停顿后自动保存' : '已自动保存'))),
            h('div', { className: 'sm-field' },
              h('label', { className: 'sm-label' }, '本地技能目录（只读）'),
              h('div', { className: 'sm-code' }, config ? config.skillRoot : ''),
              h('div', { className: 'sm-hint' }, '技能管理工具在这个目录下识别包含 SKILL.md 的技能文件夹；为安全起见不在界面中修改它。')),
            h('div', { className: 'sm-field' },
              h('label', { className: 'sm-label' }, '备份目录（移入备份 / 删除技能的去处）'),
              h('input', { className: 'sm-input', value: form.backupRoot, spellCheck: false, onChange: (e) => updateSettings({ backupRoot: e.target.value }) }),
              h('div', { className: 'sm-hint' }, '默认 G:\\DSH\\skills-backup（如果 G:\\DSH 存在）；不能与技能目录相同或互相包含。修改后约 1 秒自动保存并生效。')),
            h('div', { className: 'sm-field' },
              h('label', { className: 'sm-label' }, '默认导入扫描目录（下载目录）'),
              h('input', { className: 'sm-input', value: form.importDir, spellCheck: false, onChange: (e) => updateSettings({ importDir: e.target.value }) }),
              h('div', { className: 'sm-hint' }, '“导入技能”页的默认路径；默认是系统下载目录，可以改成你存放技能压缩包的文件夹。')),
          ),
          h('div', { className: 'sm-card' },
            h('strong', { style: { fontSize: 14.5 } }, '备份与恢复规则'),
            h('ul', { style: { margin: '8px 0 0', paddingLeft: 20, opacity: 0.78, lineHeight: 1.8, fontSize: 13 } },
              h('li', null, '“移入备份”会把整个技能文件夹移动到备份目录下的“时间-技能名”子目录，同时写入 manifest.json 记录来源与时间。'),
              h('li', null, '恢复技能时如果本地存在同名目录会拒绝覆盖并提示；恢复成功后对应备份目录会移除。'),
              h('li', null, '导入同名技能默认不覆盖；压缩包由系统 tar.exe 解压到临时目录，扫描后自动清理临时目录。'),
              h('li', null, '“技能安装”只会从你在“技能源站”里选择或添加的 GitHub 仓库下载技能；同名技能已存在时不会覆盖，安装失败不会留下半成品目录。'),
              h('li', null, '本插件只管理本地技能目录与来源仓库，不会修改你的对话数据。'))))
      }

      let content
      if (loading && !data) {
        content = h('div', { className: 'sm-empty' }, h('div', { className: 'sm-empty-title' }, '正在读取技能列表…'), h('div', { className: 'sm-muted' }, '首次打开会扫描本地技能目录和备份目录'))
      } else if (!data) {
        content = h('div', { className: 'sm-empty' }, h('div', { className: 'sm-empty-title' }, '暂时无法读取数据'), h('div', { className: 'sm-muted' }, '请点右上角“刷新”重试'), h('div', { style: { marginTop: 12 } }, h('button', { type: 'button', className: 'sm-btn sm-btn-primary', onClick: () => load(true) }, '重试')))
      } else {
        let body = null
        if (tab === 'skills') body = renderSkills()
        else if (tab === 'backups') body = renderBackups()
        else if (tab === 'import') body = renderImport()
        else if (tab === 'install') body = renderInstall()
        else if (tab === 'sources') body = renderSources()
        else body = renderSettings()
        content = h('div', null, renderStats(), renderTabs(), body)
      }

      return h('div', { className: `sm-root sm-mode-${mode}` },
        renderHeader(),
        h('div', { className: `sm-progress${busy || loading ? ' sm-on' : ''}`, role: 'progressbar', 'aria-label': '处理进度', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': busy || loading ? undefined : 100, title: busyText || (loading ? '加载中' : '就绪') },
          h('div', { className: 'sm-progress-bar' })),
        busy && busyText ? h('div', { className: 'sm-hint', style: { marginTop: 6 } }, busyText) : null,
        error ? h(Banner, { kind: 'error', text: error, onClose: () => setError('') }) : null,
        toast ? h(Banner, { kind: 'ok', text: toast, onClose: () => setToast('') }) : null,
        content)
    }

    function apply(ctx) {
      ctx.effect(() => {
        if (document.getElementById(STYLE_ID)) return () => {}
        const style = document.createElement('style')
        style.id = STYLE_ID
        style.textContent = CSS
        document.head.appendChild(style)
        return () => { const el = document.getElementById(STYLE_ID); if (el) el.remove() }
      }, 'skill-manager:style')

      // 设置页入口
      ctx.effect(() => {
        try {
          return ctx.slots.inject('settings.section', () => ctx.slots.register({
            name: 'settings.section',
            id: 'skill-manager',
            order: 37,
            label: () => '技能管理',
          }, () => h(SkillManager, { mode: 'settings' })))
        } catch (err) {
          console.warn('[dsh-skill-manager] 设置入口注册失败', err)
          return () => {}
        }
      }, 'skill-manager:settings')

      // 左上侧栏入口 + 主面板
      ctx.effect(() => {
        try {
          return ctx.inject(['layout'], (raw) => {
            const page = raw
            if (!page || !page.slots || typeof page.slots.inject !== 'function') return () => {}
            const stops = []
            const slot = (name, install) => {
              try {
                const stop = install()
                if (typeof stop === 'function') stops.push(stop)
              } catch (err) {
                console.warn(`[dsh-skill-manager] 槽位 ${name} 注册失败`, err)
              }
            }
            slot('main', () => page.slots.inject('main', () => page.slots.register({ name: 'main', key: PANEL_ID }, () => h(SkillManager, { mode: 'panel' }))))
            slot('sidebar.panellist', () => page.slots.inject('sidebar.panellist', () => page.slots.register({
              name: 'sidebar.panellist',
              id: PANEL_ID,
              order: 46,
              label: () => '技能管理',
            }, ManagerIcon)))
            return () => { for (const stop of stops) { try { stop() } catch { /* 忽略卸载错误 */ } } }
          })
        } catch (err) {
          console.warn('[dsh-skill-manager] 侧栏入口注册失败', err)
          return () => {}
        }
      }, 'skill-manager:panel')
    }

    exports.apply = apply
    exports.inject = inject
    exports.name = '@duma520/dsh-skill-manager'
    exports.SkillManager = SkillManager
    return module.exports
  },
})
