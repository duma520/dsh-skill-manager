// @duma520/dsh-skill-manager — 文件系统核心逻辑（无 Cordis 依赖，可单元测试）
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export const VERSION = '1.0.3'
export const BUILTIN_SOURCES = Object.freeze([
  {
    id: 'builtin-anthropics',
    name: 'Anthropic 官方技能库',
    url: 'https://github.com/anthropics/skills',
    description: 'Anthropic 官方公开的 Agent Skills 合集，涵盖文档、设计、工程等可复用技能。',
    tag: '官方',
    builtin: true,
  },
  {
    id: 'builtin-superpowers',
    name: 'Superpowers',
    url: 'https://github.com/obra/superpowers',
    description: '社区热门 Agent Skills 框架与软件开发方法论技能集。',
    tag: '工程',
    builtin: true,
  },
  {
    id: 'builtin-dsh',
    name: 'DeepSeek Harness 官方仓库',
    url: 'https://github.com/deepseek-ai/deepseek-harness',
    description: 'DSH 官方源码、文档与 issue/discussion 入口。',
    tag: 'DSH',
    builtin: true,
  },
  {
    id: 'builtin-reverse-skill',
    name: 'dsh-reverse-skill',
    url: 'https://github.com/dhicoc/dsh-reverse-skill',
    description: '以 DSH Cordis 插件形式打包的逆向/安全研究技能包（88 个 SKILL.md）。',
    tag: '安全逆向',
    builtin: true,
  },
  {
    id: 'builtin-vercel-skills',
    name: 'vercel-labs/skills',
    url: 'https://github.com/vercel-labs/skills',
    description: 'Vercel 开源 agent skills 工具（npx skills）与技能生态。',
    tag: '工具链',
    builtin: true,
  },
])

export function createDefaults(dshHome) {
  const home = path.resolve(dshHome || process.env.DSH_HOME || path.join(os.homedir(), '.dsh'))
  const skillRoot = path.join(home, 'skills')
  let backupRoot = path.join(home, 'skills-backup')
  if (process.platform === 'win32') {
    const gRoot = 'G:\\DSH'
    try {
      if (fs.existsSync(gRoot) && fs.statSync(gRoot).isDirectory()) backupRoot = path.join(gRoot, 'skills-backup')
    } catch { /* 保留 home 下的默认备份目录 */ }
  }
  return {
    skillRoot,
    backupRoot: path.resolve(backupRoot),
    importDir: path.resolve(path.join(os.homedir(), 'Downloads')),
  }
}

export function dataDirFor(dshHome) {
  const home = path.resolve(dshHome || process.env.DSH_HOME || path.join(os.homedir(), '.dsh'))
  return path.join(home, 'skill-manager')
}

export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function normalizeConfig(raw, defaults) {
  const out = { ...defaults }
  if (!isPlainObject(raw)) return out
  for (const key of ['skillRoot', 'backupRoot', 'importDir']) {
    const val = raw[key]
    if (typeof val === 'string' && val.trim()) out[key] = path.resolve(expandHome(val.trim()))
  }
  return out
}

export function pathsOverlap(a, b) {
  const ra = path.resolve(a)
  const rb = path.resolve(b)
  const rel = path.relative(ra, rb)
  const inside = rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
  if (inside) return true
  const rel2 = path.relative(rb, ra)
  return rel2 === '' || (!rel2.startsWith('..') && !path.isAbsolute(rel2))
}

export function validateRoots(config) {
  for (const key of ['skillRoot', 'backupRoot', 'importDir']) {
    if (typeof config[key] !== 'string' || !config[key].trim()) throw new Error(`配置项 ${key} 必须是非空路径`)
    if (!path.isAbsolute(config[key])) throw new Error(`配置项 ${key} 必须是绝对路径`)
  }
  if (pathsOverlap(config.skillRoot, config.backupRoot)) {
    throw new Error('技能目录与备份目录不能相同，也不能互相包含')
  }
  if (path.resolve(config.importDir) === path.resolve(config.skillRoot)) {
    throw new Error('导入目录不能与技能目录相同')
  }
}

