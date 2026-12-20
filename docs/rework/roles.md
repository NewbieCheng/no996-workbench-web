# 29 个旧岗位逐行对照｜给 R、T、G 和创作页开发者

这是[10 号工单](10-routing.md)的迁移输入，**不是要求照表新建 29 份预设**。旧 ID、岗位、座号来自当前 `STAGE3_PRESET_ENTRIES` 及受管包清单。右两列是建议复用的专业和业务方法，中文方法不是已注册 Skill ID。实施前 R 必须列出真实能力、授权和测试结果；若缺失，保持未接入。

本轮用 Node 直接读取合同：29 条，只有 5 个负责人具有非空 `allowedAgentPresets`，分别允许 6、3、4、6、5 个下级旧 ID，其余 24 个不是负责人。**优先验证内容创作复用，不要先把五位负责人合成一张拥有全部权限的总指挥预设。** 用户可以只见一个「总指挥」入口，执行层仍须按当前组织限制委派。

|组织|座号|岗位|旧预设 ID|候选专业|本岗位的方法或样板|
|---|---:|---|---|---|---|
|电商上新|0|总指挥|`no996-ecommerce-commander`|总指挥|上新拆解和汇总，仅本组委派|
|电商上新|1|产品策划|`no996-ecommerce-product-planning`|产品策划|产品中心、定位|
|电商上新|2|视觉统筹|`no996-ecommerce-visual-direction`|视觉设计|统一视觉方案，非自动获得委派权|
|电商上新|3|卖点文案|`no996-ecommerce-copywriting`|内容创作|卖点提炼、营销文案|
|电商上新|4|详情编排|`no996-ecommerce-detail-layout`|内容创作|详情分屏结构，图片另走视觉|
|电商上新|5|产品摄影|`no996-ecommerce-product-photography`|视觉设计|产品细节图|
|电商上新|6|海报设计|`no996-ecommerce-poster-design`|视觉设计|模板海报、复刻|
|自媒体|0|内容主编|`no996-selfmedia-chief-editor`|总指挥|内容选题与审稿分配|
|自媒体|1|选题与标题|`no996-selfmedia-topic-title`|内容创作|标题候选|
|自媒体|2|图文编辑|`no996-selfmedia-article-editor`|内容创作|小红书、公众号图文|
|自媒体|3|短视频脚本|`no996-selfmedia-shortvideo-script`|内容创作|脚本、分镜|
|人群洞察|0|策略负责人|`no996-audience-strategy-lead`|总指挥|策略拆解和验收|
|人群洞察|1|人群研究|`no996-audience-audience-research`|产品策划|受众研究|
|人群洞察|2|产品研究|`no996-audience-product-research`|产品策划|产品证据与定位|
|人群洞察|3|渠道策划|`no996-audience-channel-planning`|产品策划|渠道方案，不执行投放|
|人群洞察|4|创意验证|`no996-audience-creative-validation`|产品策划|创意假设验证，非独立审批|
|品牌整案|0|总指挥|`no996-brand-commander`|总指挥|交付编排和汇总|
|品牌整案|1|内容主管|`no996-brand-content-supervisor`|内容创作|内容策略和审稿，无额外委派权|
|品牌整案|2|设计主管|`no996-brand-design-supervisor`|视觉设计|设计规范与复核|
|品牌整案|3|文案岗|`no996-brand-copywriter`|内容创作|文案改写；双成员实验使用此 ID|
|品牌整案|4|详情页岗|`no996-brand-detail-page`|内容创作|详情结构与整合|
|品牌整案|5|主视觉岗|`no996-brand-key-visual`|视觉设计|主视觉和海报|
|品牌整案|6|独立审核岗|`no996-brand-independent-reviewer`|独立审核|审核退回，不得自审|
|社媒复盘|0|运营负责人|`no996-review-ops-lead`|总指挥|复盘编排与汇总|
|社媒复盘|1|数据分析岗|`no996-review-data-analyst`|分析候选|核对数据工具权限再定是否独立|
|社媒复盘|2|用户反馈岗|`no996-review-user-feedback`|分析候选|反馈归类与依据|
|社媒复盘|3|选题编辑|`no996-review-topic-editor`|内容创作|复盘转选题|
|社媒复盘|4|公众号编辑|`no996-review-wechat-editor`|内容创作|公众号长文|
|社媒复盘|5|朋友圈编辑|`no996-review-moments-editor`|内容创作|朋友圈运营|

**合并前的否决条件**：需要不同工具权限、数据范围、不可兼容的系统约束，或合并会绕过审核隔离。岗位名称或输出格式不同不构成新增理由。页面切换绝不自动安装预设。候选专业是分类建议，不是安装数量承诺。
