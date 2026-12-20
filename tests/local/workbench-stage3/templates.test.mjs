import test from 'node:test'
import assert from 'node:assert/strict'
import {
  STAGE3_PRESET_ENTRIES,
  STAGE3_PRESET_ID_PATTERN,
  STAGE3_PRESET_ORDER_BASE,
  STAGE3_ROLE_ID_PATTERN,
  STAGE3_TEAM_TEMPLATES,
  STAGE3_TEMPLATE_IDS,
  STAGE3_TEMPLATE_VERSION,
  STAGE3_WORKSTATION_COUNT,
  defaultTemplateId,
  getStage3Template,
  stage3PresetOrder,
  validateStage3Template,
} from '../../../shared/stage3-contract.ts'

// Locked published mapping: 5 templates, 7/4/5/7/6 = 29 roles.
// [roleId, roleName, presetId, workstation, lead, reviewer]
const EXPECTED_TEMPLATES = [
  {
    id: 'ecommerce-launch',
    shortId: 'ecommerce',
    name: '电商上新公司',
    aiCount: 7,
    roles: [
      ['commander', '总指挥', 'no996-ecommerce-commander', 0, true, false],
      ['product-planning', '产品策划', 'no996-ecommerce-product-planning', 1, false, false],
      ['visual-direction', '视觉统筹', 'no996-ecommerce-visual-direction', 2, false, false],
      ['copywriting', '卖点文案', 'no996-ecommerce-copywriting', 3, false, false],
      ['detail-layout', '详情编排', 'no996-ecommerce-detail-layout', 4, false, false],
      ['product-photography', '产品摄影', 'no996-ecommerce-product-photography', 5, false, false],
      ['poster-design', '海报设计', 'no996-ecommerce-poster-design', 6, false, false],
    ],
  },
  {
    id: 'selfmedia-ops',
    shortId: 'selfmedia',
    name: '自媒体运营组',
    aiCount: 4,
    roles: [
      ['chief-editor', '内容主编', 'no996-selfmedia-chief-editor', 0, true, false],
      ['topic-title', '选题与标题', 'no996-selfmedia-topic-title', 1, false, false],
      ['article-editor', '图文编辑', 'no996-selfmedia-article-editor', 2, false, false],
      ['shortvideo-script', '短视频脚本', 'no996-selfmedia-shortvideo-script', 3, false, false],
    ],
  },
  {
    id: 'audience-insight',
    shortId: 'audience',
    name: '人群洞察与投放策划组',
    aiCount: 5,
    roles: [
      ['strategy-lead', '策略负责人', 'no996-audience-strategy-lead', 0, true, false],
      ['audience-research', '人群研究', 'no996-audience-audience-research', 1, false, false],
      ['product-research', '产品研究', 'no996-audience-product-research', 2, false, false],
      ['channel-planning', '渠道策划', 'no996-audience-channel-planning', 3, false, false],
      ['creative-validation', '创意验证', 'no996-audience-creative-validation', 4, false, false],
    ],
  },
  {
    id: 'brand-delivery',
    shortId: 'brand',
    name: '品牌整案交付组',
    aiCount: 7,
    roles: [
      ['commander', '总指挥', 'no996-brand-commander', 0, true, false],
      ['content-supervisor', '内容主管', 'no996-brand-content-supervisor', 1, false, false],
      ['design-supervisor', '设计主管', 'no996-brand-design-supervisor', 2, false, false],
      ['copywriter', '文案岗', 'no996-brand-copywriter', 3, false, false],
      ['detail-page', '详情页岗', 'no996-brand-detail-page', 4, false, false],
      ['key-visual', '主视觉岗', 'no996-brand-key-visual', 5, false, false],
      ['independent-reviewer', '独立审核岗', 'no996-brand-independent-reviewer', 6, false, true],
    ],
  },
  {
    id: 'content-review',
    shortId: 'review',
    name: '社媒内容复盘组',
    aiCount: 6,
    roles: [
      ['ops-lead', '运营负责人', 'no996-review-ops-lead', 0, true, false],
      ['data-analyst', '数据分析岗', 'no996-review-data-analyst', 1, false, false],
      ['user-feedback', '用户反馈岗', 'no996-review-user-feedback', 2, false, false],
      ['topic-editor', '选题编辑', 'no996-review-topic-editor', 3, false, false],
      ['wechat-editor', '公众号编辑', 'no996-review-wechat-editor', 4, false, false],
      ['moments-editor', '朋友圈编辑', 'no996-review-moments-editor', 5, false, false],
    ],
  },
]

const EXPECTED_ROLE_COUNTS = [7, 4, 5, 7, 6]

function roleNames(template) {
  return template.roles.map((role) => role.name)
}

function derivedHandoff(template) {
  const map = new Map(template.roles.map((role) => [role.id, []]))
  for (const consumer of template.roles) {
    for (const upstream of template.layout.dependsOn[consumer.id]) {
      map.get(upstream).push(consumer.id)
    }
  }
  return map
}

