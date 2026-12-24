import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  buildFtsQuery,
  memoryIndexStatus,
  readMemoryIndexRevision,
  rebuildMemoryIndex,
  searchMemoryIndex,
  type MemoryIndexDocument,
} from '../../../server/brain/search-index.ts'

function tempDir() {
  const dir = mkdtempSync(join(tmpdir(), 'no996-memory-index-'))
  return { dir, clean: () => rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 50 }) }
}

const docs: MemoryIndexDocument[] = [
  { id: 'mem_rule', revision: 2, title: '朋友圈写作偏好', body: '以后用林姐人设写朋友圈不要用家人们开头，尽量生活化', tags: ['writing-preference', '朋友圈'], privacy: 'internal' },
  { id: 'mem_product', revision: 1, title: '产品规格', body: '规格 500ml，售价 99 元', tags: ['product'], privacy: 'public' },
  { id: 'mem_secret', revision: 1, title: '私人隐私', body: '私人日记不要被我外部搜索命中', tags: ['private'], privacy: 'private' },
]

test('FTS index rebuilds and searches Chinese substrings and English words, excluding private docs', () => {
  const { dir, clean } = tempDir()
  try {
    const indexPath = join(dir, 'cache', 'search.db')
    assert.equal(memoryIndexStatus(indexPath), 'not_built')
    const rebuilt = rebuildMemoryIndex(indexPath, docs)
    assert.equal(rebuilt.indexed, 2)
    assert.equal(rebuilt.excludedPrivate, 1)
    assert.equal(memoryIndexStatus(indexPath), 'ready')
    for (const query of ['林姐', '朋友圈', '家人们', '生活化', '500ml', '99']) {
      const result = searchMemoryIndex(indexPath, query)
      assert.equal(result.ok, true)
      if (result.ok) assert.ok(result.hits.some((h) => h.id === (query === '500ml' || query === '99' ? 'mem_product' : 'mem_rule')), query)
    }
    const english = searchMemoryIndex(indexPath, 'WRITING')
    assert.equal(english.ok, true)
    if (english.ok) assert.equal(english.hits[0]?.id, 'mem_rule')
    assert.equal(memoryIndexStatus(indexPath), 'ready')
  } finally {
    clean()
  }
})

test('private documents never enter the index or appear in raw database content', () => {
  const { dir, clean } = tempDir()
  try {
    const indexPath = join(dir, 'search.db')
    rebuildMemoryIndex(indexPath, docs)
    const result = searchMemoryIndex(indexPath, '私人日记')
    assert.equal(result.ok, true)
    if (result.ok) assert.equal(result.hits.length, 0)
    assert.equal(readFileSync(indexPath).includes(Buffer.from('私人日记')), false)
    assert.equal(readFileSync(indexPath).includes(Buffer.from('mem_secret')), false)
  } finally {
    clean()
  }
})

test('rebuild drops deleted documents and a corrupt/missing index reports explicit errors', () => {
  const { dir, clean } = tempDir()
  try {
    const indexPath = join(dir, 'search.db')
    rebuildMemoryIndex(indexPath, docs)
    rebuildMemoryIndex(indexPath, docs.filter((d) => d.id !== 'mem_rule'))
    const gone = searchMemoryIndex(indexPath, '林姐')
    assert.equal(gone.ok, true)
    if (gone.ok) assert.equal(gone.hits.length, 0)
    writeFileSync(indexPath, 'not a sqlite database')
    assert.equal(memoryIndexStatus(indexPath), 'dirty')
    assert.deepEqual(searchMemoryIndex(indexPath, '林姐'), { ok: false, error: 'INDEX_CORRUPT' })
    rmSync(indexPath)
    assert.deepEqual(searchMemoryIndex(indexPath, '林姐'), { ok: false, error: 'INDEX_MISSING' })
  } finally {
    clean()
  }
})

test('FTS query keeps each original whitespace term as a contiguous phrase and matches Latin substrings', () => {
  assert.equal(buildFtsQuery('林姐 朋友'), '"林 姐" AND "朋 友"')
  assert.equal(buildFtsQuery('HELLO'), '"h e l l o"')
  assert.equal(buildFtsQuery('hello -'), '')
  assert.equal(buildFtsQuery('   '), '')

  const { dir, clean } = tempDir()
  try {
    const indexPath = join(dir, 'search.db')
    rebuildMemoryIndex(
      indexPath,
      [
        { id: 'mem_both', revision: 1, title: '朋友圈规则', body: '林姐说 朋友一起写作 Hello-writing 2.0', tags: [], privacy: 'internal' },
        { id: 'mem_only_lin', revision: 1, title: '只含林姐', body: '林姐 单独出现', tags: [], privacy: 'internal' },
        { id: 'mem_split', revision: 1, title: '拆字', body: '林 的 姐 的 朋 的 友', tags: [], privacy: 'internal' },
      ],
      { snapshotRevision: 7 },
    )
    assert.equal(readMemoryIndexRevision(indexPath), 7)
    const phrase = searchMemoryIndex(indexPath, '林姐 朋友')
    assert.equal(phrase.ok, true)
    if (phrase.ok) assert.deepEqual(phrase.hits.map((h) => h.id), ['mem_both'])
    for (const query of ['ello', 'Hello-writ', '2.0']) {
      const result = searchMemoryIndex(indexPath, query)
      assert.equal(result.ok, true)
      if (result.ok) assert.ok(result.hits.some((h) => h.id === 'mem_both'), query)
    }
  } finally {
    clean()
  }
})
