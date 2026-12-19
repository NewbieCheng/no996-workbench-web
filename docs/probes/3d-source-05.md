# 第 05 步｜首版 3D 小岛来源核验（只读）

日期：2026-12-19。范围：只核验来源、许可与移植前置条件，不把 3D 场景接入首页；正式移植属于第 06 步。

## 结论

首版 3D 小岛源码仍可从本地 Git 历史完整取证，目录未被后续版本改写；本轮未切换工作树、未恢复旧首页或旧依赖，只把源文件只读导出到 `.verify/phase3/3d-source/` 做哈希留证。

| 项 | 实测值 |
|---|---|
| 首版提交 | `9b985296230aa0612e97eaaad372128b56e18cb9` |
| 路径 | `src/features/home/island` |
| 目录 tree | `f6499d4e4896ffb2d57ad6ba7a5062b5e7c26de5` |
| 后续同树提交 | `18feb95:src/features/home/island` 同为 `f6499d4e4896ffb2d57ad6ba7a5062b5e7c26de5` |
| 文件数 | 18（14 个源码/样式/许可文本 + 4 张 WebP 白天/夜晚宽窄背景） |
| 许可 | 目录内 `LICENSE` 为 MIT，`Copyright (c) 2026 huxint`；`stage.ts` 标注 Adapted from huxint/dsh-team's Tideline Atelier (MIT) |
| 上游依赖声明 | 首版 `package.json` 固定 `three@0.185.1`、`@types/three@0.185.0` |
| 当前仓库状态 | 当前工作树未安装 `three` / `@types/three`（P5 已清理旧依赖）；第 06 步移植时需按当时构建方案重新引入并核对包体/许可，不能假定现在已可渲染 |

## 文件证据

- 只读导出：`.verify/phase3/3d-source/src/features/home/island/`
- 18 文件 SHA-256：`.verify/phase3/3d-source/SHA256SUMS.txt`
- 原始许可全文：`.verify/phase3/3d-source/src/features/home/island/LICENSE`
- 本地证据不入库；`MIGRATION_PROVENANCE.md` 保留来源登记。

## 许可与素材边界

- 源码/样式/4 张背景图均包含在同一目录的 MIT 许可声明下；未发现目录外图片或运行时下载依赖。
- Three.js 为 MIT；版本与上游声明一致，但当前未安装，因此本轮不宣称已完成构建兼容或浏览器渲染验证。
- 4 个 WebP 是首版自带日/夜宽窄机位资源，移植时须原样保留并附完整 MIT 许可与署名；不应以重新绘制或新生成图替代。

## 第 06 步移植前必须处理（本轮未改）

1. `Island.tsx` 仍 import 旧 `../../../app/ThemeProvider`（`useDaylight`）；`stage.ts` import 旧 `../../../app/daylight` 类型。移植时适配到当前官方主题与统一日光状态，不改首版造型/材质/镜头/动效。
2. 需装回并固定当前兼容的 `three`/`@types/three`，实测构建、动态加载、包体、WebGL 降级与离开释放；本轮没有执行这些运行时验证。
3. 首版 `characters.ts` 七个 `poses` 与 `Island.tsx` 按标签点选是原交互基础；第 06 步要把真实成员/工位/任务状态接入并保证点人物本体、名牌、工位同一目标，禁止假在线或按数组位置猜岗位。
4. 保留 `mountStage` 的拖动、缩放、复位、选中、交接动效、资源释放；固定视口/时间/镜头基准后再做移植前后截图对照。