export function expandHome(input) {
  if (typeof input !== 'string') return input
  const s = input.trim()
  if (s === '~') return os.homedir()
  if (s.startsWith('~/') || s.startsWith('~\\')) return path.join(os.homedir(), s.slice(2))
  return s
}

export function validateLeafName(name, label = '名称') {
  if (typeof name !== 'string') throw new Error(`${label}必须是字符串`)
  const trimmed = name.trim()
  if (!trimmed) throw new Error(`${label}不能为空`)
  if (trimmed === '.' || trimmed === '..') throw new Error(`${label}非法`)
  if (/[\\/:*?"<>|\x00-\x1f]/.test(trimmed)) throw new Error(`${label}包含非法字符：${name}`)
  if (/[. ]$/.test(trimmed)) throw new Error(`${label}不能以点或空格结尾`)
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(trimmed)) throw new Error(`${label}是系统保留名`)
  if (Buffer.byteLength(trimmed, 'utf8') > 240) throw new Error(`${label}过长`)
  return trimmed
}

export function resolveChild(root, leaf, label = '名称') {
  const safe = validateLeafName(leaf, label)
  const rootAbs = path.resolve(root)
  const resolved = path.resolve(rootAbs, safe)
  const rel = path.relative(rootAbs, resolved)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel) || rel.includes(path.sep)) {
    throw new Error(`${label}越界：${leaf}`)
  }
  return resolved
}

export function resolveRelative(root, relPath) {
  if (typeof relPath !== 'string') throw new Error('相对路径必须是字符串')
  if (path.isAbsolute(relPath) || /^[A-Za-z]:[\\/]/.test(relPath)) throw new Error('相对路径不能是绝对路径')
  const rootAbs = path.resolve(root)
  const resolved = path.resolve(rootAbs, relPath || '.')
  const rel = path.relative(rootAbs, resolved)
  if (rel.startsWith('..') || path.isAbsolute(rel)) throw new Error('相对路径越界')
  return resolved
}

export async function pathExists(p) {
  try {
    await fsp.lstat(p)
    return true
  } catch (err) {
    if (err && err.code === 'ENOENT') return false
    throw err
  }
}

export async function ensureDir(dir) {
  await fsp.mkdir(dir, { recursive: true })
}

export async function atomicWriteJson(file, value) {
  await ensureDir(path.dirname(file))
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  await fsp.writeFile(tmp, JSON.stringify(value, null, 2) + '\n', 'utf8')
  await fsp.rename(tmp, file)
}

export async function readJsonFile(file, fallback) {
  try {
    return JSON.parse(await fsp.readFile(file, 'utf8'))
  } catch (err) {
    if (err && err.code === 'ENOENT') return fallback
    return fallback
  }
}

/** 简单的 SKILL.md frontmatter 解析：name / description，支持 | 和 > 块。 */
export function parseFrontmatter(text) {
  const result = { name: '', description: '', hasFrontmatter: false }
  if (typeof text !== 'string') return result
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const lines = clean.split('\n')
  if (lines[0].trim() !== '---') return result
  let end = -1
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].trim() === '---') { end = i; break }
  }
  if (end < 0) return result
  result.hasFrontmatter = true
  let i = 1
  while (i < end) {
    const m = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i])
    if (!m) { i += 1; continue }
    const key = m[1]
    let val = m[2].trim()
    const start = i
    if (/^[|>][-+]?$/.test(val)) {
      const block = []
      i += 1
      while (i < end && (/^\s+/.test(lines[i]) || lines[i].trim() === '')) {
        block.push(lines[i].replace(/^\s{1,}/, ''))
        i += 1
      }
      val = val.startsWith('>') ? block.join(' ').trim() : block.join('\n').trim()
    } else {
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1)
      }
      i += 1
    }
    if (key === 'name' && !result.name) result.name = val
    if (key === 'description' && !result.description) result.description = val
    if (i === start) i += 1
  }
  return result
}

