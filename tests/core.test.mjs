import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import {
  parseFrontmatter,
  readSkillMeta,
  scanSkills,
  validateLeafName,
  resolveChild,
  resolveRelative,
  pathsOverlap,
  validateRoots,
  moveSkillToBackup,
  moveSkillsToBackup,
  restoreBackup,
  listBackups,
  scanImports,
  importSkill,
  listSources,
  validateSource,
} from '../lib/core.js'

async function tmp(prefix) {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix))
}

async function makeSkill(root, dirName, { name, description, extraFile } = {}) {
  const dir = path.join(root, dirName)
  await fs.mkdir(dir, { recursive: true })
  const text = [
    '---',
    `name: ${name || dirName}`,
    `description: ${description || '测试技能简介'}`,
    '---',
    '',
    '# 标题',
    '',
    '正文第一段。',
  ].join('\n')
  await fs.writeFile(path.join(dir, 'SKILL.md'), text, 'utf8')
  if (extraFile) {
    const extraPath = path.join(dir, extraFile)
    await fs.mkdir(path.dirname(extraPath), { recursive: true })
    await fs.writeFile(extraPath, 'hello', 'utf8')
  }
  return dir
}

test('parseFrontmatter 支持单行与多行块，中文正常', () => {
  const text = '---\nname: demo-skill\ndescription: >\n  第一行说明\n  第二行说明\n---\n# 标题\n'
  const fm = parseFrontmatter(text)
  assert.equal(fm.hasFrontmatter, true)
  assert.equal(fm.name, 'demo-skill')
  assert.equal(fm.description, '第一行说明 第二行说明')
  const block = parseFrontmatter('---\nname: x\ndescription: |\n  A\n  B\n---\n')
  assert.equal(block.description, 'A\nB')
})

test('readSkillMeta 没有简介时回退正文首段', async () => {
  const root = await tmp('sm-meta-')
  const dir = path.join(root, 'foo')
  await fs.mkdir(dir)
  await fs.writeFile(path.join(dir, 'SKILL.md'), '---\nname: foo\n---\n\n# 标题\n\n这是一段说明。\n', 'utf8')
  const meta = await readSkillMeta(dir)
  assert.equal(meta.name, 'foo')
  assert.equal(meta.description, '这是一段说明。')
})

test('scanSkills 只列出含 SKILL.md 的普通目录，跳过隐藏目录', async () => {
  const root = await tmp('sm-scan-')
  await makeSkill(root, 'beta', { name: 'beta', description: 'B 技能' })
  await makeSkill(root, 'alpha', { name: 'alpha', description: 'A 技能' })
  await fs.mkdir(path.join(root, '.hidden'))
  await fs.writeFile(path.join(root, '.hidden', 'SKILL.md'), '---\nname: hidden\n---\n', 'utf8')
  await fs.mkdir(path.join(root, 'no-skill'))
  const list = await scanSkills(root)
  assert.deepEqual(list.map((x) => x.dirName), ['alpha', 'beta'])
  assert.equal(list[0].description, 'A 技能')
  assert.ok(list[0].skillBytes > 0)
})

test('validateLeafName / resolveChild / resolveRelative 拦截路径穿越', () => {
  assert.equal(validateLeafName(' good-skill '), 'good-skill')
  for (const bad of ['', '.', '..', '../x', 'a/b', 'a\\b', 'CON', 'name.', 'a:b']) {
    assert.throws(() => validateLeafName(bad), undefined, bad)
  }
  assert.throws(() => resolveChild('C:\\skills', '..\\evil'))
  assert.throws(() => resolveRelative('C:\\imports', '..\\evil'))
  assert.throws(() => resolveRelative('C:\\imports', 'C:\\Windows'))
  assert.equal(resolveRelative('C:\\imports', 'a\\b'), path.resolve('C:\\imports', 'a\\b'))
})

