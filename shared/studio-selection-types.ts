/**
 * 不加班工作台 V2｜创作页「指哪改」选区纯逻辑（浏览器与服务端共享）。
 *
 * 覆盖：元素点选、文字范围、框选矩形、画笔路径的归一化；由客户端指针 +
 * 可见容器框 + 滚动 + 缩放/平移/旋转换算作品坐标；安全裁片边界与质量/尺寸
 * 上限；可序列化选择引用（元素/画面、版本绑定、原文摘要校验、蒙版标记区分）
 * 及其解析与复核（过期版本、换图、删目标、空选、越界、取消）。
 *
 * 约束：不读取 DOM / 网络 / Node 专属模块，不保存 data:/blob: 内嵌数据或
 * 截屏字节；只产出可 JSON 序列化的业务引用。原文只保存变更校验摘要，不保存
 * 原文全文。摘要为纯 JS FNV-1a 64 位，仅用于一致性校验，不是安全签名。
 * 所有坐标与判定均在纯函数内完成，不修改入参。
 */

export const STUDIO_SELECTION_SCHEMA = 'no996.studio.selection.v1' as const

/** 选区与裁片的安全上限（集中常量，便于 UI 提示与服务端复核共用）。 */
export const SELECTION_LIMITS = Object.freeze({
  /** 参与摘要计算的原文最大 UTF-16 长度。 */
  maxTextLength: 2_000_000,
  /** 框选最小归一化边长；更小视为误触/空选。 */
  minExtent01: 0.001,
  /** 画笔最多笔画数。 */
  maxPaths: 32,
  /** 单笔最多采样点数。 */
  maxPointsPerPath: 2048,
  /** 全部笔画合计最多采样点数。 */
  maxTotalPoints: 8192,
  /** 画笔笔宽（屏幕 CSS 像素）上限。 */
  maxStrokeWidthCssPx: 256,
  /** 画笔默认笔宽（屏幕 CSS 像素）。 */
  defaultStrokeWidthCssPx: 3,
  /** 裁片边长上限（原图像素）。 */
  maxCropSidePx: 4096,
  /** 裁片总像素上限。 */
  maxCropPixels: 16 * 1024 * 1024,
  /** 裁片文件字节上限（默认 5 MiB）。 */
  maxCropBytes: 5 * 1024 * 1024,
  minCropQuality: 0.5,
  maxCropQuality: 0.95,
  defaultCropQuality: 0.9,
  /** 选区外默认留出的上下文比例（相对选区最长边）。 */
  defaultCropPaddingRatio: 0.03,
  minCropPaddingPx: 8,
  maxCropPaddingPx: 48,
} as const)

/* -------------------------------------------------------------------------- */
/* 结果与错误                                                                  */
/* -------------------------------------------------------------------------- */

export type StudioSelectionErrorCode =
  /** 入参形状或字段无效。 */
  | 'INVALID_INPUT'
  /** 作品表面几何（容器/滚动/缩放/旋转）无效或与资产尺寸不一致。 */
  | 'INVALID_GEOMETRY'
  /** 资产引用无效（例如试图保存 data:/blob: 内嵌数据）。 */
  | 'INVALID_ASSET_REF'
  /** 反序列化的选区引用结构无效。 */
  | 'INVALID_SELECTION'
  /** 空选：零长度/零面积/纯空白文字/无路径。 */
  | 'EMPTY_SELECTION'
  /** 指针或坐标落在可见作品内容之外。 */
  | 'OUT_OF_BOUNDS'
  /** 超出质量/尺寸/体积/数量上限。 */
  | 'LIMIT_EXCEEDED'
  /** 指针操作被取消。 */
  | 'CANCELLED'
  /** 作品版本已前进，选区基于旧 revision/versionId。 */
  | 'STALE_REVISION'
  /** 已换图：assetRef / assetHash / 原图尺寸不一致。 */
  | 'ASSET_CHANGED'
  /** 目标、会话、绑定或作品已切换/删除。 */
  | 'TARGET_CHANGED'
  /** 原文已变化，摘要校验不通过。 */
  | 'TEXT_CHANGED'
  /** 当前编辑面不支持真实二值蒙版，不能沿用局部重绘声明。 */
  | 'MASK_UNSUPPORTED'

export interface StudioSelectionIssue {
  readonly code: StudioSelectionErrorCode
  readonly message: string
}

export type StudioSelectionResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: StudioSelectionIssue }

/* -------------------------------------------------------------------------- */
/* 类型                                                                        */
/* -------------------------------------------------------------------------- */

export type StudioPoint = { readonly x: number; readonly y: number }
export interface StudioPointer {
  /** viewport 相对的客户端坐标（PointerEvent.clientX），CSS 像素。 */
  readonly clientX: number
  /** viewport 相对的客户端坐标（PointerEvent.clientY），CSS 像素。 */
  readonly clientY: number
}

