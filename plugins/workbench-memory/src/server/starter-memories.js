/**
 * Default starter memories for a brand-new (completely blank) MyBrain vault.
 *
 * These are ordinary editable MyBrain documents: no personal facts, no
 * credentials and no local paths. They only take effect when the Host is
 * writable and the vault has never held any document, revision, proposal,
 * activity, tombstone or delete ticket, so user edits and deletions are never
 * overwritten or resurrected by a later load.
 *
 * Pure data + tiny builder: this module performs no I/O at import time.
 */

export const STARTER_MEMORY_SOURCE_TEXT = '不加班 AI 工作台 · 初始记忆，可直接修改或删除'
export const STARTER_MEMORY_TAGS = ['初始记忆', '可编辑']

/**
 * Build one starter document input. `type` and `templateKey` both name an
 * existing built-in template so overview/filter categories resolve correctly.
 */
function starterDocument(templateKey, title, body) {
  return {
    type: templateKey,
    templateKey,
    title,
    body,
    scope: 'personal',
    authority: 'imported',
    attribution: 'other',
    confidence: 'medium',
    privacy: 'internal',
    tags: [...STARTER_MEMORY_TAGS],
    sources: [{ kind: 'import', text: STARTER_MEMORY_SOURCE_TEXT }],
  }
}

/** 16 generic, editable starter memories: 3 profile, 7 preference, 3 business, 3 experience. */
export const STARTER_MEMORIES = Object.freeze([
  // ----- 个人档案（profile）3 条 -----
  starterDocument(
    'profile',
    '我的身份与角色（待完善）',
    '我目前的身份与主要角色：请改成你的实际情况，例如所在行业、岗位或团队分工。这里只记录你愿意让 AI 在协作中使用的身份信息，不需要填写姓名、证件或联系方式。',
  ),
  starterDocument(
    'profile',
    '我的主要工作目标（待完善）',
    '我近期最想完成的工作目标：请改成你的实际情况，例如提升效率、稳定产出或拓展客户。目标变化后，可直接修改或归档这条记忆。',
  ),
  starterDocument(
    'profile',
    '我的长期定位（待完善）',
    '我希望长期形成的能力或事业定位：请改成你的实际情况，例如专业方向、服务对象或长期积累。暂时不确定时可以先保留这个提示，等想清楚再补充。',
  ),

  // ----- 个人偏好（preference / writing_rule）7 条 -----
  starterDocument(
    'preference',
    '回答先给结论，再展开说明',
    '回答问题时先给出结论或可执行建议，再补充原因、步骤和注意事项。信息较多时，用简短的分点呈现，方便我快速决策。',
  ),
  starterDocument(
    'preference',
    '不确定时先确认，不编造事实',
    '遇到信息不足、存在多种理解或需要最新数据时，先说明不确定之处并向我要依据或确认。不要把猜测写成事实，也不要虚构来源、数据或引用。',
  ),
  starterDocument(
    'writing_rule',
    '中文表达简洁直接，少用套话',
    '默认用简洁、直接的中文沟通，先说重点，再补充必要背景。少用客套话、空泛口号和重复总结，能一句话说清就不展开成长段。',
  ),
  starterDocument(
    'writing_rule',
    '对外文案先出草稿，确认后再发布',
    '涉及对外发布、群发、客户沟通或公开承诺的文案，先给我看草稿并标明待确认事项。未经我确认，不直接发布、发送或对外提交。',
  ),
  starterDocument(
    'writing_rule',
    '少用夸张表达和感叹号',
    '写作时避免夸张形容词、绝对化承诺和连续感叹号，语气保持克制、可信。涉及效果、销量或收益时，只写有依据、可核实的表述。',
  ),
  starterDocument(
    'preference',
    '引用资料时保留出处',
    '使用资料、数据或他人观点时，尽量注明来源与时间，区分原文和推断。找不到可靠出处时，明确说明依据不足，不补造引用。',
  ),
  starterDocument(
    'preference',
    '大型任务先拆步骤，再给下一步',
    '面对复杂任务，先列出简要步骤、所需材料和预计产出，再开始执行。每次回复都给出明确的下一步或我可以直接确认的选项，避免只丢下一大段计划。',
  ),

  // ----- 业务知识（product_fact / audience_insight / knowledge）3 条 -----
  starterDocument(
    'product_fact',
    '产品与服务信息待补充',
    '我的产品与服务：请补充名称、核心功能、适用场景、价格与交付方式等可核实信息。涉及价格、规格或有效期时，以我确认的最新版本为准；信息过期请提醒我更新。',
  ),
  starterDocument(
    'audience_insight',
    '目标客户与核心需求待补充',
    '我的目标客户：请补充主要人群、典型使用场景和当前最想解决的问题。关于客户的描述只写观察或假设，并标明依据，不把推测当成真实证言。',
  ),
  starterDocument(
    'knowledge',
    '业务规则与事实依据待补充',
    '我的业务规则与事实依据：请补充服务边界、常见问题、合规要求及可靠出处。回答业务问题时优先引用这里已确认的内容，没有依据的部分先标注待确认。',
  ),

  // ----- 能力经验（experience / case）3 条 -----
  starterDocument(
    'experience',
    '复盘要沉淀可复用方法',
    '项目或任务结束后，用简短复盘记录目标、做法、结果和下次可复用的步骤。把一次性的经历改写成可迁移的方法，并注明适用条件。',
  ),
  starterDocument(
    'experience',
    '重要决策保留依据',
    '做出重要决策时，记录当时的背景、备选方案、选择理由和假设条件。后续复盘时先核对当初的依据是否仍成立，再决定是否调整。',
  ),
  starterDocument(
    'case',
    '优秀案例区分事实与推断',
    '整理优秀案例时，分开写清可核实的事实、结果数据，以及自己的分析和推断。引用案例时保留背景与适用条件，不把单次结果放大成普遍承诺。',
  ),
].map((doc) => Object.freeze(doc)))
