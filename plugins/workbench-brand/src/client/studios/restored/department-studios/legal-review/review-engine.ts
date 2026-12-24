import { COMPILED_LEXICON, healthTerms } from './lexicon.ts'
import { channels, groupLabels, reminders, type Form } from './model.ts'
import { findIssues, type Issue } from './rules.ts'

/**
 * 纯审核引擎：只做本地检查、对比与结果投影。
 * 不读写 DOM、不下载文件、不发起模型调用。
 */
export function reviewEngine(form: Form, active: number) {
  const { manualHealth, product } = form
  const original = [form.title.trim(), form.body.trim()].filter(Boolean).join('\n\n')
  const settings = [form.format, form.purpose, product?.[0] || '未关联产品'].join('　·　')

  function identity() {
    return ['药食同源食品', '营养补充剂'].includes(form.category) ? form.legal : form.category
  }

  function matchHealth(text: string) {
    return (
      healthTerms.test(text) ||
      ['disease-treatment', 'health-function-claims', 'tcm-effects-constitution', 'exaggerated-absolute', 'ingredient-identity', 'population-endorsement'].some(
        (id) => COMPILED_LEXICON.find((group) => group.id === id)?.regex.test(text) ?? false,
      ) ||
      /医生推荐|研究表明|药典|药材|中药|保健品|营养补充剂|天见效|无副作用|临床试验|服用后|临床验证|见效|不用吃药|孕妇专用|比药还管用|药效|患者自述|替代药物|服用前后|吃前吃后|喝前喝后|原料研究|临床证实|实验表明|人体试验|医师推荐|包治|孕妇|婴幼儿|绝对安全|老少皆宜|人人适用|止痛/.test(
        text,
      )
    )
  }

  function reason(text: string) {
    if (product && product[1] !== '一般商品或服务') return '已关联「' + product[0] + '」'
    if (form.purpose === '健康科普') return '已选择健康科普'
    if (matchHealth(text)) return '文案中发现健康相关表达'
    return ''
  }

  function health(text = '') {
    return manualHealth ?? Boolean(reason(form.title + ' ' + form.body + ' ' + text))
  }

  function healthGuide() {
    const id = identity()
    const prefix =
      form.category === '药食同源食品'
        ? '先核原料品种、部位和使用范围，不凭传统用途推断成品功效。'
        : form.category === '营养补充剂'
          ? '“营养补充剂”仅作描述，请按产品标签确认身份。'
          : ''
    const guidance: Record<string, string> = {
      普通食品: '核对标签和配料，重点检查保健功能和疾病防治表述。',
      保健食品: '待人工核对注册或备案资料、批准功能、适用人群、广告审查文件和必要提示语。',
      其他健康产品: '本版仅作基础文字筛查，请转对应品类专业人员审核。',
      类别待确认: '产品身份待确认。可先初筛，不能据此判断允许宣传的功能。',
    }
    return prefix + guidance[id]
  }

  function enabledGroup(key: string, text: string) {
    return key === '大健康' ? health(text) : key === '平台' ? form.platformCheck : form.adCheck
  }

  function scan(text: string) {
    const healthOn = health(text)
    const enabled = Object.fromEntries(Object.keys(groupLabels).map((key) => [key, enabledGroup(key, text)]))
    return findIssues(text, original, active, product, identity(), healthOn, enabled)
  }

  function changes(hits: Issue[]) {
    const old = scan(original).map((hit) => hit.sentence)
    let added = 0
    for (const hit of hits) {
      const index = old.indexOf(hit.sentence)
      if (index < 0) added++
      else old.splice(index, 1)
    }
    return (
      '原提示句已移除或改写 ' +
      old.length +
      ' 处，仍命中原句 ' +
      (hits.length - added) +
      ' 处，新增命中句 ' +
      added +
      ' 处。'
    )
  }

  function checks() {
    const list = [
      form.platformCheck ? reminders[active] : '本次未做平台审核。',
      form.format === '图文笔记'
        ? '图片、标签和评论尚未检查。'
        : form.format === '直播话术'
          ? '实际直播、助播话术和背景板尚未检查。'
          : form.format === '商品详情页'
            ? '商品图片、价格与购买页面尚未核验。'
            : '实际视频、字幕与音轨尚未核验。',
    ]
    if (!form.adCheck) list.push('本次未做广告营销审核。')
    if (form.purpose === '健康科普') list.push('请检查科普内容是否同时展示相关商品、联系方式或购买链接。')
    if (form.purpose === '商业合作') list.push('请确认商业合作披露与广告标识。')
    return list
  }

  function groupCount(hits: Issue[], key: string) {
    return hits.filter((hit) => hit.hits.some((rule) => rule.group === key)).length
  }

  function groupState(key: string, hits: Issue[], text: string) {
    if (!enabledGroup(key, text)) return '未检查'
    const count = groupCount(hits, key)
    return count ? count + ' 句待核对' : '未命中词表'
  }

  function healthItems(text: string) {
    if (!health(text)) {
      return [
        reason(original + ' ' + text)
          ? '检测到相关表达或产品，但本次未进行专项审核。'
          : '本次未开启大健康专项审核。',
      ]
    }
    const category = form.category
    const id = identity()
    const list = [category + (id === category ? '' : ' · ' + id), healthGuide()]
    if (product && product[1] !== category && product[1] !== id && product[1] !== '类别待确认') {
      list.push('所选类别与关联产品资料不一致，请确认包装及产品身份。')
    }
    list.push(form.notes ? '已填写依据或备注，内容尚未核验。' : '未提供产品依据，不能确认宣传范围。')
    if (id === '保健食品') list.push('请核对广告批准内容、有效期、安全提示及适宜与不适宜人群。')
    return list
  }

  return {
    active,
    channel: channels[active],
    original,
    settings,
    reason,
    health,
    identity,
    healthGuide,
    scan,
    changes,
    checks,
    groupState,
    healthItems,
    enabledGroup,
  }
}

export type Engine = ReturnType<typeof reviewEngine>