/** 视图/容器矩形（CSS 像素）。 */
export interface StudioRect {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

export interface StudioSize {
  readonly width: number
  readonly height: number
}

/**
 * 作品表面几何。坐标换算约定（全部为 CSS 像素，绝不乘 DPR）：
 *
 *   1. 指针先减去可见容器框左上角（viewport.left/top），得到容器内坐标；
 *   2. 加上滚动偏移（scrollLeft/scrollTop）一次，得到滚动内容坐标；
 *      滚动位置只在这里出现，viewport 已是 getBoundingClientRect 的客户端坐标，
 *      因此不会重复加滚动；
 *   3. 相对「内容中心 + 平移(panX,panY)」求差，先逆旋转，再除以缩放 scale，
 *      最后从作品中心还原为作品像素坐标，并除以原宽高归一到 [0,1]。
 *
 * 「留白」由 contentWidth/contentHeight 大于作品显示尺寸（work * scale）自然
 * 产生：作品居中于内容区，落在留白上的指针换算后越界，按空区/越界拒绝。
 */
export interface StudioSurfaceGeometry {
  /** 作品固有宽高（原图像素），必须与 asset.width/height 一致。 */
  readonly workWidth: number
  readonly workHeight: number
  /** 可见裁切容器内容框的客户端矩形（CSS px）。 */
  readonly viewport: StudioRect
  /** 滚动内容区尺寸（CSS px）；缺省等于 viewport 尺寸。可滚动时传 scrollWidth/scrollHeight。 */
  readonly contentWidth?: number
  readonly contentHeight?: number
  /** 滚动偏移（CSS px）；缺省 0。 */
  readonly scrollLeft?: number
  readonly scrollTop?: number
  /** 显示缩放：每个作品像素占多少 CSS 像素；缺省 1。 */
  readonly scale?: number
  /** 绕作品中心顺时针旋转角度（度）；缺省 0。 */
  readonly rotationDeg?: number
  /** 作品中心相对滚动内容中心的平移（CSS px）；缺省 0。 */
  readonly panX?: number
  readonly panY?: number
  /** 设备像素比：只做合法性记录，永不参与坐标换算。 */
  readonly devicePixelRatio?: number
}

/** 一次选区必定绑定的作品/版本/会话/目标身份。 */
export interface StudioSelectionIdentity {
  readonly documentId: string
  /** 选区产生时看到的作品修订号；版本前进后即失效。 */
  readonly baseRevision: number
  /** 不可变版本快照 ID（可选，存在时复核必须一致）。 */
  readonly versionId?: string
  readonly sessionId: string
  /** 当前会话与本作的绑定版本；切换绑定后失效。 */
  readonly bindingVersion: number
  readonly targetId: string
}

/** 可信原图/资产身份；assetRef 是稳定资产引用，绝不是 data:/blob: 内嵌数据。 */
export interface StudioAssetIdentity {
  readonly assetRef: string
  readonly assetHash: string
  readonly width: number
  readonly height: number
}

/** 文字范围，UTF-16 码元偏移，区间 [start, end)。 */
export interface StudioTextRange {
  readonly start: number
  readonly end: number
}

export type StudioElementSelectionMode = 'element' | 'text-range'

/**
 * 元素选区：页面渲染器暴露的稳定节点/字段 ID，而非 CSS 路径。
 * 只带原文变更校验摘要与长度，不存原文全文。
 */
export interface StudioElementSelectionRef extends StudioSelectionIdentity {
  readonly schema: typeof STUDIO_SELECTION_SCHEMA
  readonly kind: 'element'
  readonly selectionId: string
  readonly mode: StudioElementSelectionMode
  readonly nodeId: string
  readonly fieldPath: string
  /** 文字范围为 {start,end}；整元素点选为 null。 */
  readonly range: StudioTextRange | null
  /** 该字段原文总长度（UTF-16 码元）。 */
  readonly textLength: number
  /** digestText(被引用原文)：整元素为全文，文字范围为所选片段。 */
  readonly textDigest: string
}

/** 归一化坐标 [0,1]，相对作品原图宽高。 */
export type StudioNormalizedPoint = readonly [number, number]
export type StudioNormalizedPath = readonly StudioNormalizedPoint[]

export interface StudioNormalizedRect {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/**
 * 蒙版标记语义：
 * - reference-overlay：普通框选/画笔标注，只说明位置；工具不支持真实蒙版时
 *   只能按参考重新生成整张（其他区域也可能变化）。
 * - binary-mask：仅当工具明确支持真实二值蒙版时生成；用于局部重绘，仍不烘入成品。
 */
export type StudioFrameMarkKind = 'reference-overlay' | 'binary-mask'

/**
 * 画面选区（单张位图/产品图/复刻/图组中的一屏）。坐标均为归一化值；
 * 真正的编辑始终引用核验后的无标记干净底图，标记线与蒙版不入成品。
 */
export interface StudioFrameSelectionRef extends StudioSelectionIdentity {
  readonly schema: typeof STUDIO_SELECTION_SCHEMA
  readonly kind: 'frame'
  readonly selectionId: string
  readonly mode: 'region' | 'pen'
  readonly assetRef: string
  readonly assetHash: string
  readonly width: number
  readonly height: number
  /** 选区外接矩形（归一化）。 */
  readonly rect01: StudioNormalizedRect
  /** 矩形选区为空数组；画笔选区按笔画顺序保存归一化点列。 */
  readonly paths01: readonly StudioNormalizedPath[]
  /** 画笔笔宽（归一化到作品宽度）；矩形选区为 null。 */
  readonly strokeWidth01: number | null
  readonly markKind: StudioFrameMarkKind
  /** 标记与蒙版永不烘入成品。 */
  readonly markersBakedIn: false
  /** 真正编辑引用的底图：核验后的无标记原图。 */
  readonly baseLayer: 'clean-asset'
}

export type StudioSelectionRef = StudioElementSelectionRef | StudioFrameSelectionRef