function fallbackDescription(text) {
  if (typeof text !== 'string') return ''
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  let body = clean
  if (clean.startsWith('---')) {
    const end = clean.indexOf('\n---', 3)
    if (end >= 0) body = clean.slice(end + 4)
  }
  for (const raw of body.split('\n')) {
    const line = raw.trim()
    if (!line || line.startsWith('#') || line.startsWith('```') || line.startsWith('<!--')) continue
    return line.replace(/^[-*]\s+/, '').slice(0, 320)
  }
  return ''
}

export async function readSkillMeta(skillDir) {
  const skillFile = path.join(skillDir, 'SKILL.md')
  let text = ''
  let stat = null
  try {
    stat = await fsp.stat(skillFile)
    const fh = await fsp.open(skillFile, 'r')
    try {
      const buf = Buffer.alloc(256 * 1024)
      const { bytesRead } = await fh.read(buf, 0, buf.length, 0)
      text = buf.subarray(0, bytesRead).toString('utf8')
    } finally {
      await fh.close()
    }
  } catch (err) {
    if (!err || err.code !== 'ENOENT') throw err
  }
  const fm = parseFrontmatter(text)
  const dirName = path.basename(skillDir)
  const name = (fm.name || dirName).trim()
  const description = (fm.description || fallbackDescription(text)).trim()
  return { name, description, hasSkillFile: Boolean(stat), skillBytes: stat ? stat.size : 0, mtimeMs: stat ? stat.mtimeMs : 0 }
}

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

export async function scanSkills(skillRoot) {
  const root = path.resolve(skillRoot)
  let entries
  try {
    entries = await fsp.readdir(root, { withFileTypes: true })
  } catch (err) {
    if (err && err.code === 'ENOENT') return []
    throw err
  }
  const dirs = entries.filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
  const metas = await mapLimit(dirs, 24, async (entry) => {
    const dir = path.join(root, entry.name)
    try {
      const meta = await readSkillMeta(dir)
      if (!meta.hasSkillFile) return null
      return { dirName: entry.name, name: meta.name, description: meta.description, skillBytes: meta.skillBytes, mtimeMs: meta.mtimeMs }
    } catch { return null /* 单个坏技能不阻塞整体列表 */ }
  })
  const skills = metas.filter(Boolean)
  skills.sort((a, b) => a.dirName.localeCompare(b.dirName, 'zh-Hans-CN'))
  return skills
}

