# OpenCode Go 额度

在 DSH 侧栏底部展示 OpenCode Go 套餐的三个配额窗口：滚动 5 小时、本周、本月。

## 使用

- 每行显示窗口标签、剩余百分比、短重置倒计时（`5h` / `3d16h` / `14d20h`）与剩余占比进度条；悬停倒计时可看完整重置日期
- 进度条按剩余额度着色：>50% 绿色、20–50% 琥珀、≤20% 红色
- 底部显示「预计可用至 X月X日」；点「详情」在当前卡片切换到完整重置时间视图，点「← 返回」回来
- 点 `⌄` 收起为单行胶囊（`● OpenCode GO 月剩余 53%`），状态会被记住
- 每 60 秒自动刷新，也可点「刷新」立即更新

## 密钥

额度数据来自官方 `GET https://opencode.ai/inference/go/v1/usage`，密钥只在 DSH 宿主进程内使用，不会下发到浏览器。

按以下顺序自动查找：

1. DSH 凭据 `OPENCODE_GO_API_KEY`
2. 环境变量 `OPENCODE_GO_API_KEY`
3. 本机 Codex++ / Codex / OpenCode 配置（`settings.json`、`config.toml`、`auth.json`）

## 限制

官方接口只返回账户级百分比，不提供按模型拆分或美元余额。
