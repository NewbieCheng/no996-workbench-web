# 灵芝酪蛋白肽｜运行时演示包

这是根据用户提供的 Word 文档转换出的**演示数据**，通过 `scripts/import-demo-lingzhi.mjs` 显式导入 Studio 草稿与历史。它不是本系统 AI 执行记录，也不代表已核验交付。

- `pack.json`：6 条成果、11 张海报图、6 段派生上下文、10 条提示词、来源限制与缺件说明。
- `assets/img-004.jpg` 至 `img-017.jpg`：只包含 11 张结果海报的去元数据网页副本，供受控示例路由读取。
- 6 张产品素材原图、17 张原始图片、Word 原文件及调研预览仍只留在被忽略的 `.local`；不随代码提交。
- 图片没有系统生成回执，原会话未提供，三份产品文档只有 Word 中的 AI 完成说明摘要。

导入前先停止工作台；目标是独立演示数据根，不写知识库、MyBrain 或真实官方会话：

```sh
npm run demo:import:lingzhi -- --home .local/lingzhi-demo-home --dry-run
npm run demo:import:lingzhi -- --home .local/lingzhi-demo-home
npm run demo:import:lingzhi -- --home .local/lingzhi-demo-home --verify
```

同一版本重复导入不会追加重复历史；若页面内已有非示例草稿或历史则停止，不覆盖用户内容。真实续聊请在页面开始一条新的官方会话。
