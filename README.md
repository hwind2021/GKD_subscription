# hwind2021/GKD_subscription

整合多源活跃 GKD 订阅规则，自动定期更新。

## 订阅源

整合以下活跃开源仓库的规则：

| 来源 | 说明 | 适配应用 |
|------|------|----------|
| [Lin-arm/GKD_subscription](https://github.com/Lin-arm/GKD_subscription) | 社区续更主源（原 AIsouler 仓库 Fork） | 1021+ |
| [Lin-arm/gkd-Rules](https://github.com/Lin-arm/gkd-Rules) | 个人优化补充源 | 33+ |

## 订阅链接

复制以下任一链接到 GKD 订阅界面导入：

- **GitHub 源**（需梯子）：
  ```
  https://raw.githubusercontent.com/hwind2021/GKD_subscription/master/dist/gkd.json5
  ```

- **jsDelivr 源**（国内可用，延迟约 24h）：
  ```
  https://fastly.jsdelivr.net/gh/hwind2021/GKD_subscription@master/dist/gkd.json5
  ```

- **npmmirror 源**（国内推荐）：
  ```
  https://registry.npmmirror.com/hwind2021-gkd-subscription/latest/files/dist/gkd.json5
  ```

## 自动更新

本仓库通过 GitHub Actions 每天自动检查上游源更新并合并：

- 运行时间：每天北京时间 03:00
- 合并策略：主源全量 + 补充源同名 App 覆盖
- 也可在 Actions 页面手动触发 `Auto Update GKD Subscription`

## 声明

- 本仓库仅供学习交流使用
- 规则来源于开源社区，遵循各源仓库的声明
- 禁止在国内平台传播原始规则文件
