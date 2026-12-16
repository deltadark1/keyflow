// Publish an isolated snapshot of dist without switching the working branch.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmdirSync, unlinkSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

function git(...args) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  }).trim()
}
if (git('branch', '--show-current') !== 'main' || git('status', '--porcelain'))
  throw Error('请先核对并提交 main 分支的改动')
const remote = git('remote', 'get-url', '--push', 'origin')
if (!/^https:\/\/(?:deltadark1@)?github\.com\/deltadark1\/keyflow(?:\.git)?$/i.test(remote))
  throw Error('请核对发布仓库地址')
const head = git('rev-parse', 'HEAD')
const dest = 'refs/heads/gh-pages'
const prev = git('ls-remote', 'origin', dest).split(/\s/)[0]
if (prev) git('fetch', '--no-tags', 'origin', dest)
const tmp = mkdtempSync(join(tmpdir(), 'keyflow-index-'))
const original = process.env.GIT_INDEX_FILE
let tree
try {
  process.env.GIT_INDEX_FILE = join(tmp, 'index')
  writeFileSync('dist/.nojekyll', '')
  const gitDir = git('rev-parse', '--absolute-git-dir')
  execFileSync(
    'git',
    [
      '--git-dir=' + gitDir,
      '--work-tree=' + resolve('dist'),
      '-c',
      'core.autocrlf=false',
      'add',
      '-f',
      '--',
      '.',
    ],
    { cwd: resolve('dist') },
  )
  const files = git('ls-files', '--cached').split('\n')
  if (
    !files.includes('index.html') ||
    files.some(
      (f) =>
        !/^([\w.-]+\.(html|webmanifest|txt|svg|png|js)|assets\/[\w.-]+\.(js|css)|\.nojekyll)$/.test(
          f,
        ),
    )
  )
    throw Error('请检查 dist 中的文件')
  tree = git('write-tree')
} finally {
  if (original) process.env.GIT_INDEX_FILE = original
  else delete process.env.GIT_INDEX_FILE
  if (existsSync(join(tmp, 'index'))) unlinkSync(join(tmp, 'index'))
  rmdirSync(tmp)
}
const sha =
  prev && git('rev-parse', prev + '^{tree}') === tree
    ? prev
    : git(
        '-c',
        'user.name=Keyflow',
        '-c',
        'user.email=keyflow@localhost',
        'commit-tree',
        tree,
        ...(prev ? ['-p', prev] : []),
        '-m',
        'Publish Keyflow ' + head.slice(0, 10),
      )
if (git('rev-parse', 'HEAD') !== head) throw Error('构建期间提交发生变化，请重新运行同步')
const tags = git('tag', '--merged', 'HEAD', '--list', 'v*')
  .split('\n')
  .filter((t) => /^v\d+\.\d+\.\d+$/.test(t))
  .map((t) => 'refs/tags/' + t)
git('push', '--atomic', 'origin', 'main', sha + ':' + dest, ...tags)
console.log('Published', head, sha)