export function timestampId(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}`
}

export async function makeBackupId(backupRoot, dirName) {
  const base = `${timestampId()}-${dirName}`.slice(0, 180)
  let id = base
  let n = 2
  while (await pathExists(path.join(backupRoot, id))) {
    id = `${base}-${n}`
    n += 1
  }
  return id
}

export async function copyDirSafe(src, dest, opts = {}) {
  const skipNames = new Set(opts.skipNames || ['.git', '.DS_Store'])
  async function copyDir(from, to) {
    const st = await fsp.lstat(from)
    if (st.isSymbolicLink()) throw new Error(`不支持包含符号链接的目录：${from}`)
    if (!st.isDirectory()) throw new Error(`不是目录：${from}`)
    await ensureDir(to)
    const entries = await fsp.readdir(from, { withFileTypes: true })
    for (const entry of entries) {
      if (skipNames.has(entry.name)) continue
      const s = path.join(from, entry.name)
      const d = path.join(to, entry.name)
      const est = await fsp.lstat(s)
      if (est.isSymbolicLink()) throw new Error(`不支持包含符号链接的文件：${s}`)
      if (est.isDirectory()) {
        await copyDir(s, d)
      } else if (est.isFile()) {
        await fsp.copyFile(s, d, fs.constants.COPYFILE_EXCL)
      }
    }
  }
  await copyDir(src, dest)
}

export async function countFiles(root, skipNames = new Set(['.git', '.DS_Store'])) {
  let count = 0
  async function walk(dir) {
    const entries = await fsp.readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      if (skipNames.has(entry.name)) continue
      const p = path.join(dir, entry.name)
      const st = await fsp.lstat(p)
      if (st.isSymbolicLink()) throw new Error(`不支持符号链接：${p}`)
      if (st.isDirectory()) await walk(p)
      else if (st.isFile()) count += 1
    }
  }
  await walk(root)
  return count
}

export async function moveDirectory(src, dest) {
  await ensureDir(path.dirname(dest))
  if (await pathExists(dest)) throw new Error(`目标已存在：${dest}`)
  try {
    await fsp.rename(src, dest)
  } catch (err) {
    if (!err || err.code !== 'EXDEV') throw err
    const before = await countFiles(src)
    try {
      await copyDirSafe(src, dest)
      const after = await countFiles(dest)
      if (before !== after) throw new Error(`跨盘复制后文件数不一致：${before} -> ${after}`)
      await fsp.rm(src, { recursive: true, force: false })
    } catch (copyErr) {
      try { await fsp.rm(dest, { recursive: true, force: true }) } catch { /* 清理失败不覆盖原始错误 */ }
      throw copyErr
    }
  }
}

export async function readManifest(entryDir) {
  try {
    const manifest = JSON.parse(await fsp.readFile(path.join(entryDir, 'manifest.json'), 'utf8'))
    if (!isPlainObject(manifest) || typeof manifest.dirName !== 'string') return null
    validateLeafName(manifest.dirName, '备份技能目录名')
    return manifest
  } catch {
    return null
  }
}

export async function listBackups(backupRoot) {
  const root = path.resolve(backupRoot)
  let entries
  try {
    entries = await fsp.readdir(root, { withFileTypes: true })
  } catch (err) {
    if (err && err.code === 'ENOENT') return []
    throw err
  }
  const dirs = entries.filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
  const rows = await mapLimit(dirs, 16, async (entry) => {
    const entryDir = path.join(root, entry.name)
    const manifest = await readManifest(entryDir)
    if (!manifest) return null
    let ok = true
    try {
      const st = await fsp.lstat(path.join(entryDir, manifest.dirName))
      ok = st.isDirectory() && !st.isSymbolicLink()
      if (ok) await fsp.access(path.join(entryDir, manifest.dirName, 'SKILL.md'))
    } catch { ok = false }
    return {
      id: entry.name,
      dirName: manifest.dirName,
      skillName: manifest.skillName || manifest.dirName,
      description: manifest.description || '',
      movedAt: manifest.movedAt || '',
      reason: manifest.reason || 'manual',
      ok,
    }
  })
  const backups = rows.filter(Boolean)
  backups.sort((a, b) => String(b.movedAt).localeCompare(String(a.movedAt)))
  return backups
}

export async function moveSkillToBackup({ skillRoot, backupRoot, dirName, reason = 'manual' }) {
  validateRoots({ skillRoot, backupRoot, importDir: os.tmpdir() })
  const src = resolveChild(skillRoot, dirName, '技能目录名')
  const st = await fsp.lstat(src).catch(() => null)
  if (!st) throw new Error(`技能不存在：${dirName}`)
  if (st.isSymbolicLink()) throw new Error('该技能是符号链接，工具不会移动符号链接')
  if (!st.isDirectory()) throw new Error('只能管理技能文件夹')
  try { await fsp.access(path.join(src, 'SKILL.md')) } catch { throw new Error(`技能缺少 SKILL.md：${dirName}`) }
  const meta = await readSkillMeta(src)
  await ensureDir(backupRoot)
  const id = await makeBackupId(backupRoot, dirName)
  const entryDir = path.join(backupRoot, id)
  await fsp.mkdir(entryDir)
  const dest = path.join(entryDir, dirName)
  const movedAt = new Date().toISOString()
  const manifest = {
    id, dirName,
    skillName: meta.name || dirName,
    description: meta.description || '',
    movedAt,
    fromRoot: path.resolve(skillRoot),
    reason,
  }
  try {
    await moveDirectory(src, dest)
    await atomicWriteJson(path.join(entryDir, 'manifest.json'), manifest)
  } catch (err) {
    if (await pathExists(dest)) {
      try { await moveDirectory(dest, src) } catch { /* 保留两边现场，交给用户处理 */ }
    }
    try { await fsp.rm(entryDir, { recursive: true, force: true }) } catch { /* 忽略清理错误 */ }
    throw err
  }
  return { id, dirName, skillName: manifest.skillName, movedAt, reason }
}

/**
 * 批量把技能移入备份。逐个执行，单个失败不影响其他技能；
 * 返回 moved / failed 清单供界面精确反馈（不因一个坏目录丢掉整批）。
 */
export async function moveSkillsToBackup({ skillRoot, backupRoot, dirNames, reason = 'manual' }) {
  validateRoots({ skillRoot, backupRoot, importDir: os.tmpdir() })
  if (!Array.isArray(dirNames) || dirNames.length === 0) throw new Error('请至少选择一个要移入备份的技能')
  if (dirNames.length > 500) throw new Error('一次最多移动 500 个技能')
  const unique = []
  const seen = new Set()
  for (const raw of dirNames) {
    if (typeof raw !== 'string' || !raw.trim()) throw new Error('技能目录名不能为空')
    const name = raw.trim()
    if (seen.has(name)) continue
    seen.add(name)
    unique.push(name)
  }
  const moved = []
  const failed = []
  for (const dirName of unique) {
    try {
      const result = await moveSkillToBackup({ skillRoot, backupRoot, dirName, reason })
      moved.push(result)
    } catch (err) {
      failed.push({ dirName, error: err && err.message ? err.message : String(err) })
    }
  }
  return { moved, failed }
}

export async function restoreBackup({ skillRoot, backupRoot, backupId }) {
  validateRoots({ skillRoot, backupRoot, importDir: os.tmpdir() })
  const id = validateLeafName(backupId, '备份编号')
  const entryDir = path.join(path.resolve(backupRoot), id)
  const manifest = await readManifest(entryDir)
  if (!manifest) throw new Error('备份记录不存在或已损坏')
  const dirName = validateLeafName(manifest.dirName, '备份技能目录名')
  const src = path.join(entryDir, dirName)
  const st = await fsp.lstat(src).catch(() => null)
  if (!st) throw new Error('备份里的技能目录已丢失')
  if (st.isSymbolicLink() || !st.isDirectory()) throw new Error('备份内容不是正常目录')
  await fsp.access(path.join(src, 'SKILL.md'))
  const target = resolveChild(skillRoot, dirName, '技能目录名')
  if (await pathExists(target)) throw new Error(`技能目录已存在，不能覆盖：${dirName}`)
  await moveDirectory(src, target)
  try { await fsp.rm(entryDir, { recursive: true, force: true }) } catch { /* 备份条目清理失败不影响已恢复的技能 */ }
  return { dirName, skillName: manifest.skillName || dirName }
}

async function walkForSkills(root, depth, found, maxDepth) {
  if (found.length >= 200 || depth > maxDepth) return
  let entries
  try {
    entries = await fsp.readdir(root, { withFileTypes: true })
  } catch { return }
  const hasSkill = entries.some((e) => e.isFile() && e.name === 'SKILL.md')
  if (hasSkill) {
    const meta = await readSkillMeta(root)
    found.push({
      sourcePath: root,
      dirName: path.basename(root),
      skillName: meta.name || path.basename(root),
      description: meta.description || '',
    })
    return
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === '__MACOSX') continue
    await walkForSkills(path.join(root, entry.name), depth + 1, found, maxDepth)
  }
}

async function extractZip(zipPath, destDir) {
  if (process.platform !== 'win32') {
    const tar = 'tar'
    await execFileAsync(tar, ['-xf', zipPath, '-C', destDir], { maxBuffer: 4 * 1024 * 1024 })
    return
  }
  const tar = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe')
  try { await fsp.access(tar) } catch { throw new Error('系统缺少 tar.exe，无法解压 zip；请改为解压后填写文件夹路径') }
  await execFileAsync(tar, ['-xf', zipPath, '-C', destDir], { windowsHide: true, maxBuffer: 4 * 1024 * 1024 })
}

export async function withImportRoot(inputPath, fn) {
  const abs = path.resolve(expandHome(inputPath))
  const st = await fsp.stat(abs)
  if (st.isDirectory()) return fn(abs)
  if (st.isFile() && /\.zip$/i.test(abs)) {
    const temp = await fsp.mkdtemp(path.join(os.tmpdir(), 'dsh-skill-import-'))
    try {
      await extractZip(abs, temp)
      return await fn(temp)
    } finally {
      try { await fsp.rm(temp, { recursive: true, force: true }) } catch { /* 临时目录清理失败可忽略 */ }
    }
  }
  throw new Error('导入路径必须是技能文件夹或 .zip 压缩包')
}

export async function scanImports(inputPath) {
  const abs = path.resolve(expandHome(inputPath))
  return withImportRoot(abs, async (root) => {
    const found = []
    await walkForSkills(root, 0, found, 4)
    return {
      inputPath: abs,
      candidates: found.map((c) => ({
        relPath: path.relative(root, c.sourcePath) || '.',
        dirName: c.dirName,
        skillName: c.skillName,
        description: c.description,
      })),
    }
  })
}

export function normalizeSkillFolderName(name) {
  const raw = String(name || '').trim().replace(/\s+/g, '-')
  return validateLeafName(raw, '技能目录名')
}

export async function importSkill({ skillRoot, backupRoot, inputPath, relPath = '.', overwrite = false }) {
  if (!backupRoot) throw new Error('缺少备份目录配置')
  validateRoots({ skillRoot, backupRoot, importDir: os.tmpdir() })
  await ensureDir(skillRoot)
  return withImportRoot(inputPath, async (root) => {
    const candidate = resolveRelative(root, relPath)
    const st = await fsp.lstat(candidate).catch(() => null)
    if (!st || !st.isDirectory() || st.isSymbolicLink()) throw new Error('导入候选项不是普通技能目录')
    const skillFile = path.join(candidate, 'SKILL.md')
    await fsp.access(skillFile)
    const meta = await readSkillMeta(candidate)
    const targetName = normalizeSkillFolderName(meta.name || path.basename(candidate))
    const target = resolveChild(skillRoot, targetName, '技能目录名')
    if (await pathExists(target)) {
      if (!overwrite) throw new Error(`已存在同名技能：${targetName}（未覆盖）`)
      await moveSkillToBackup({ skillRoot, backupRoot, dirName: targetName, reason: 'replace-before-import' })
    }
    try {
      await copyDirSafe(candidate, target)
    } catch (err) {
      try { await fsp.rm(target, { recursive: true, force: true }) } catch { /* 忽略回滚错误 */ }
      throw err
    }
    return { dirName: targetName, name: meta.name || targetName, description: meta.description || '' }
  })
}

export function listSources(customSources) {
  const custom = Array.isArray(customSources) ? customSources : []
  return [...BUILTIN_SOURCES.map((s) => ({ ...s })), ...custom.map((s) => ({ ...s, builtin: false }))]
}

export function validateSource(input) {
  if (!isPlainObject(input)) throw new Error('来源数据格式不正确')
  const name = String(input.name || '').trim()
  if (!name) throw new Error('来源名称不能为空')
  if (name.length > 80) throw new Error('来源名称过长（最多 80 字）')
  const rawUrl = String(input.url || '').trim()
  let url
  try { url = new URL(rawUrl) } catch { throw new Error('网址格式不正确') }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('只允许 http/https 网址')
  const description = String(input.description || '').trim().slice(0, 300)
  const tag = String(input.tag || '自定义').trim().slice(0, 20) || '自定义'
  return { name, url: url.href, description, tag }
}

export function newSourceId() {
  return `custom-${crypto.randomUUID()}`
}
