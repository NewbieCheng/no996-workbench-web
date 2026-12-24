/**
 * P1.1 测试用最小项目内插件：只打印固定标记，验证 `--patch` overlay 能把
 * 项目内的本地插件交给官方 Cordis loader 装配，不访问网络/模型/用户目录。
 */
export const name = 'p1-native-overlay-probe'

export function apply(ctx, config) {
  const marker = typeof config?.marker === 'string' ? config.marker : 'default'
  console.log(`p1-native-overlay: loaded ${marker} cwd=${config?.reportCwd === true ? process.cwd() : 'hidden'}`)
  ctx.on('dispose', () => {
    console.log('p1-native-overlay: disposed')
  })
}