function canReach(start, target, handoff) {
  const seen = new Set()
  const stack = [...(handoff.get(start) ?? [])]
  while (stack.length > 0) {
    const current = stack.pop()
    if (current === target) return true
    if (seen.has(current)) continue
    seen.add(current)
    for (const next of handoff.get(current) ?? []) stack.push(next)
  }
  return false
}

function hasCycle(dependsOn, roleIds) {
  const color = new Map(roleIds.map((id) => [id, 0]))
  const visit = (id) => {
    color.set(id, 1)
    for (const upstream of dependsOn[id] ?? []) {
      if (color.get(upstream) === 1) return true
      if (color.get(upstream) === 0 && visit(upstream)) return true
    }
    color.set(id, 2)
    return false
  }
  return roleIds.some((id) => color.get(id) === 0 && visit(id))
}

function cloneTemplate(id) {
  return structuredClone(getStage3Template(id))
}

test('exports five stable template ids in order with ecommerce-launch as default', () => {
  assert.deepEqual(STAGE3_TEMPLATE_IDS, EXPECTED_TEMPLATES.map((item) => item.id))
  assert.equal(defaultTemplateId, 'ecommerce-launch')
  assert.equal(STAGE3_TEMPLATE_VERSION, '1.0.0')
  assert.equal(STAGE3_WORKSTATION_COUNT, 7)
  assert.equal(STAGE3_PRESET_ORDER_BASE, 900)
  assert.equal(STAGE3_TEAM_TEMPLATES.length, 5)
  assert.deepEqual(STAGE3_TEAM_TEMPLATES.map((template) => template.id), [...STAGE3_TEMPLATE_IDS])

  for (const expected of EXPECTED_TEMPLATES) {
    const found = getStage3Template(expected.id)
    assert.ok(found, `template ${expected.id} must resolve`)
    assert.equal(found, STAGE3_TEAM_TEMPLATES.find((template) => template.id === expected.id))
  }
  for (const unknown of ['', 'not-a-template', 'ECOMMERCE-LAUNCH', '__proto__', 'constructor', 'toString']) {
    assert.equal(getStage3Template(unknown), undefined, `unknown template id ${unknown}`)
  }
  assert.equal(getStage3Template(null), undefined)
  assert.equal(getStage3Template(42), undefined)
})

test('locks 29 roles with exact names, counts 7/4/5/7/6, preset ids and workstations', () => {
  let roleTotal = 0
  const allPresetIds = []
  for (const [index, expected] of EXPECTED_TEMPLATES.entries()) {
    const template = getStage3Template(expected.id)
    assert.ok(template)
    assert.equal(template.id, expected.id)
    assert.equal(template.shortId, expected.shortId)
    assert.equal(template.name, expected.name)
    assert.equal(template.version, '1.0.0')
    assert.equal(template.aiCount, expected.aiCount)
    assert.equal(template.aiCount, EXPECTED_ROLE_COUNTS[index])
    assert.equal(template.roles.length, template.aiCount)
    assert.equal(template.aiCount, expected.roles.length)
    assert.ok(template.tagline.trim().length > 0)
    assert.ok(template.description.trim().length > 0)
    assert.ok(template.tagline.length <= 80, 'tagline stays short for template cards')

    assert.deepEqual(
      template.roles.map((role) => [role.id, role.name, role.presetId, role.workstation, role.lead, role.reviewer]),
      expected.roles,
      `mapping for ${expected.id}`,
    )

    const roleIds = new Set()
    for (const role of template.roles) {
      roleTotal += 1
      allPresetIds.push(role.presetId)
      assert.match(role.id, STAGE3_ROLE_ID_PATTERN)
      assert.equal(roleIds.has(role.id), false, `duplicate role id ${role.id}`)
      roleIds.add(role.id)
      assert.equal(role.presetId, `no996-${expected.shortId}-${role.id}`)
      assert.match(role.presetId, STAGE3_PRESET_ID_PATTERN)
      assert.ok(role.presetId.startsWith(`no996-${expected.shortId}-`))
      assert.ok(role.name.trim().length > 0)
      assert.ok(role.duty.trim().length > 0)
      assert.ok(role.brief.trim().length > 0)
      assert.ok(role.brief.length >= role.duty.length, 'brief expands the duty')
      for (const field of ['inputs', 'outputs', 'tools', 'acceptance']) {
        assert.ok(Array.isArray(role[field]), `${template.id}/${role.id}.${field} is an array`)
        assert.ok(role[field].length > 0, `${template.id}/${role.id}.${field} is non-empty`)
        for (const item of role[field]) {
          assert.equal(typeof item, 'string')
          assert.ok(item.trim().length > 0)
        }
      }
      assert.ok(Number.isInteger(role.workstation))
      assert.ok(role.workstation >= 0 && role.workstation < STAGE3_WORKSTATION_COUNT)
      assert.equal(typeof role.lead, 'boolean')
      assert.equal(typeof role.reviewer, 'boolean')
      if (role.lead) {
        assert.equal(role.managerId, undefined)
      } else {
        assert.equal(typeof role.managerId, 'string')
        assert.ok(role.managerId.length > 0)
      }
    }
    assert.equal(roleIds.size, expected.aiCount)
  }
  assert.equal(roleTotal, 29)
  assert.equal(allPresetIds.length, 29)
  assert.equal(new Set(allPresetIds).size, 29, 'preset ids are globally unique')
  for (const presetId of allPresetIds) assert.match(presetId, /^no996-[a-z0-9]+(?:-[a-z0-9]+)*$/)
  assert.equal(new Set(allPresetIds).size, new Set(STAGE3_PRESET_ENTRIES.map((entry) => entry.presetId)).size)
})

