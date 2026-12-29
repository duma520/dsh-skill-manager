// @duma520/dsh-skill-manager — 在线技能安装（GitHub 仓库来源，零第三方依赖）
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import * as core from './core.js'

const LIST_TTL_MS = 5 * 60 * 1000
const MAX_FILES = 400
const MAX_FILE_BYTES = 8 * 1024 * 1024
const MAX_TOTAL_BYTES = 30 * 1024 * 1024
const cache = new Map()

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length)
  let next = 0
  async function run() {
    while (true) {
      const index = next
      next += 1
      if (index >= items.length) return
      results[index] = await worker(items[index], index)
    }
  }
  const workers = Math.min(Math.max(1, limit), items.length)
  await Promise.all(Array.from({ length: workers }, run))
  return results
}

export function parseGithubSource(url) {
  let parsed
  try { parsed = new URL(String(url || '').trim()) } catch { throw new Error('技能来源网址格式不正确') }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') throw new Error('技能来源必须是 http/https 网址')
  const host = parsed.hostname.toLowerCase()
  if (host !== 'github.com' && host !== 'www.github.com') {
    throw new Error('在线安装目前只支持 GitHub 仓库来源（https://github.com/owner/repo）')
  }
  const segments = parsed.pathname.split('/').filter(Boolean).map((s) => {
    try { return decodeURIComponent(s) } catch { return s }
  })
  if (segments.length < 2) throw new Error('无法从网址识别 GitHub 仓库，应类似 https://github.com/owner/repo')
  const owner = segments[0]
  const repo = segments[1].replace(/\.git$/i, '')
  let branch = null
  let subPath = null
  if (segments[2] === 'tree' && segments.length >= 4) {
    branch = segments[3]
    subPath = segments.slice(4).join('/') || null
  } else if (segments[2] === 'blob' && segments.length >= 5) {
    branch = segments[3]
    subPath = segments.slice(4, -1).join('/') || null
  }
  return { owner, repo, branch, subPath }
}

function encodePath(p) {
  return String(p).split('/').map((s) => encodeURIComponent(s)).join('/')
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 20000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } catch (err) {
    if (err && err.name === 'AbortError') throw new Error(`请求超时（${Math.round(timeoutMs / 1000)} 秒）：${url}`)
    throw new Error(`网络请求失败：${err && err.message ? err.message : String(err)}`)
  } finally {
    clearTimeout(timer)
  }
}

async function githubJson(url) {
  const res = await fetchWithTimeout(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'dsh-skill-manager',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  })
  if (!res.ok) {
    if (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0') {
      throw new Error('GitHub API 匿名请求已限流（每小时 60 次），请稍后再试')
    }
    if (res.status === 404) throw new Error('GitHub 仓库不存在或不是公开仓库')
    throw new Error(`GitHub API 请求失败（HTTP ${res.status}）`)
  }
  return res.json()
}

async function fetchText(url, timeoutMs = 30000) {
  const res = await fetchWithTimeout(url, { headers: { 'User-Agent': 'dsh-skill-manager' } }, timeoutMs)
  if (!res.ok) throw new Error(`下载失败（HTTP ${res.status}）`)
  return res.text()
}

async function fetchBinary(url, timeoutMs = 30000) {
  const res = await fetchWithTimeout(url, { headers: { 'User-Agent': 'dsh-skill-manager' } }, timeoutMs)
  if (!res.ok) throw new Error(`下载失败（HTTP ${res.status}）`)
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length > MAX_FILE_BYTES) throw new Error(`文件过大（${buf.length} 字节，单文件上限 ${MAX_FILE_BYTES} 字节）`)
  return buf
}

function excerpt(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const lines = clean.split('\n')
  let bodyStart = 0
  if (lines[0] && lines[0].trim() === '---') {
    for (let i = 1; i < lines.length; i += 1) {
      if (lines[i].trim() === '---') { bodyStart = i + 1; break }
    }
  }
  for (let i = bodyStart; i < lines.length; i += 1) {
    const line = lines[i].trim()
    if (!line || line.startsWith('#') || line.startsWith('```') || line.startsWith('<!--')) continue
    return line.replace(/^[-*]\s+/, '').slice(0, 320)
  }
  return ''
}