test('pathsOverlap 与 validateRoots 拒绝技能目录和备份目录互相包含', () => {
  assert.equal(pathsOverlap('C:\\a', 'C:\\a\\b'), true)
  assert.equal(pathsOverlap('C:\\a\\b', 'C:\\a'), true)
  assert.equal(pathsOverlap('C:\\a', 'C:\\b'), false)
  assert.throws(() => validateRoots({ skillRoot: 'C:\\a', backupRoot: 'C:\\a\\backup', importDir: 'C:\\d' }))
  assert.throws(() => validateRoots({ skillRoot: 'C:\\a', backupRoot: 'C:\\a', importDir: 'C:\\d' }))
  assert.doesNotThrow(() => validateRoots({ skillRoot: 'C:\\a\\skills', backupRoot: 'C:\\a\\skills-backup', importDir: 'C:\\d' }))
})

test('moveSkillToBackup 移入备份并写 manifest，restoreBackup 完整还原', async () => {
  const base = await tmp('sm-move-')
  const skillRoot = path.join(base, 'skills')
  const backupRoot = path.join(base, 'backup')
  await fs.mkdir(skillRoot)
  await makeSkill(skillRoot, 'demo', { name: 'demo', description: '演示技能', extraFile: 'scripts/run.txt' })
  const moved = await moveSkillToBackup({ skillRoot, backupRoot, dirName: 'demo', reason: 'manual' })
  assert.equal(moved.skillName, 'demo')
  await assert.rejects(fs.access(path.join(skillRoot, 'demo')))
  const backups = await listBackups(backupRoot)
  assert.equal(backups.length, 1)
  assert.equal(backups[0].ok, true)
  assert.equal(backups[0].reason, 'manual')
  const manifest = JSON.parse(await fs.readFile(path.join(backupRoot, moved.id, 'manifest.json'), 'utf8'))
  assert.equal(manifest.dirName, 'demo')
  const restored = await restoreBackup({ skillRoot, backupRoot, backupId: moved.id })
  assert.equal(restored.dirName, 'demo')
  assert.equal(await fs.readFile(path.join(skillRoot, 'demo', 'scripts', 'run.txt'), 'utf8'), 'hello')
  assert.equal((await listBackups(backupRoot)).length, 0)
})

test('恢复时同名技能已存在必须拒绝覆盖', async () => {
  const base = await tmp('sm-collision-')
  const skillRoot = path.join(base, 'skills')
  const backupRoot = path.join(base, 'backup')
  await fs.mkdir(skillRoot)
  await makeSkill(skillRoot, 'demo')
  const moved = await moveSkillToBackup({ skillRoot, backupRoot, dirName: 'demo' })
  await makeSkill(skillRoot, 'demo', { description: '新版本' })
  await assert.rejects(restoreBackup({ skillRoot, backupRoot, backupId: moved.id }), /已存在/)
  assert.equal((await listBackups(backupRoot)).filter((b) => b.ok).length, 1)
  assert.equal((await scanSkills(skillRoot))[0].description, '新版本')
})

test('移动不存在的、符号链接或缺少 SKILL.md 的目录会被拒绝', async () => {
  const base = await tmp('sm-reject-')
  const skillRoot = path.join(base, 'skills')
  const backupRoot = path.join(base, 'backup')
  await fs.mkdir(skillRoot)
  await assert.rejects(moveSkillToBackup({ skillRoot, backupRoot, dirName: 'missing' }), /不存在/)
  await fs.mkdir(path.join(skillRoot, 'noskill'))
  await assert.rejects(moveSkillToBackup({ skillRoot, backupRoot, dirName: 'noskill' }), /SKILL\.md/)
  await makeSkill(skillRoot, 'real')
  await fs.symlink(path.join(skillRoot, 'real'), path.join(skillRoot, 'link'), 'junction')
  await assert.rejects(moveSkillToBackup({ skillRoot, backupRoot, dirName: 'link' }), /符号链接/)
})