test('all five templates pass validateStage3Template and JSON round-trip', () => {
  for (const template of STAGE3_TEAM_TEMPLATES) {
    const result = validateStage3Template(template)
    assert.equal(result.ok, true, `${template.id} should validate: ${JSON.stringify(result.errors)}`)
    assert.equal(result.valid, true)
    assert.deepEqual(result.errors, [])
    // Frozen constants are not mutated by validation.
    assert.equal(validateStage3Template(template).ok, true)
    const roundTripped = JSON.parse(JSON.stringify(template))
    assert.deepEqual(roundTripped, template)
    const roundResult = validateStage3Template(roundTripped)
    assert.equal(roundResult.ok, true, `${template.id} JSON round-trip should validate: ${JSON.stringify(roundResult.errors)}`)
  }
})

test('workstations are unique stable 0..6 seats; lead sits at 0, reviewer at 6', () => {
  for (const template of STAGE3_TEAM_TEMPLATES) {
    const seats = template.roles.map((role) => role.workstation)
    assert.deepEqual(seats, Array.from({ length: template.aiCount }, (_, index) => index), `${template.id} seats`)
    assert.equal(new Set(seats).size, seats.length)
    const leadRoles = template.roles.filter((role) => role.lead)
    assert.equal(leadRoles.length, 1, `${template.id} has exactly one lead`)
    assert.equal(template.layout.leadId, leadRoles[0].id)
    assert.equal(leadRoles[0].workstation, 0)
    assert.equal(leadRoles[0].managerId, undefined)
    assert.deepEqual(leadRoles[0].handoffTo, [])
    const reviewerRoles = template.roles.filter((role) => role.reviewer)
    assert.ok(reviewerRoles.length <= 1)
    if (reviewerRoles.length === 1) {
      const reviewer = reviewerRoles[0]
      assert.equal(reviewer.workstation, 6)
      assert.notEqual(reviewer.id, leadRoles[0].id)
      assert.equal(reviewer.lead, false)
      assert.equal(reviewer.managerId, leadRoles[0].id)
      assert.deepEqual(reviewer.handoffTo, [leadRoles[0].id])
    }
    assert.equal(template.roles.filter((role) => !role.lead && !role.reviewer).length, template.aiCount - leadRoles.length - reviewerRoles.length)
  }
  const reviewerTemplates = STAGE3_TEAM_TEMPLATES.filter((template) => template.roles.some((role) => role.reviewer))
  assert.deepEqual(reviewerTemplates.map((template) => template.id), ['brand-delivery'])
})

test('manager chains, dependsOn DAG, handoffTo and handoffEdges are closed and consistent', () => {
  for (const template of STAGE3_TEAM_TEMPLATES) {
    const roleById = new Map(template.roles.map((role) => [role.id, role]))
    const roleIds = template.roles.map((role) => role.id)
    assert.deepEqual(Object.keys(template.layout.dependsOn), roleIds)
    assert.equal(hasCycle(template.layout.dependsOn, roleIds), false, `${template.id} dependsOn must be acyclic`)

    for (const role of template.roles) {
      for (const upstream of template.layout.dependsOn[role.id]) {
        assert.ok(roleById.has(upstream), `${template.id}: dangling upstream ${upstream}`)
        assert.notEqual(upstream, role.id)
        if (!role.lead) assert.notEqual(upstream, template.layout.leadId)
      }
      // manager chain reaches the lead without a cycle
      if (!role.lead) {
        const seen = new Set([role.id])
        let cursor = role.managerId
        while (cursor !== template.layout.leadId) {
          assert.ok(roleById.has(cursor), `${template.id}: unknown manager ${cursor}`)
          assert.equal(seen.has(cursor), false, `${template.id}: manager cycle`)
          seen.add(cursor)
          cursor = roleById.get(cursor).managerId
        }
      }
    }

    const derived = derivedHandoff(template)
    for (const role of template.roles) {
      assert.deepEqual(role.handoffTo, derived.get(role.id), `${template.id}/${role.id}.handoffTo mirrors dependsOn`)
      if (!role.lead) {
        assert.ok(role.handoffTo.length > 0, `${template.id}/${role.id} has a consumer`)
        assert.equal(canReach(role.id, template.layout.leadId, derived), true, `${template.id}/${role.id} reaches the lead`)
      } else {
        assert.deepEqual(role.handoffTo, [])
      }
    }

    const expectedForward = []
    for (const provider of template.roles) {
      for (const consumerId of derived.get(provider.id)) {
        const expectedKind = roleById.get(consumerId).reviewer ? 'review' : consumerId === template.layout.leadId ? 'report' : 'deliver'
        expectedForward.push(`${provider.id}->${consumerId}:${expectedKind}`)
      }
    }
    const forward = template.layout.handoffEdges.filter((edge) => edge.kind !== 'return')
    assert.deepEqual(
      forward.map((edge) => `${edge.from}->${edge.to}:${edge.kind}`).sort(),
      [...expectedForward].sort(),
      `${template.id} forward handoffEdges`,
    )
    for (const edge of template.layout.handoffEdges) {
      assert.ok(roleById.has(edge.from))
      assert.ok(roleById.has(edge.to))
      assert.notEqual(edge.from, edge.to)
      assert.ok(edge.label.trim().length > 0)
      assert.ok(['deliver', 'review', 'report', 'return'].includes(edge.kind))
      if (edge.kind === 'return') {
        assert.equal(expectedForward.some((item) => item.startsWith(`${edge.from}->${edge.to}:`)), false)
      }
    }
  }
})