function safeDirName(name, fallback) {
  try { return core.normalizeSkillFolderName(name || fallback) } catch { /* 尝试清洗后重试 */ }
  const cleaned = String(name || fallback || 'skill')
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .replace(/\.+$/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 80)
  try { return core.normalizeSkillFolderName(cleaned || 'skill') } catch { return String(fallback || 'skill').slice(0, 80) }
}

function isIgnoredPath(p) {
  return p.split('/').some((seg) => seg === '.git' || seg === 'node_modules' || seg === '__MACOSX' || seg.startsWith('.'))
}

async function fetchRepoTree(source, force = false) {
  const key = `${source.id}|${source.url}`
  const hit = cache.get(key)
  if (!force && hit && Date.now() - hit.at < LIST_TTL_MS) return hit
  const parsed = parseGithubSource(source.url)
  const apiBase = `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`
  const info = await githubJson(apiBase)
  const defaultBranch = info.default_branch || 'main'
  const ref = parsed.branch || defaultBranch
  const treeUrl = `${apiBase}/git/trees/${encodePath(ref)}?recursive=1`
  const treeResponse = await githubJson(treeUrl)
  const tree = Array.isArray(treeResponse.tree) ? treeResponse.tree : []
  const entry = {
    at: Date.now(),
    parsed,
    owner: parsed.owner,
    repo: parsed.repo,
    ref,
    defaultBranch,
    description: info.description || '',
    htmlUrl: info.html_url || `https://github.com/${parsed.owner}/${parsed.repo}`,
    truncated: Boolean(treeResponse.truncated),
    tree,
  }
  cache.set(key, entry)
  return entry
}

function skillFilesOf(treeEntry, skillDir) {
  const prefix = skillDir ? `${skillDir}/` : ''
  return treeEntry.tree.filter((item) => {
    if (!item || item.type !== 'blob' || typeof item.path !== 'string') return false
    if (skillDir ? !item.path.startsWith(prefix) : false) return false
    if (isIgnoredPath(item.path)) return false
    return true
  })
}

function skillDocFiles(treeEntry, subPath) {
  const base = subPath ? `${subPath.replace(/\/+$/g, '')}` : ''
  return treeEntry.tree.filter((item) => {
    if (!item || item.type !== 'blob' || typeof item.path !== 'string') return false
    if (item.path !== 'SKILL.md' && !item.path.endsWith('/SKILL.md')) return false
    if (isIgnoredPath(item.path)) return false
    if (base && !(item.path === `${base}/SKILL.md` || item.path.startsWith(`${base}/`))) return false
    return true
  })
}

export async function listSourceSkills(source, options = {}) {
  const treeEntry = await fetchRepoTree(source, Boolean(options.force))
  const docs = skillDocFiles(treeEntry, treeEntry.parsed.subPath).map((item) => ({
    docPath: item.path,
    skillDir: item.path === 'SKILL.md' ? '' : item.path.slice(0, -'/SKILL.md'.length),
  }))
  docs.sort((a, b) => a.docPath.localeCompare(b.docPath))
  const refEnc = encodePath(treeEntry.ref)
  const rawBase = `https://raw.githubusercontent.com/${encodeURIComponent(treeEntry.owner)}/${encodeURIComponent(treeEntry.repo)}/${refEnc}`
  const rows = await mapLimit(docs, 8, async (doc) => {
    let text = ''
    try { text = await fetchText(`${rawBase}/${encodePath(doc.docPath)}`, 20000) } catch { /* 单个技能说明读取失败不阻塞列表 */ }
    const fm = core.parseFrontmatter(text)
    const baseName = doc.skillDir ? doc.skillDir.split('/').pop() : treeEntry.repo
    const name = fm.name || baseName
    const files = skillFilesOf(treeEntry, doc.skillDir)
    const dirName = safeDirName(name, baseName)
    return {
      path: doc.skillDir,
      docPath: doc.docPath,
      dirName,
      name,
      description: fm.description || excerpt(text) || '',
      fileCount: files.length,
      sizeBytes: files.reduce((sum, f) => sum + (Number(f.size) || 0), 0),
    }
  })
  rows.sort((a, b) => String(a.name).localeCompare(String(b.name), 'zh-Hans-CN'))
  const listing = {
    sourceId: source.id,
    sourceName: source.name,
    sourceUrl: source.url,
    owner: treeEntry.owner,
    repo: treeEntry.repo,
    ref: treeEntry.ref,
    repoDescription: treeEntry.description,
    htmlUrl: treeEntry.htmlUrl,
    truncated: treeEntry.truncated,
    fetchedAt: new Date().toISOString(),
    skills: rows,
  }
  return listing
}

