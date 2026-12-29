// @duma520/dsh-skill-manager — Host 侧：本地 HTTP API + 状态持久化
import path from 'node:path'
import os from 'node:os'
import * as core from './core.js'
import * as installer from './installer.js'

export const name = '@duma520/dsh-skill-manager'
export const inject = ['webServer']
export const VERSION = core.VERSION

const API_BASE = '/@duma520/dsh-skill-manager/api'
const MAX_BODY = 1024 * 1024
const SNAPSHOT_TTL_MS = 5000

function errorStatus(err) {
  if (!err) return 500
  if (Number.isInteger(err.statusCode)) return err.statusCode
  if (['EACCES', 'EPERM', 'ENOSPC', 'EIO', 'EBUSY'].includes(err.code)) return 500
  return 400
}

function sendJson(res, status, payload) {
  if (res.writableEnded) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(payload))
}

async function readJsonBody(req) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY) {
      const err = new Error('请求体过大')
      err.statusCode = 413
      throw err
    }
    chunks.push(chunk)
  }
  if (!chunks.length) return {}
  const text = Buffer.concat(chunks).toString('utf8').trim()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    const err = new Error('请求体不是合法 JSON')
    err.statusCode = 400
    throw err
  }
}

export function apply(ctx, _pluginConfig) {
  const defaults = core.createDefaults()
  const dataDir = core.dataDirFor()
  const stateFile = path.join(dataDir, 'state.json')
  /** @type {{ config: typeof defaults, customSources: Array<Record<string, unknown>> }} */
  const state = { config: { ...defaults }, customSources: [] }
  let loaded = false
  let lock = Promise.resolve()
  let snapshotCache = null

  async function loadState() {
    if (loaded) return
    try {
      await core.ensureDir(dataDir)
      const raw = await core.readJsonFile(stateFile, null)
      if (core.isPlainObject(raw)) {
        state.config = core.normalizeConfig(raw.config, defaults)
        if (Array.isArray(raw.customSources)) {
          state.customSources = raw.customSources.filter((s) => core.isPlainObject(s) && typeof s.url === 'string' && typeof s.name === 'string')
        }
      }
    } catch { /* 读取失败时使用默认配置，不阻塞界面 */ }
    loaded = true
  }

  async function saveState() {
    await core.atomicWriteJson(stateFile, {
      version: VERSION,
      updatedAt: new Date().toISOString(),
      config: state.config,
      customSources: state.customSources,
    })
  }

  function mutate(fn) {
    const run = lock.then(async () => {
      await loadState()
      return fn()
    })
    lock = run.catch(() => {})
    return run
  }

  async function buildPayload(options = {}) {
    await loadState()
    const force = Boolean(options.force)
    const cacheKey = JSON.stringify([state.config.skillRoot, state.config.backupRoot, state.customSources])
    if (!force && snapshotCache && snapshotCache.key === cacheKey && Date.now() - snapshotCache.at < SNAPSHOT_TTL_MS) {
      return snapshotCache.payload
    }
    const skills = await core.scanSkills(state.config.skillRoot)
    const backups = await core.listBackups(state.config.backupRoot)
    const sources = core.listSources(state.customSources)
    const payload = {
      ok: true,
      version: VERSION,
      config: state.config,
      skills,
      backups,
      sources,
      builtinSources: core.BUILTIN_SOURCES.length,
    }
    snapshotCache = { key: cacheKey, at: Date.now(), payload }
    return payload
  }

  async function handle(method, route, body, options = {}) {
    if (method === 'GET' && (route === '/state' || route === '/')) return buildPayload(options)

    if (method === 'POST' && route === '/store/list') {
      await loadState()
      const sourceId = String(body?.sourceId || '')
      const source = core.listSources(state.customSources).find((s) => s.id === sourceId)
      if (!source) throw new Error('技能来源不存在，可能已被删除')
      const listing = await installer.listSourceSkills(source, { force: Boolean(body?.force) })
      const local = await core.scanSkills(state.config.skillRoot)
      const installed = new Set(local.map((s) => s.dirName))
      return { ok: true, ...listing, skills: listing.skills.map((s) => ({ ...s, installed: installed.has(s.dirName) })) }
    }

    if (method === 'POST' && route === '/store/install') {
      return mutate(async () => {
        const sourceId = String(body?.sourceId || '')
        const source = core.listSources(state.customSources).find((s) => s.id === sourceId)
        if (!source) throw new Error('技能来源不存在，可能已被删除')
        const result = await installer.installRemoteSkill({
          source,
          skillRoot: state.config.skillRoot,
          backupRoot: state.config.backupRoot,
          skillPath: String(body?.path || ''),
        })
        return { ...(await buildPayload({ force: true })), result, message: `已安装技能：${result.name}` }
      })
    }

    if (method === 'POST' && route === '/store/uninstall') {
      return mutate(async () => {
        const dirName = body?.dirName
        const result = await core.moveSkillToBackup({
          skillRoot: state.config.skillRoot,
          backupRoot: state.config.backupRoot,
          dirName,
          reason: 'uninstall',
        })
        return { ...(await buildPayload({ force: true })), result, message: `已卸载技能：${result.skillName}（已移入备份，可恢复）` }
      })
    }

    if (method === 'POST' && route === '/skills/move') {
      return mutate(async () => {
        const dirName = body?.dirName
        const result = await core.moveSkillToBackup({
          skillRoot: state.config.skillRoot,
          backupRoot: state.config.backupRoot,
          dirName,
          reason: 'manual',
        })
        return { ...(await buildPayload({ force: true })), result, message: `已移入备份：${result.skillName}` }
      })
    }

    if (method === 'POST' && route === '/skills/move-batch') {
      return mutate(async () => {
        const result = await core.moveSkillsToBackup({
          skillRoot: state.config.skillRoot,
          backupRoot: state.config.backupRoot,
          dirNames: body?.dirNames,
          reason: 'manual',
        })
        if (result.moved.length === 0) {
          const first = result.failed[0]
          throw new Error(first ? `移入备份失败：${first.error}` : '移入备份失败')
        }
        const payload = await buildPayload({ force: true })
        let message = `已移入备份 ${result.moved.length} 个技能`
        if (result.failed.length > 0) {
          message += `；${result.failed.length} 个失败：${result.failed.slice(0, 3).map((f) => `${f.dirName}（${f.error}）`).join('；')}${result.failed.length > 3 ? ' 等' : ''}`
        }
        return { ...payload, result, message }
      })
    }

    if (method === 'POST' && route === '/skills/restore') {
      return mutate(async () => {
        const backupId = body?.id
        const result = await core.restoreBackup({
          skillRoot: state.config.skillRoot,
          backupRoot: state.config.backupRoot,
          backupId,
        })
        return { ...(await buildPayload({ force: true })), result, message: `已恢复技能：${result.skillName}` }
      })
    }

    if (method === 'POST' && route === '/import/scan') {
      await loadState()
      const inputPath = String(body?.path || state.config.importDir || '').trim()
      if (!inputPath) {
        const err = new Error('请填写下载目录或压缩包路径')
        err.statusCode = 400
        throw err
      }
      const result = await core.scanImports(inputPath)
      return { ok: true, ...result }
    }

    if (method === 'POST' && route === '/import/apply') {
      return mutate(async () => {
        const inputPath = String(body?.path || '').trim()
        if (!inputPath) {
          const err = new Error('请先填写下载目录或压缩包路径并重新扫描')
          err.statusCode = 400
          throw err
        }
        const result = await core.importSkill({
          skillRoot: state.config.skillRoot,
          backupRoot: state.config.backupRoot,
          inputPath,
          relPath: String(body?.relPath || '.'),
          overwrite: false,
        })
        return { ...(await buildPayload({ force: true })), result, message: `已导入技能：${result.name}` }
      })
    }

    if (method === 'POST' && route === '/sources') {
      return mutate(async () => {
        const action = body?.action
        if (action === 'add') {
          const source = core.validateSource(body?.source)
          const exists = state.customSources.some((s) => s.url === source.url)
          if (exists) throw new Error('这个网址已经在自定义来源里了')
          state.customSources.unshift({ id: core.newSourceId(), ...source })
          await saveState()
          return { ...(await buildPayload({ force: true })), message: '已添加来源' }
        }
        if (action === 'remove') {
          const id = String(body?.id || '')
          if (!id.startsWith('custom-')) throw new Error('内置来源不可删除')
          const before = state.customSources.length
          state.customSources = state.customSources.filter((s) => s.id !== id)
          if (state.customSources.length === before) throw new Error('来源不存在')
          await saveState()
          return { ...(await buildPayload({ force: true })), message: '已删除来源' }
        }
        throw new Error('未知的来源操作')
      })
    }

    if (method === 'POST' && route === '/config') {
      return mutate(async () => {
        const next = { ...state.config }
        if (typeof body?.backupRoot === 'string') next.backupRoot = path.resolve(core.expandHome(body.backupRoot.trim()))
        if (typeof body?.importDir === 'string') next.importDir = path.resolve(core.expandHome(body.importDir.trim()))
        core.validateRoots(next)
        state.config = next
        await saveState()
        return { ...(await buildPayload({ force: true })), message: '设置已保存' }
      })
    }

    if (method === 'POST' && route === '/reveal') {
      // 仅返回路径，交给用户自行打开；不在此处启动外部程序
      await loadState()
      return { ok: true, skillRoot: state.config.skillRoot, backupRoot: state.config.backupRoot, importDir: state.config.importDir }
    }

    const err = new Error(`未知接口：${method} ${route}`)
    err.statusCode = 404
    throw err
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: API_BASE,
    handler: async (req, res) => {
      try {
        await loadState()
        const raw = String(req.url || '/')
        const pathname = raw.split('?')[0]
        const sub = pathname.startsWith(API_BASE) ? pathname.slice(API_BASE.length) : pathname
        const route = `/${sub.replace(/^\/+|\/+$/g, '')}`
        const method = String(req.method || 'GET').toUpperCase()
        if (method !== 'GET' && method !== 'POST') {
          const err = new Error('不支持的请求方法')
          err.statusCode = 405
          throw err
        }
        const body = method === 'POST' ? await readJsonBody(req) : {}
        const queryIndex = raw.indexOf('?')
        const query = new URLSearchParams(queryIndex >= 0 ? raw.slice(queryIndex + 1) : '')
        const options = { force: query.get('refresh') === '1' }
        const payload = await handle(method, route === '/' ? '/' : route, body, options)
        sendJson(res, 200, payload)
      } catch (err) {
        let status = errorStatus(err)
        // 写锁队列里可能延迟加载额外参数，但错误本身已经足够给用户看
        sendJson(res, status, { ok: false, error: err && err.message ? err.message : String(err) })
      }
    },
  }), '@duma520/dsh-skill-manager/api')

  // 暴露给同进程插件/调试使用；不依赖它完成管理功能
  ctx.effect(() => () => {}, '@duma520/dsh-skill-manager/lifecycle')
}

export default { name, inject, VERSION, apply }
