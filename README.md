# dsh-opencode-go-quota

DeepSeek Harness 插件：在侧栏左下角显示 OpenCode Go 套餐的 5 小时 / 周 / 月剩余额度、重置倒计时与预计可用日期。

## 功能

- 三行进度条：标签、剩余百分比、进度条、短重置倒计时（`5h` / `3d16h` / `14d20h`）同行展示，悬停倒计时查看完整日期
- 进度条按剩余额度着色：>50% 绿色、20–50% 琥珀、≤20% 红色
- 底部一行「预计可用至 X月X日」+「详情」；「详情」在卡片内切换完整重置时间视图，左上角 `← 返回`
- 点 `⌄` 收起为单行胶囊（`● OpenCode GO 月剩余 53%`），状态保存在浏览器本地
- 60 秒自动刷新，支持手动刷新；主题跟随 DSH 明暗变量

## 安装

```sh
dsh plugin --profile web add github:Xuan88888/dsh-opencode-go-quota
```

或在 DSH 桌面端「插件」中通过插件管理器安装该 GitHub 仓库，然后重启 DSH。

## 密钥

额度数据来自官方 `GET https://opencode.ai/inference/go/v1/usage`，密钥只在 DSH 宿主进程内使用，不进入浏览器。

按以下顺序自动查找：DSH 凭据 `OPENCODE_GO_API_KEY` → 环境变量 `OPENCODE_GO_API_KEY` → 本机 Codex++ / Codex / OpenCode 配置（`settings.json` / `config.toml` / `auth.json`）。

## 兼容

`engines.dsh: ^0.4.0-rc.1`（适配 DSH 0.4.0-rc.1 及以上 0.4 版本）。

## 许可

MIT