test('five templates encode their documented flows: ecommerce, lightweight selfmedia, audience matrix, brand review, content review', () => {
  const byId = new Map(STAGE3_TEAM_TEMPLATES.map((template) => [template.id, template]))
  const ecommerce = byId.get('ecommerce-launch')
  assert.deepEqual(roleNames(ecommerce), ['总指挥', '产品策划', '视觉统筹', '卖点文案', '详情编排', '产品摄影', '海报设计'])
  assert.deepEqual(ecommerce.layout.dependsOn['product-planning'], [])
  assert.deepEqual(ecommerce.layout.dependsOn['visual-direction'], [])
  assert.deepEqual(ecommerce.layout.dependsOn.copywriting, ['product-planning'])
  assert.deepEqual([...ecommerce.layout.dependsOn['detail-layout']].sort(), ['copywriting', 'product-photography', 'product-planning', 'visual-direction'])
  assert.deepEqual(ecommerce.layout.dependsOn['product-photography'], ['visual-direction'])
  assert.deepEqual(ecommerce.layout.dependsOn['poster-design'], ['visual-direction'])
  assert.deepEqual([...ecommerce.layout.dependsOn.commander].sort(), ['copywriting', 'detail-layout', 'poster-design', 'product-photography', 'product-planning', 'visual-direction'])
  assert.equal(ecommerce.layout.handoffEdges.some((edge) => edge.kind === 'return'), false)
  assert.equal(ecommerce.roles.some((role) => role.reviewer), false)
  assert.ok(ecommerce.roles.find((role) => role.id === 'detail-layout').acceptance.some((item) => item.includes('待配图')))
  assert.ok(ecommerce.roles.find((role) => role.id === 'product-photography').acceptance.some((item) => item.includes('真实工具回执')))

  const selfmedia = byId.get('selfmedia-ops')
  assert.deepEqual(roleNames(selfmedia), ['内容主编', '选题与标题', '图文编辑', '短视频脚本'])
  assert.deepEqual([...selfmedia.layout.dependsOn['chief-editor']].sort(), ['article-editor', 'shortvideo-script', 'topic-title'])
  for (const specialist of ['topic-title', 'article-editor', 'shortvideo-script']) {
    assert.deepEqual(selfmedia.layout.dependsOn[specialist], [])
    assert.deepEqual(selfmedia.roles.find((role) => role.id === specialist).handoffTo, ['chief-editor'])
  }
  assert.equal(selfmedia.roles.some((role) => role.reviewer), false, 'lightweight team adds no review AI')
  assert.ok(selfmedia.roles.find((role) => role.id === 'chief-editor').brief.includes('只启动完成当前目标所需的岗位'))
  assert.ok(selfmedia.roles.find((role) => role.id === 'chief-editor').acceptance.some((item) => item.includes('不自动发布')))

  const audience = byId.get('audience-insight')
  assert.deepEqual(roleNames(audience), ['策略负责人', '人群研究', '产品研究', '渠道策划', '创意验证'])
  for (const application of ['channel-planning', 'creative-validation']) {
    assert.deepEqual([...audience.layout.dependsOn[application]].sort(), ['audience-research', 'product-research'])
    assert.deepEqual(audience.roles.find((role) => role.id === application).handoffTo, ['strategy-lead'])
  }
  for (const research of ['audience-research', 'product-research']) {
    assert.deepEqual(audience.layout.dependsOn[research], [])
    for (const application of ['channel-planning', 'creative-validation']) {
      const returnEdge = audience.layout.handoffEdges.find((edge) => edge.kind === 'return' && edge.from === application && edge.to === research)
      assert.ok(returnEdge, `explicit return ${application} -> ${research}`)
      assert.ok(returnEdge.label.length > 0)
    }
  }
  assert.deepEqual([...audience.layout.dependsOn['strategy-lead']].sort(), ['audience-research', 'channel-planning', 'creative-validation', 'product-research'])
  assert.equal(audience.roles.some((role) => role.reviewer), false)
  assert.ok(audience.roles.find((role) => role.id === 'audience-research').brief.includes('不虚构样本'))

  const brand = byId.get('brand-delivery')
  assert.deepEqual(roleNames(brand), ['总指挥', '内容主管', '设计主管', '文案岗', '详情页岗', '主视觉岗', '独立审核岗'])
  const reviewer = brand.roles.find((role) => role.id === 'independent-reviewer')
  assert.equal(reviewer.lead, false)
  assert.equal(reviewer.reviewer, true)
  assert.equal(reviewer.managerId, 'commander')
  assert.deepEqual(reviewer.handoffTo, ['commander'])
  const authors = ['copywriter', 'detail-page', 'key-visual']
  const supervisors = ['content-supervisor', 'design-supervisor']
  for (const author of authors) {
    assert.notEqual(reviewer.id, author)
    assert.equal(brand.layout.dependsOn[author].includes(reviewer.id), false)
  }
  assert.equal('dependsOn' in reviewer, false, 'dependencies live on layout, not on the role')
  assert.deepEqual([...brand.layout.dependsOn['independent-reviewer']].sort(), [...authors, ...supervisors].sort())
  for (const role of brand.roles) {
    if (role.id === 'commander' || role.id === 'independent-reviewer') continue
    assert.equal(brand.layout.dependsOn[role.id].includes(reviewer.id), false, `${role.id} cannot depend on the independent reviewer`)
  }
  assert.deepEqual([...brand.layout.dependsOn['detail-page']].sort(), ['content-supervisor', 'copywriter', 'design-supervisor', 'key-visual'])
  assert.deepEqual([...brand.layout.dependsOn['key-visual']].sort(), ['content-supervisor', 'design-supervisor'])
  assert.deepEqual(brand.layout.dependsOn.commander, ['independent-reviewer'])
  const returns = brand.layout.handoffEdges.filter((edge) => edge.kind === 'return')
  assert.deepEqual(returns.map((edge) => edge.from), Array(5).fill('independent-reviewer'))
  assert.deepEqual(returns.map((edge) => edge.to).sort(), [...authors, ...supervisors].sort())
  assert.ok(reviewer.brief.includes('不自行修改任何原稿'))
  assert.ok(reviewer.acceptance.some((item) => item.includes('缺任一必需产物')))
  assert.ok(brand.roles.find((role) => role.id === 'detail-page').brief.includes('只创建并维护一份详情页任务'))
  assert.ok(brand.layout.handoffEdges.some((edge) => edge.kind === 'review' && edge.from === 'copywriter' && edge.to === 'independent-reviewer'))

  const review = byId.get('content-review')
  assert.deepEqual(roleNames(review), ['运营负责人', '数据分析岗', '用户反馈岗', '选题编辑', '公众号编辑', '朋友圈编辑'])
  assert.deepEqual(review.layout.dependsOn['data-analyst'], [])
  assert.deepEqual(review.layout.dependsOn['user-feedback'], [])
  assert.deepEqual([...review.layout.dependsOn['topic-editor']].sort(), ['data-analyst', 'user-feedback'])
  assert.deepEqual(review.layout.dependsOn['wechat-editor'], ['topic-editor'])
  assert.deepEqual(review.layout.dependsOn['moments-editor'], ['topic-editor'])
  assert.deepEqual([...review.layout.dependsOn['ops-lead']].sort(), ['data-analyst', 'moments-editor', 'topic-editor', 'user-feedback', 'wechat-editor'])
  assert.equal(review.roles.some((role) => role.reviewer), false)
  assert.ok(review.roles.find((role) => role.id === 'topic-editor').brief.includes('必须同时收到数据分析岗与用户反馈岗两份交付后再工作'))
})

