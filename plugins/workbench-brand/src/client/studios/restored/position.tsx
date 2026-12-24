/**
 * 产品定位已融合进「产品中心」的三阶段产品分析。
 *
 * 阶段 3「核心卖点与定位结论」继续使用 position:generate / position:rewrite
 * 的真实执行适配器（Skill 仍为 no996-studio-product-positioning /
 * no996-studio-position-rewrite）。本文件只保留兼容导出，确保 StudioHost
 * 等旧引用不报错；独立的「产品定位」页面主入口已下线。
 */
import type { StudioPageProps } from '../types.ts'
import { RestoredProductHubStudio } from './product-hub.tsx'

export function RestoredPositionStudio(props: StudioPageProps) {
  return <RestoredProductHubStudio {...props} />
}

export default RestoredPositionStudio
