# dsh-opencode-go-quota

DeepSeek Harness 插件：在侧栏左下角显示 OpenCode Go 套餐的 5 小时 / 周 / 月剩余额度、重置倒计时与本月周期，外观跟随 DSH 主题。

## 功能

- 三行进度条：标签、剩余百分比、进度条、短重置倒计时（`5h` / `3d16h` / `14d20h`）同行展示，悬停倒计时查看完整重置日期
- 进度条按剩余额度着色：>50% 蓝色（`rgb(65, 118, 230)`）、20–50% 琥珀、≤20% 红色；低额度同时显示「偏低 / 即将耗尽」文字徽标，已限流显示「已限流」
- 底部一行「本月周期至 X月X日」+「详情」；「详情」在卡片内切换完整重置时间视图，左上角 `← 返回`
- 点 `⌄` 收起为单行胶囊（`● OpenCode GO 月剩余 53%`），状态保存在浏览器本地
- 侧栏折叠成 56px 窄轨时只显示紧凑徽标（圆点 + 月剩余百分比），点击在侧栏旁弹出浮层面板，Esc 或点击外部关闭
- 每 60 秒自动刷新（标签页隐藏时暂停，切回可见立即刷新），支持手动刷新；刷新中按钮禁用并显示「刷新中…」
- 刷新失败时保留上次成功读数，标记「数据可能已过期」；从未成功过才显示错误
- 界面跟随 `navigator.language`：中文环境中文，其余英文
- 无障碍：按钮均为真实 `<button>` 并带 `aria-label`，进度条带 `role="progressbar"` 与 `aria-valuetext`，状态行 `aria-live="polite"`

## 安装

```sh
dsh plugin --profile web add github:Xuan88888/dsh-opencode-go-quota
```

或在 DSH 桌面端「插件」中通过插件管理器安装该 GitHub 仓库，然后重启 DSH。

## 密钥

额度数据来自官方 `GET https://opencode.ai/inference/go/v1/usage`，密钥只在 DSH 宿主进程内使用，不进入浏览器。

按以下顺序自动查找：

1. DSH 凭据 `OPENCODE_GO_API_KEY`（可用 `apiKeyRef` 改成别的凭据名）
2. 同名环境变量
3. 本机 Codex++ / Codex / OpenCode 配置（`settings.json` / `config.toml` / `auth.json`）

如果密钥存在别的 DSH 凭据名下，可在 profile 的 `cordis.patch.yml` 里覆盖插件行：

```yaml
- id: opencode-go-quota
  name: dsh-opencode-go-quota
  config:
    apiKeyRef: MY_OPENCODE_GO_KEY
```

## 开发

```sh
node --test
```

## 兼容

`engines.dsh: ^0.4.0-rc.1`（适配 DSH 0.4.0-rc.1 及以上 0.4 版本）。

## 许可

MIT