test('preset entries flatten to 29 stable orders and only leads have same-template allowedAgentPresets', () => {
  assert.equal(STAGE3_PRESET_ENTRIES.length, 29)
  const flatRoles = STAGE3_TEAM_TEMPLATES.flatMap((template) => template.roles.map((role) => ({ template, role })))
  assert.equal(flatRoles.length, 29)
  STAGE3_PRESET_ENTRIES.forEach((entry, index) => {
    const { template, role } = flatRoles[index]
    assert.equal(entry.templateId, template.id)
    assert.equal(entry.templateName, template.name)
    assert.equal(entry.templateShort, template.shortId)
    assert.equal(entry.roleId, role.id)
    assert.equal(entry.roleName, role.name)
    assert.equal(entry.presetId, role.presetId)
    assert.equal(entry.workstation, role.workstation)
    assert.equal(entry.lead, role.lead)
    assert.equal(entry.reviewer, role.reviewer)
    assert.equal(entry.order, STAGE3_PRESET_ORDER_BASE + index)
    assert.equal(entry.order, stage3PresetOrder(index))
    if (role.lead) {
      assert.deepEqual(
        entry.allowedAgentPresets,
        template.roles.filter((candidate) => !candidate.lead).map((candidate) => candidate.presetId),
      )
      assert.equal(entry.allowedAgentPresets.includes(role.presetId), false)
      for (const presetId of entry.allowedAgentPresets) {
        assert.ok(presetId.startsWith(`no996-${template.shortId}-`), 'lead only dispatches its own template presets')
        assert.equal(template.roles.some((candidate) => candidate.presetId === presetId), true)
      }
    } else {
      assert.deepEqual(entry.allowedAgentPresets, [])
    }
  })
  assert.deepEqual([...new Set(STAGE3_PRESET_ENTRIES.map((entry) => entry.order))], Array.from({ length: 29 }, (_, index) => 900 + index))
  const leadEntries = STAGE3_PRESET_ENTRIES.filter((entry) => entry.lead)
  assert.deepEqual(leadEntries.map((entry) => entry.presetId), [
    'no996-ecommerce-commander',
    'no996-selfmedia-chief-editor',
    'no996-audience-strategy-lead',
    'no996-brand-commander',
    'no996-review-ops-lead',
  ])
  assert.deepEqual(leadEntries.map((entry) => entry.allowedAgentPresets.length), [6, 3, 4, 6, 5])
  const allowedUnion = leadEntries.flatMap((entry) => entry.allowedAgentPresets)
  assert.equal(allowedUnion.length, 24)
  assert.equal(new Set(allowedUnion).size, 24)
  const nonLeadPresetIds = STAGE3_PRESET_ENTRIES.filter((entry) => !entry.lead).map((entry) => entry.presetId)
  assert.deepEqual([...allowedUnion].sort(), [...nonLeadPresetIds].sort())
})