export async function installRemoteSkill({ source, skillRoot, backupRoot, skillPath = '', force = false }) {
  if (!source) throw new Error('请选择技能来源网站')
  const treeEntry = await fetchRepoTree(source, force)
  if (treeEntry.truncated) {
    throw new Error('这个仓库文件太多，GitHub 返回的文件列表被截断，无法保证完整安装；请换一个较小的技能仓库，或手动下载导入')
  }
  const targetPath = String(skillPath || '').replace(/^\/+|\/+$/g, '')
  const docs = skillDocFiles(treeEntry, treeEntry.parsed.subPath)
  const allowed = docs.some((item) => (item.path === 'SKILL.md' ? '' : item.path.slice(0, -'/SKILL.md'.length)) === targetPath)
  if (!allowed) throw new Error('所选技能不在这个来源的技能列表中')
  core.validateRoots({ skillRoot, backupRoot, importDir: os.tmpdir() })
  const files = skillFilesOf(treeEntry, targetPath)
  if (!files.length) throw new Error('技能目录为空，无法安装')
  if (files.length > MAX_FILES) throw new Error(`技能文件过多（${files.length} 个，上限 ${MAX_FILES} 个）`)
  const declaredBytes = files.reduce((sum, f) => sum + (Number(f.size) || 0), 0)
  if (declaredBytes > MAX_TOTAL_BYTES) throw new Error(`技能体积过大（约 ${(declaredBytes / 1024 / 1024).toFixed(1)} MB，上限 ${(MAX_TOTAL_BYTES / 1024 / 1024).toFixed(0)} MB）`)
  const temp = await fsp.mkdtemp(path.join(os.tmpdir(), 'dsh-skill-store-'))
  const staging = path.join(temp, 'skill')
  try {
    await core.ensureDir(staging)
    const refEnc = encodePath(treeEntry.ref)
    const ownerEnc = encodeURIComponent(treeEntry.owner)
    const repoEnc = encodeURIComponent(treeEntry.repo)
    const prefix = targetPath ? `${targetPath}/` : ''
    let totalBytes = 0
    await mapLimit(files, 6, async (file) => {
      const rel = targetPath ? file.path.slice(prefix.length) : file.path
      const segments = rel.split('/')
      if (!rel || segments.some((s) => !s || s === '.' || s === '..')) throw new Error('技能包含不安全的文件路径')
      const dest = path.resolve(staging, ...segments)
      const stagingAbs = path.resolve(staging) + path.sep
      if (!dest.startsWith(stagingAbs)) throw new Error('技能包含越界文件路径')
      const rawUrl = `https://raw.githubusercontent.com/${ownerEnc}/${repoEnc}/${refEnc}/${encodePath(file.path)}`
      const buf = await fetchBinary(rawUrl)
      totalBytes += buf.length
      if (totalBytes > MAX_TOTAL_BYTES) throw new Error(`技能体积超过上限（${(MAX_TOTAL_BYTES / 1024 / 1024).toFixed(0)} MB），已中止安装`)
      await fsp.mkdir(path.dirname(dest), { recursive: true })
      await fsp.writeFile(dest, buf)
    })
    await fsp.access(path.join(staging, 'SKILL.md'))
    const meta = await core.readSkillMeta(staging)
    const targetName = safeDirName(meta.name || (targetPath ? targetPath.split('/').pop() : treeEntry.repo), 'skill')
    const target = core.resolveChild(skillRoot, targetName, '技能目录名')
    if (await core.pathExists(target)) throw new Error(`本地已有同名技能：${targetName}，请先在“技能安装”列表里卸载或到“本地技能”移入备份`)
    await core.ensureDir(skillRoot)
    try {
      await core.copyDirSafe(staging, target)
    } catch (err) {
      try { await fsp.rm(target, { recursive: true, force: true }) } catch { /* 忽略回滚失败 */ }
      throw err
    }
    return { dirName: targetName, name: meta.name || targetName, description: meta.description || '', path: targetPath }
  } finally {
    try { await fsp.rm(temp, { recursive: true, force: true }) } catch { /* 临时目录清理失败可忽略 */ }
  }
}

export function clearSourceCache() {
  cache.clear()
}
