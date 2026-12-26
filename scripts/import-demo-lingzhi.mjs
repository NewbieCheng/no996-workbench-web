#!/usr/bin/env node
/**
 * Import the reviewed Lingzhi document demo into real Studio storage.
 *
 * This is an explicit, offline seed command, not a production deployment.
 * It writes through the same Studio service as the Host, requires a dedicated
 * data root, refuses to overwrite non-demo drafts/history, and never creates
 * official sessions, receipts, knowledge-base archives or MyBrain entries.
 */
import { createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DATASET_ID = 'lingzhi-peptide'
const VERSION = 1
const PROJECT_ID = null
const PRODUCT_OWNER = 'demo-lingzhi-peptide'
const SOURCE_LABEL = '用户提供的 Word 文档摘要 · 非真实 AI 生成'
const DEMO_LABEL = '示例 · 文档导入'

function usage() {
  return [
    '用法：node scripts/import-demo-lingzhi.mjs --home <工作台数据根> [--pack <演示包目录>] [--dry-run|--verify]',
    '或：  node scripts/import-demo-lingzhi.mjs --root <spaces/.../workbench 业务根> [...]',
    '',
    '先停止工作台 Host（离线写入 Studio state.json）。默认读取 demo-data/lingzhi-peptide/pack.json。',
    '--dry-run 只校验并显示计划；--verify 只读取并核对已导入内容。不会写入历史以外的知识库、MyBrain 或会话。',
  ].join('\n')
}

function parseArgs(argv) {
  const out = { home: '', root: '', pack: join(REPO, 'demo-data', 'lingzhi-peptide'), dryRun: false, verify: false, help: false }
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--help' || arg === '-h') out.help = true
    else if (arg === '--dry-run') out.dryRun = true
    else if (arg === '--verify') out.verify = true
    else if (['--home', '--root', '--pack'].includes(arg)) {
      const value = argv[++index]
      if (!value || value.startsWith('--')) throw new Error(`${arg} 需要一个目录参数`)
      out[arg.slice(2)] = resolve(value)
    } else throw new Error(`未知参数：${arg}`)
  }
  return out
}