test('validateStage3Template rejects malformed shape and field errors with paths', () => {
  for (const bad of [null, undefined, 'template', 42, [], {}]) {
    const result = validateStage3Template(bad)
    assert.equal(result.ok, false)
    assert.equal(result.valid, false)
    assert.ok(result.errors.length > 0)
    for (const error of result.errors) {
      assert.equal(typeof error.path, 'string')
      assert.equal(typeof error.message, 'string')
      assert.ok(error.message.length > 0)
    }
  }
  const result = validateStage3Template({ id: 'Bad ID' })
  assert.equal(result.ok, false)
  const paths = result.errors.map((error) => error.path)
  for (const field of ['id', 'shortId', 'name', 'tagline', 'description', 'version', 'aiCount', 'roles']) {
    assert.ok(paths.includes(field), `missing-field error path ${field}`)
  }
})

test('validateStage3Template rejects duplicate ids, broken presets, seat errors and counts', () => {
  const expectPath = (mutate, pathFragment, messageFragment) => {
    const template = cloneTemplate('ecommerce-launch')
    mutate(template)
    const result = validateStage3Template(template)
    assert.equal(result.ok, false, `expected invalid after mutating ${pathFragment}`)
    assert.equal(result.valid, false)
    assert.ok(result.errors.length > 0)
    assert.ok(
      result.errors.some((error) => error.path.includes(pathFragment) && (messageFragment === undefined || error.message.includes(messageFragment))),
      `expected error path ~ ${pathFragment} / ${messageFragment ?? '*'}, got ${JSON.stringify(result.errors)}`,
    )
    for (const error of result.errors) {
      assert.equal(typeof error.path, 'string')
      assert.ok(error.message.length > 0)
    }
  }

  expectPath((template) => { template.id = 'Bad_ID' }, 'id')
  expectPath((template) => { template.shortId = 'Eco' }, 'shortId')
  expectPath((template) => { template.name = '' }, 'name')
  expectPath((template) => { template.tagline = '   ' }, 'tagline')
  expectPath((template) => { delete template.description }, 'description')
  expectPath((template) => { template.version = '2.0.0' }, 'version')
  expectPath((template) => { template.aiCount = 6 }, 'aiCount')
  expectPath((template) => { template.aiCount = 8; template.roles = Array.from({ length: 8 }, (_, i) => ({ ...template.roles[i % 7], id: `r${i}` })) }, 'aiCount')
  expectPath((template) => { template.roles[1] = null }, 'roles[1]')
  expectPath((template) => { template.roles[1].id = 'Product_Planning' }, 'roles[1].id')
  expectPath((template) => { template.roles[1].id = template.roles[0].id }, 'roles[1].id', '重复')
  expectPath((template) => { template.roles[1].name = '' }, 'roles[1].name')
  expectPath((template) => { template.roles[1].duty = ' ' }, 'roles[1].duty')
  expectPath((template) => { template.roles[1].brief = '' }, 'roles[1].brief')
  expectPath((template) => { template.roles[1].inputs = [] }, 'roles[1].inputs')
  expectPath((template) => { template.roles[1].outputs = ['ok', ''] }, 'roles[1].outputs[1]')
  expectPath((template) => { template.roles[1].tools = '产品中心' }, 'roles[1].tools')
  expectPath((template) => { template.roles[1].acceptance = [] }, 'roles[1].acceptance')
  expectPath((template) => { template.roles[1].presetId = 'No996-ecommerce-product-planning' }, 'roles[1].presetId')
  expectPath((template) => { template.roles[1].presetId = 'no996-selfmedia-topic-title' }, 'roles[1].presetId', 'presetId 必须是')
  expectPath((template) => { template.roles[2].presetId = template.roles[1].presetId }, 'roles[2].presetId')
  expectPath((template) => { template.roles[1].workstation = 7 }, 'roles[1].workstation')
  expectPath((template) => { template.roles[1].workstation = -1 }, 'roles[1].workstation')
  expectPath((template) => { template.roles[1].workstation = 1.5 }, 'roles[1].workstation')
  expectPath((template) => { template.roles[2].workstation = template.roles[1].workstation }, 'roles[2].workstation', '已被岗位')
  expectPath((template) => { template.roles[0].lead = false }, 'roles', '有且仅有一个 lead')
  expectPath((template) => { template.roles[1].lead = true }, 'roles', '有且仅有一个 lead')
  expectPath((template) => { template.roles[0].workstation = 1; template.roles[1].workstation = 0 }, 'roles[0].workstation', '总指挥工位')
  expectPath((template) => { template.roles[0].managerId = 'product-planning' }, 'roles[0].managerId')
  expectPath((template) => { template.roles[1].lead = 'yes' }, 'roles[1].lead')
  expectPath((template) => { template.roles[1].reviewer = 1 }, 'roles[1].reviewer')
})

