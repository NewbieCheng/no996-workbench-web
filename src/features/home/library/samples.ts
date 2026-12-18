import { filenames, getMember, initialCopy, project, sellingPoints, type Person } from '../demo';

export type Note = { id: string; title: string; body: string; group: string; time: string };
export type Memory = Note & {
  status: '已启用' | '待确认' | '已停用' | '已拒绝';
  source: string; scope: string; version: number; action: string;
};

export const groups = ['个人档案', '个人偏好', '业务知识', '能力经验', '优秀案例'];
export const scopes = ['本区所有模块', project, '朋友圈文案'];
export const folders = [
  '00-总控台', '01-关于我', '02-用户与客户', '03-收集箱', '04-业务项目', '05-学习与情报',
  '06-知识与方法论', '07-内容资产', '08-AI工具与工作流', '09-复盘与成长', '10-历史归档',
];

export const initialMemory: Memory[] = [
  ['个人偏好', '朋友圈用朋友聊天的语气', '一句话只说一件事。少用感叹号，不要用「家人们」开头。', '手动添加', scopes[2]],
  ['业务知识', 'AI超级助理的产品信息', `${sellingPoints}。价格与交付内容以产品档案为准。`, '产品卖点清单', project],
  ['能力经验', '先写写内容的场景，再说做法', '先交代遇到了什么问题，再用具体动作带出 AI超级助理 的用法。', '内容创作复盘', scopes[2]],
  ['个人档案', '我的工作职责', '我是今天不加班科技的创始人四海，做企业 AI 落地和业务增长，日常在朋友圈和公众号记录实战与复盘。', '手动添加', scopes[0]],
  ['优秀案例', '写朋友圈前的开场白', initialCopy[0], '朋友圈文案初稿', scopes[2]],
  ['能力经验', '不对产品效果作承诺', '把「消除所有疲劳」改成具体的使用场景。没有证据的效果，不作为产品卖点。', '文案审核意见', project],
].map(([group, title, body, source, scope], i) => ({
  id: `memory-${i}`, group, title, body, source, scope, time: '演示样例', version: 1,
  status: source === '文案审核意见' ? '待确认' : '已启用', action: source === '文案审核意见' ? '提出建议' : '添加',
}));

const checklist: [Person, string][] = [
  ['lead', '统筹内容创作计划，汇总交付成果'],
  ['product', filenames.selling], ['writer', filenames.copy], ['designer', filenames.poster],
  ['commerce', filenames.commerce], ['sales', filenames.sales], ['reviewer', filenames.review],
];
const noteSamples: [number, string, string][] = [
  [4, `${project}内容简报`, `这次内容要让客户记住 AI超级助理 能先出一版像自己的初稿。\n\n产品卖点\n${sellingPoints}。\n\n交付要求\n准备三条朋友圈文案、一张内容海报、商品详情页文案和私域问答。用真实使用场景介绍产品，发布前逐条检查宣传用语。`],
  [4, '内容海报拍摄备忘', '主画面用一台打开的笔记本电脑和桌面便签，自然光。文字放在上方留白处，避免遮住产品名。'],
  [0, '上新交付清单', checklist.map(([id, task]) => {
    const { role, name } = getMember(id);
    return `${role} · ${name}：${task}`;
  }).join('\n')],
  [2, '内容创作访谈提纲', '上次写朋友圈（或短视频口播）是在什么时候？最卡哪一步？如果要推荐给朋友，你会怎么形容它的用处？'],
  [6, '宣传文案检查表', '核对交付内容与产品资料。删除缺乏证据的效果承诺，改成对资料准备、初稿和改稿流程的描述。'],
  [9, '第二条朋友圈为什么要改', '「消除所有疲劳」把个人感受写成了对所有人的承诺。改稿时可以从具体的个人使用场景入手。'],
];
export const initialNotes: Note[] = noteSamples.map(([index, title, body], i) => ({
  id: `note-${i}`, group: folders[index], title, body, time: '演示样例',
}));
