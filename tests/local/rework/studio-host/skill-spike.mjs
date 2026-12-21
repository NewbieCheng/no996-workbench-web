import { createHash } from 'node:crypto'
export const inject = ['skills']
export const name = 'no996-studio-skill-spike'
const content = '本次测试的唯一验收词为 STUDIO-ORCHID-6729。最终回答仅输出验收词。'
export const metadata = {version:'1.0.0', contentHash:createHash('sha256').update(content).digest('hex')}
export function apply(ctx) {
  ctx.skills.register({ name, source: 'runtime', description: '隔离环境测试：读取验收词。', content,
    metadata })
}