async function businessRootOf(options) {
  if (options.root) return options.root
  const home = options.home || process.env.WORKBENCH_HOME || process.env.NO996_WORKBENCH_HOME
  if (!home) throw new Error('必须用 --home 或 --root 指定数据根，不会猜测个人默认目录')
  const candidates = ['space-main', 'lingzhi-demo']
  for (const id of candidates) {
    const root = join(resolve(home), 'spaces', id, 'workbench')
    try {
      if ((await stat(root)).isDirectory()) return root
    } catch {
      // Try the next explicit initialized space name.
    }
  }
  throw new Error(`在 ${home} 未找到已初始化的 space-main 或 lingzhi-demo 业务根；请先启动一次 Host 或显式传 --root`)
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

function assertSafeSeal(seal, label, max, pattern) {
  if (typeof seal !== 'string' || !seal.trim() || seal.length > max || (pattern && !pattern.test(seal))) {
    throw new Error(`${label} 不安全或过长`)
  }
  return seal
}

async function loadPack(packDir) {
  const raw = await readFile(join(packDir, 'pack.json'))
  const pack = JSON.parse(raw.toString('utf8'))
  if (pack?.schema !== 'no996.demo-pack.v1' || pack.datasetId !== DATASET_ID || !Number.isInteger(pack.version)) {
    throw new Error('演示包格式不受支持')
  }
  if (pack.version !== VERSION) throw new Error(`不支持的演示包版本 ${pack.version}`)
  if (!Array.isArray(pack.works) || pack.works.length !== 6 || !Array.isArray(pack.assets) || pack.assets.length !== 11) {
    throw new Error('演示包必须包含 6 条成果和 11 张海报图片')
  }
  for (const asset of pack.assets) {
    assertSafeSeal(asset.id, '资产编号', 40, /^img-\d{3}$/)
    if (asset.role !== 'output') continue
    const file = join(packDir, 'assets', `${asset.id}.jpg`)
    const bytes = await readFile(file)
    if (bytes.length !== asset.bytes || sha256(bytes) !== asset.sha256) throw new Error(`示例图片校验失败：${asset.id}`)
  }
  return pack
}

function markdownFor(work) {
  const limitations = (work.limitations ?? []).map((item) => `- ${item}`).join('\n')
  return [
    `> ${DEMO_LABEL}（${DATASET_ID} v${VERSION}）· ${SOURCE_LABEL}`,
    '> 以下是原 Word 文档中的 AI 完成说明摘要，不是完整生成卡/母文档全文，也不代表本系统执行过该任务。',
    '> 未提供原文 Markdown、原始会话或确认回执；所有确认状态保持待确认/待复核。',
    '',
    work.output.text.trim(),
    ...(limitations ? ['', '## 来源限制', '', limitations] : []),
  ].join('\n')
}

function productDoc(work, mode, now) {
  return {
    content: markdownFor(work).slice(0, 9000),
    origin: 'manual',
    meta: {
      generatedAt: now,
      mode,
      demo: { datasetId: DATASET_ID, datasetVersion: VERSION, sourceLabel: SOURCE_LABEL },
    },
    confirmed: false,
  }
}

function sellingPointForm(works, base, now) {
  const knowledge = works.find((work) => work.id === 'work-product-knowledge')
  const insights = works.find((work) => work.id === 'work-user-insight')
  const selling = works.find((work) => work.id === 'work-core-selling-points')
  if (!knowledge || !insights || !selling) throw new Error('产品成果不完整')
  const analysis = {
    knowledge: productDoc(knowledge, 'knowledge', now),
    insights: productDoc(insights, 'insights', now),
    position: null,
    positionConfirmed: false,
    sellingPointsConfirmed: false,
    activeStep: 0,
  }
  return {
    ...base,
    analysis,
    sellingPoints: [
      {
        id: 'demo-lingzhi-sp-core',
        text: '身体已经很累，让脑子也慢下来。一支睡前饮，把自己从白天的高唤醒状态，切换到真正的休息状态。',
        evidence: '文档中的 AI 完成说明原句；企业确认状态待复核，未提供 V1.0/V1.1 原件或确认回执。',
      },
      {
        id: 'demo-lingzhi-sp-1',
        text: '少一点躺着等睡着，更快进入休息',
        evidence: '文档说明中的一级卖点；待企业确认，原文未在本演示包中提供完整确认卡。',
      },
      {
        id: 'demo-lingzhi-sp-2',
        text: '不只睡着，还要睡得更久、更稳',
        evidence: '文档说明中的一级卖点；待企业确认，原文未在本演示包中提供完整确认卡。',
      },
      {
        id: 'demo-lingzhi-sp-3',
        text: '睡得好不好，第二天醒来才知道',
        evidence: '文档说明中的一级卖点；待企业确认，原文未在本演示包中提供完整确认卡。',
      },
    ],
  }
}

function makeProductBase(pack) {
  const product = pack.product
  if (!product?.name || !product?.displayName) throw new Error('演示包缺少产品名称')
  const productWorkIds = new Set(['work-product-knowledge', 'work-user-insight', 'work-core-selling-points'])
  return {
    name: product.displayName,
    sellingPoints: [],
    specs: product.specs ?? '',
    price: product.price ?? '',
    certificates: product.certificates ?? '',
    masterDocRef: '',
    materialRefIds: [],
    intro: '文档口径：25mL 小规格即饮型营养素饮料。示例仅展示已有说明，不补充价格、认证或未经核实的功效。',
    draftOwner: PRODUCT_OWNER,
    demoContexts: pack.conversations
      .filter((item) => productWorkIds.has(item.workId))
      .map((item) => ({
        conversationId: item.id,
        title: item.title,
        disclosure: item.disclosure,
        originalSessionProvided: false,
        messages: normalizeMessages(item.messages),
      })),
    seed: {
      seedId: PRODUCT_OWNER,
      subtitle: '文档摘要 · 示例 · 待确认',
      category: product.category ?? '',
      sourceLabel: SOURCE_LABEL,
      version: String(VERSION),
    },
  }
}

function normalizeMessages(messages) {
  return (messages ?? []).map((message) => ({
    role: message.role === 'assistant' ? 'assistant' : 'user',
    text: String(message.text ?? '').trim().slice(0, 1600),
    ...(Array.isArray(message.assetIds) && message.assetIds.length > 0 ? { assetIds: message.assetIds.slice(0, 8) } : {}),
  })).filter((message) => message.text)
}

function visualGallery(pack, selected) {
  const works = selected.map((work) => {
    const attempts = work.output.attempts ?? []
    const attemptById = new Map(attempts.map((attempt) => [attempt.id, attempt]))
    const assets = pack.assets.filter((asset) => asset.role === 'output' && asset.workId === work.id).map((asset) => ({
      assetId: asset.id,
      caption: asset.caption,
      attemptLabel: attemptById.get(asset.attemptId)?.label ?? '文档嵌入示例图',
      url: `/local/v1/demo-lingzhi/assets/${asset.id}.jpg`,
      width: asset.width,
      height: asset.height,
      bytes: asset.bytes,
      mediaType: 'image/jpeg',
    }))
    const conversation = pack.conversations.find((item) => item.workId === work.id)
    return {
      workId: work.id,
      title: work.title,
      summary: String(work.summary ?? '').slice(0, 500),
      completeness: String(work.completeness ?? ''),
      limitations: (work.limitations ?? []).slice(0, 8),
      assets,
      context: conversation ? {
        conversationId: conversation.id,
        title: conversation.title,
        disclosure: conversation.disclosure,
        originalSessionProvided: false,
        messages: normalizeMessages(conversation.messages),
      } : null,
    }
  })
  return {
    datasetId: DATASET_ID,
    datasetVersion: VERSION,
    sourceLabel: SOURCE_LABEL,
    notice: pack.notice,
    works,
  }
}

function visualDraft(pack, selected, now) {
  const plan = selected.map((work) => `${work.title}\n\n${work.output.text.trim()}`).join('\n\n---\n\n').slice(0, 4000)
  return {
    templateId: '',
    topic: selected[0]?.title ?? '',
    productRefId: '',
    productText: `灵芝酪蛋白肽（演示）· ${DEMO_LABEL} · ${SOURCE_LABEL}`.slice(0, 1000),
    brandRefId: '',
    params: { ratio: 'portrait', visual: 'product', hierarchy: 'title', subtitle: '', badge: '', extra: '' },
    aiPlan: plan,
    demo: visualGallery(pack, selected),
  }
}

function sourceOf(work) {
  return { demo: { datasetId: DATASET_ID, datasetVersion: VERSION, workId: work.id, label: DEMO_LABEL } }
}

function demoEntries(snapshot, workIds) {
  const entries = new Map()
  for (const entry of snapshot.history ?? []) {
    if (entry.source?.demo?.datasetId === DATASET_ID && entry.source.demo.datasetVersion === VERSION) {
      entries.set(entry.source.demo.workId, entry)
    }
  }
  return workIds.filter((workId) => entries.has(workId)).map((workId) => workId)
}

function assertNoFormalData(snapshot, label, allowedWorkIds) {
  if (snapshot.draft && !snapshot.draft.source?.demo) {
    throw new Error(`${label} 已有非示例草稿，为避免覆盖已停止导入`)
  }
  for (const entry of snapshot.history ?? []) {
    const demo = entry.source?.demo
    if (!demo || demo.datasetId !== DATASET_ID || demo.datasetVersion !== VERSION || !allowedWorkIds.includes(demo.workId)) {
      throw new Error(`${label} 已有非示例历史版本，为避免混入已停止导入`)
    }
  }
}

function titleOf(prefix, subject) {
  return `${prefix} · ${subject}`.slice(0, 200)
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  if (options.help) { console.log(usage()); return }
  const packDir = options.pack
  const pack = await loadPack(packDir)
  const root = await businessRootOf(options)
  const { createStudioService } = await import(pathToFileURL(join(REPO, 'server', 'panels', 'studio.ts')).href)
  const service = createStudioService({ rootDir: root, layout: 'v2' })
  const workById = new Map(pack.works.map((work) => [work.id, work]))
  const productWorks = ['work-product-knowledge', 'work-user-insight', 'work-core-selling-points'].map((id) => workById.get(id))
  const posterWorks = ['work-poster-selling-points', 'work-poster-usage-scene', 'work-poster-ingredients'].map((id) => workById.get(id))
  if (productWorks.some((work) => !work) || posterWorks.some((work) => !work)) throw new Error('演示包缺少必要成果')
  const productScope = { pageId: 'product-hub', projectId: PROJECT_ID }
  const posterScope = { pageId: 'posters', projectId: PROJECT_ID }
  const productSnap = await service.snapshot(productScope)
  const posterSnap = await service.snapshot(posterScope)
  const productIds = productWorks.map((work) => work.id)
  const posterIds = posterWorks.map((work) => work.id)
  const haveProduct = demoEntries(productSnap, productIds)
  const havePoster = demoEntries(posterSnap, posterIds)
  const missingProduct = productIds.filter((id) => !haveProduct.includes(id))
  const missingPoster = posterIds.filter((id) => !havePoster.includes(id))

  if (options.verify) {
    const productDraftOk = productSnap.draft?.source?.demo?.datasetId === DATASET_ID && productSnap.draft?.source?.demo?.datasetId
    const posterDraftOk = posterSnap.draft?.source?.demo?.datasetId === DATASET_ID
    console.log(JSON.stringify({
      datasetId: DATASET_ID,
      version: VERSION,
      root,
      productHistory: productSnap.history.length,
      productDemoWorks: haveProduct,
      productDraftDemo: Boolean(productDraftOk),
      posterHistory: posterSnap.history.length,
      posterDemoWorks: havePoster,
      posterDraftDemo: Boolean(posterDraftOk),
      productImages: (posterSnap.draft?.data?.demo?.works ?? []).flatMap((work) => work.assets ?? []).length,
      complete: missingProduct.length === 0 && missingPoster.length === 0,
    }, null, 2))
    if (missingProduct.length > 0 || missingPoster.length > 0) throw new Error('已导入内容不完整')
    return
  }

  if (missingProduct.length === 0 && missingPoster.length === 0) {
    console.log(`已导入 ${DATASET_ID} v${VERSION}（${haveProduct.length + havePoster.length} 条历史），未重复写入。`)
    return
  }
  if (missingProduct.length > 0) assertNoFormalData(productSnap, '产品中心', productIds)
  if (missingPoster.length > 0) assertNoFormalData(posterSnap, '海报页', posterIds)

  const now = Date.now()
  const productBase = makeProductBase(pack)
  const productForm = sellingPointForm(productWorks, productBase, now)
  const stages = [
    {
      work: productWorks[0],
      data: {
        ...productBase,
        analysis: {
          knowledge: productForm.analysis.knowledge,
          insights: null,
          position: null,
          positionConfirmed: false,
          sellingPointsConfirmed: false,
          activeStep: 0,
        },
      },
    },
    {
      work: productWorks[1],
      data: {
        ...productBase,
        analysis: {
          knowledge: productForm.analysis.knowledge,
          insights: productForm.analysis.insights,
          position: null,
          positionConfirmed: false,
          sellingPointsConfirmed: false,
          activeStep: 0,
        },
      },
    },
    { work: productWorks[2], data: productForm },
  ]
  const posterStages = posterWorks.map((work) => ({ work, data: visualDraft(pack, [work], now) }))
  if (options.dryRun) {
    console.log(JSON.stringify({
      root,
      willAddProduct: missingProduct,
      willAddPoster: missingPoster,
      assets: pack.assets.length,
      productDraftBytes: Buffer.byteLength(JSON.stringify(productForm), 'utf8'),
      posterDraftBytes: Buffer.byteLength(JSON.stringify(visualDraft(pack, posterWorks, now)), 'utf8'),
      productHistoryPlans: stages.map((stage) => [stage.work.id, Buffer.byteLength(JSON.stringify(stage.data), 'utf8')]),
      posterHistoryPlans: posterStages.map((stage) => [stage.work.id, Buffer.byteLength(JSON.stringify(stage.data), 'utf8')]),
    }, null, 2))
    return
  }

  const added = []
  for (const stage of stages) {
    if (haveProduct.includes(stage.work.id)) continue
    const prefix = '灵芝酪蛋白肽（演示）'
    const title = titleOf(prefix, stage.work.title)
    await service.saveVersion({
      ...productScope,
      mutationId: `demo-${DATASET_ID}-v${VERSION}-${stage.work.id}`,
      title,
      summary: `${stage.work.summary ?? ''} · ${DEMO_LABEL}`.slice(0, 500),
      data: stage.data,
      source: sourceOf(stage.work),
    })
    added.push(stage.work.id)
  }
  for (const stage of posterStages) {
    if (havePoster.includes(stage.work.id)) continue
    await service.saveVersion({
      ...posterScope,
      mutationId: `demo-${DATASET_ID}-v${VERSION}-${stage.work.id}`,
      title: titleOf('灵芝酪蛋白肽（演示）', stage.work.title),
      summary: `${stage.work.summary ?? ''} · ${DEMO_LABEL} · 图片无生成回执`.slice(0, 500),
      data: stage.data,
      source: sourceOf(stage.work),
    })
    added.push(stage.work.id)
  }

  if (productSnap.draft?.source?.demo?.datasetId !== DATASET_ID) {
    await service.saveDraft({
      ...productScope,
      draftId: 'product-hub:current',
      expectedRevision: productSnap.draft ? undefined : 0,
      mutationId: `demo-${DATASET_ID}-v${VERSION}-product-draft`,
      title: '灵芝酪蛋白肽（演示）· 三份文档摘要',
      summary: `知识母文档、用户洞察、核心卖点摘要 · 待确认 · ${DEMO_LABEL}`,
      data: productForm,
      source: { demo: { datasetId: DATASET_ID, datasetVersion: VERSION, workId: 'work-product-demo-draft', label: DEMO_LABEL } },
    })
  }
  if (posterSnap.draft?.source?.demo?.datasetId !== DATASET_ID) {
    await service.saveDraft({
      ...posterScope,
      draftId: 'posters:current',
      expectedRevision: posterSnap.draft ? undefined : 0,
      mutationId: `demo-${DATASET_ID}-v${VERSION}-poster-draft`,
      title: '灵芝酪蛋白肽（演示）· 三组成果与 11 张示例海报',
      summary: `用户提供 Word 文档 · 图片无生成回执 · ${DEMO_LABEL}`,
      data: visualDraft(pack, posterWorks, now),
      source: { demo: { datasetId: DATASET_ID, datasetVersion: VERSION, workId: 'work-poster-demo-draft', label: DEMO_LABEL } },
    })
  }
  console.log(JSON.stringify({ imported: DATASET_ID, version: VERSION, root, added, productDraftBytes: Buffer.byteLength(JSON.stringify(productForm), 'utf8'), posterDraftBytes: Buffer.byteLength(JSON.stringify(visualDraft(pack, posterWorks, now)), 'utf8') }, null, 2))
}

main().catch((error) => {
  console.error(`导入失败：${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
})