test('validateStage3Template rejects broken manager chains, dependencies, handoffs and reviewers', () => {
  const expectBrandError = (mutate, pathFragment, messageFragment) => {
    const template = cloneTemplate('brand-delivery')
    mutate(template)
    const result = validateStage3Template(template)
    assert.equal(result.ok, false)
    assert.equal(result.valid, false)
    assert.ok(result.errors.length > 0)
    assert.ok(
      result.errors.some((error) => error.path.includes(pathFragment) && (messageFragment === undefined || error.message.includes(messageFragment))),
      `expected brand error path ~ ${pathFragment} / ${messageFragment ?? '*'}, got ${JSON.stringify(result.errors)}`,
    )
  }

  expectBrandError((template) => { template.roles[3].managerId = 'ghost-role' }, 'roles[3].managerId', '未知岗位')
  expectBrandError((template) => { template.roles[3].managerId = 'copywriter' }, 'roles[3].managerId', '循环')
  expectBrandError((template) => { template.roles[1].managerId = 'copywriter' }, 'roles[1].managerId', '循环')
  expectBrandError((template) => { template.roles[1].managerId = '' }, 'roles[1].managerId')
  expectBrandError((template) => { delete template.layout }, 'layout')
  expectBrandError((template) => { template.layout.leadId = 'copywriter' }, 'layout.leadId')
  expectBrandError((template) => { delete template.layout.dependsOn['copywriter'] }, 'layout.dependsOn.copywriter')
  expectBrandError((template) => { template.layout.dependsOn['ghost-role'] = [] }, 'layout.dependsOn.ghost-role')
  expectBrandError((template) => { template.layout.dependsOn.copywriter.push('ghost-role') }, 'layout.dependsOn.copywriter', '悬空依赖')
  expectBrandError((template) => { template.layout.dependsOn.copywriter.push('copywriter') }, 'layout.dependsOn.copywriter', '自身')
  expectBrandError((template) => { template.layout.dependsOn.copywriter.push('commander') }, 'layout.dependsOn.copywriter', '不能依赖总指挥')
  expectBrandError((template) => { template.layout.dependsOn.copywriter.push('content-supervisor') }, 'layout.dependsOn.copywriter', '重复依赖')
  expectBrandError((template) => { template.layout.dependsOn['content-supervisor'] = ['copywriter'] }, 'layout.dependsOn.', '循环')
  expectBrandError((template) => { template.layout.dependsOn.copywriter = 'content-supervisor' }, 'layout.dependsOn.copywriter')

  expectBrandError((template) => { template.roles[3].handoffTo = [] }, 'roles[3].handoffTo', '必须与 layout.dependsOn 一致')
  expectBrandError((template) => { template.roles[3].handoffTo.push('ghost-role') }, 'roles[3].handoffTo', '未知岗位')
  expectBrandError((template) => { template.roles[3].handoffTo.push(template.roles[3].handoffTo[0]) }, 'roles[3].handoffTo', '不能包含重复')
  expectBrandError((template) => { template.roles[0].handoffTo = ['independent-reviewer'] }, 'roles[0].handoffTo', '总指挥是汇总终点')
  expectBrandError((template) => { template.layout.handoffEdges = [] }, 'layout.handoffEdges', '缺少正向交接边')

  const edgeIndex = (template, from, to, kind) =>
    template.layout.handoffEdges.findIndex((edge) => edge.from === from && edge.to === to && (kind === undefined || edge.kind === kind))
  expectBrandError((template) => { template.layout.handoffEdges[edgeIndex(template, 'content-supervisor', 'independent-reviewer')].kind = 'deliver' }, 'layout.handoffEdges[', 'kind 应为 review')
  expectBrandError((template) => { template.layout.handoffEdges[edgeIndex(template, 'independent-reviewer', 'commander')].kind = 'deliver' }, 'layout.handoffEdges[', 'kind 应为 report')
  expectBrandError((template) => { template.layout.handoffEdges[edgeIndex(template, 'copywriter', 'independent-reviewer')].kind = 'deliver' }, 'layout.handoffEdges[', 'kind 应为 review')
  expectBrandError((template) => { template.layout.handoffEdges.splice(edgeIndex(template, 'content-supervisor', 'copywriter'), 1) }, 'layout.handoffEdges', '缺少正向交接边')
  expectBrandError((template) => { template.layout.handoffEdges.push({ from: 'copywriter', to: 'design-supervisor', kind: 'deliver', label: 'x' }) }, 'layout.handoffEdges[', '不在 layout.dependsOn 的派生关系中')
  expectBrandError((template) => { template.layout.handoffEdges.push({ from: 'content-supervisor', to: 'copywriter', kind: 'deliver', label: 'dup' }) }, 'layout.handoffEdges[', '重复')
  expectBrandError((template) => { template.layout.handoffEdges.push({ from: 'content-supervisor', to: 'copywriter', kind: 'return', label: 'x' }) }, 'layout.handoffEdges[', '与正向交付边重复')
  expectBrandError((template) => { template.layout.handoffEdges.push({ from: 'copywriter', to: 'copywriter', kind: 'return', label: 'x' }) }, 'layout.handoffEdges[', '不能指向自身')
  expectBrandError((template) => { template.layout.handoffEdges.push({ from: 'independent-reviewer', to: 'copywriter', kind: 'return', label: 'x' }) }, 'layout.handoffEdges[', '重复')
  expectBrandError((template) => { template.layout.handoffEdges.push({ from: 'independent-reviewer', to: 'ghost-role', kind: 'return', label: 'x' }) }, 'layout.handoffEdges[', '不是本模板岗位')
  expectBrandError((template) => { template.layout.handoffEdges.push({ from: 'independent-reviewer', to: 'copywriter', kind: 'teleport', label: 'x' }) }, 'layout.handoffEdges[', 'kind 必须是')
  expectBrandError((template) => { template.layout.handoffEdges[0] = null }, 'layout.handoffEdges[0]')
  expectBrandError((template) => { template.layout.handoffEdges[0].label = '   ' }, 'label', '非空字符串')

  // Reviewer independence on the brand team.
  expectBrandError((template) => { template.roles[6].lead = true }, 'roles', '有且仅有一个 lead')
  expectBrandError((template) => { template.roles[6].workstation = 5 }, 'roles[6].workstation', '独立审核岗工位')
  expectBrandError((template) => { template.roles[6].managerId = 'copywriter' }, 'roles[6].managerId', '只能直接向总指挥负责')
  expectBrandError((template) => { template.roles[6].handoffTo = ['copywriter'] }, 'roles[6].handoffTo', '只能向总指挥交接')
  expectBrandError((template) => {
    template.layout.dependsOn.copywriter = ['independent-reviewer']
    template.roles[3].handoffTo = ['independent-reviewer']
  }, 'layout.dependsOn.copywriter', '不能依赖独立审核岗')
  expectBrandError((template) => { template.roles[7] = { ...template.roles[6], id: 'second-reviewer', presetId: 'no996-brand-second-reviewer', workstation: 'unused' } }, 'roles', '最多一个')
})

test('validation is pure: frozen constants and inputs are never mutated', () => {
  const before = JSON.stringify(STAGE3_TEAM_TEMPLATES)
  for (const template of STAGE3_TEAM_TEMPLATES) {
    validateStage3Template(template)
    validateStage3Template(JSON.parse(JSON.stringify(template)))
  }
  assert.equal(JSON.stringify(STAGE3_TEAM_TEMPLATES), before)
  const broken = cloneTemplate('brand-delivery')
  broken.layout.handoffEdges[0].kind = 'nope'
  const snapshot = JSON.stringify(broken)
  validateStage3Template(broken)
  assert.equal(JSON.stringify(broken), snapshot)
  assert.equal(validateStage3Template(broken).ok, false)
  assert.equal(validateStage3Template(broken).ok, false, 'repeat validation yields the same failure')
})