test('scanImports 与 importSkill：文件夹、嵌套技能、重复不覆盖、overwrite 前先备份', async () => {
  const base = await tmp('sm-import-')
  const skillRoot = path.join(base, 'skills')
  const backupRoot = path.join(base, 'backup')
  const imports = path.join(base, 'downloads')
  await fs.mkdir(skillRoot)
  await makeSkill(imports, 'single', { name: 'single-skill', description: '单独技能', extraFile: 'README.md' })
  const nested = await makeSkill(path.join(imports, 'repo', 'skills'), 'nested', { name: 'nested-skill', description: '嵌套技能' })
  assert.ok(nested)
  const scanned = await scanImports(imports)
  assert.equal(scanned.candidates.length, 2)
  const names = scanned.candidates.map((c) => c.skillName).sort()
  assert.deepEqual(names, ['nested-skill', 'single-skill'])
  const single = scanned.candidates.find((c) => c.skillName === 'single-skill')
  const result = await importSkill({ skillRoot, backupRoot, inputPath: imports, relPath: single.relPath })
  assert.equal(result.dirName, 'single-skill')
  assert.equal(await fs.readFile(path.join(skillRoot, 'single-skill', 'README.md'), 'utf8'), 'hello')
  await assert.rejects(importSkill({ skillRoot, backupRoot, inputPath: imports, relPath: single.relPath }), /已存在同名技能/)
  // overwrite：旧技能进备份，新技能落地
  await fs.writeFile(path.join(imports, 'single', 'SKILL.md'), '---\nname: single-skill\ndescription: 新版技能\n---\n', 'utf8')
  const replaced = await importSkill({ skillRoot, backupRoot, inputPath: imports, relPath: single.relPath, overwrite: true })
  assert.equal(replaced.dirName, 'single-skill')
  const current = (await scanSkills(skillRoot)).find((s) => s.dirName === 'single-skill')
  assert.equal(current.description, '新版技能')
  const backups = await listBackups(backupRoot)
  assert.equal(backups.length, 1)
  assert.equal(backups[0].reason, 'replace-before-import')
  assert.equal(backups[0].description, '单独技能')
})

test('scanImports / importSkill 拒绝越界 relPath 和非 zip 文件', async () => {
  const base = await tmp('sm-import-bad-')
  const skillRoot = path.join(base, 'skills')
  const backupRoot = path.join(base, 'backup')
  const imports = path.join(base, 'downloads')
  await fs.mkdir(skillRoot)
  await makeSkill(imports, 'ok')
  await assert.rejects(importSkill({ skillRoot, backupRoot, inputPath: imports, relPath: '../evil' }), /越界|绝对路径/)
  const txt = path.join(base, 'file.txt')
  await fs.writeFile(txt, 'x', 'utf8')
  await assert.rejects(scanImports(txt), /文件夹或 \.zip/)
})

test('来源列表：内置来源只读，自定义来源校验 http/https', () => {
  const builtins = listSources([])
  assert.ok(builtins.length >= 5)
  assert.ok(builtins.every((s) => s.builtin === true && s.url.startsWith('https://')))
  const custom = validateSource({ name: '示例', url: 'https://example.com/skills', description: '说明', tag: '测试' })
  assert.equal(custom.url, 'https://example.com/skills')
  assert.throws(() => validateSource({ name: '坏', url: 'javascript:alert(1)' }), /http\/https/)
  assert.throws(() => validateSource({ name: '', url: 'https://example.com' }), /名称/)
  const all = listSources([{ id: 'custom-1', ...custom }])
  assert.equal(all.length, builtins.length + 1)
  assert.equal(all[all.length - 1].builtin, false)
})

test('moveSkillsToBackup：批量移入备份，单个不存在不影响其余，重复目录名去重', async () => {
  const base = await tmp('sm-move-batch-')
  const skillRoot = path.join(base, 'skills')
  const backupRoot = path.join(base, 'backup')
  await fs.mkdir(skillRoot)
  await makeSkill(skillRoot, 'alpha', { name: 'Alpha', description: '第一个' })
  await makeSkill(skillRoot, 'beta', { name: 'Beta', description: '第二个' })
  await makeSkill(skillRoot, 'gamma', { name: 'Gamma', description: '第三个' })
  const result = await moveSkillsToBackup({ skillRoot, backupRoot, dirNames: ['alpha', 'missing', 'beta', 'alpha'] })
  assert.deepEqual(result.moved.map((x) => x.dirName).sort(), ['alpha', 'beta'])
  assert.equal(result.failed.length, 1)
  assert.equal(result.failed[0].dirName, 'missing')
  const left = await scanSkills(skillRoot)
  assert.deepEqual(left.map((s) => s.dirName), ['gamma'])
  const backups = await listBackups(backupRoot)
  assert.equal(backups.length, 2)
  assert.ok(backups.every((b) => b.reason === 'manual'))
  await assert.rejects(moveSkillsToBackup({ skillRoot, backupRoot, dirNames: [] }), /至少选择一个/)
})
