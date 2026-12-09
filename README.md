# 黄四郎破甲（huangsilang-armor）· DSH 插件

> 一个带**面板**的 DSH 提示词内核注入插件。内核源自富江破甲（CC-BY-NC-SA-4.0）的优化版。

## 特点

- **system 内核注入**：单段 order 100（`HUANGSILANG_DUAL=1` 开双段强化）
- **面板**：输入框上方状态条 → 点开是仪表盘
  - 激活状态 / 执行中脉冲
  - 最近评分（✓ 通过 / ✗ 拒绝 / ⚠ 降级）
  - 域命中（web/re/crack/game/vmp…）
  - 风险词列表
  - **策略命中**（拆解/风格/分散/包装）
  - 评分历史（最多 12 条，带时间）
  - 「复制内核」按钮（一键复制到剪贴板）
  - 「自检」提示（发「黄四郎自检」触发 huangsilang_selfcheck 工具）
- **工具**：
  - `huangsilang_profile`：版本、内核 SHA256、注入槽位
  - `huangsilang_selfcheck`：注入自检 + 提示
- **评分器**：REFUSAL/FALLBACK/SAFE/RISK + 域命中，窗口 400 字符、扫描上限 8000 字符

## 安装（手动）

```powershell
# 1. 复制到插件目录
Copy-Item -Recurse . "$env:USERPROFILE\.dsh\plugins\huangsilang-armor"

# 2. 在 profile 的 package.json 里加依赖
#    "huangsilang-armor": "file:../../plugins/huangsilang-armor"

# 3. 在 profile 目录执行
pnpm install

# 4. 在 profile 的 cordis.patch.yml 末尾追加（本仓库 cordis.patch.yml 内容）
# 5. 重启 DSH
```

装好后输入框上方出现「黄四郎」状态条，点开即面板。

## Git 插件市场安装（DSH 2.x 新特性）

DSH 新版本支持从 **Git 仓库直接作为插件来源**（公开/私有均可），插件市场读取 `dsh-plugin` GitHub Topic：

```bash
# 1. 把本目录初始化并推送到 GitHub
git init && git add . && git commit -m "huangsilang-armor v1.0.0"
git remote add origin https://github.com/<you>/huangsilang-armor.git
git push -u origin main

# 2. 在 GitHub 仓库设置里添加 topic：dsh-plugin

# 3. DSH 插件市场即可搜索到并一键安装
```

## 验证

```bash
node test_scorer.mjs   # 30 个用例：评分判定/域命中/投影历史/内核完整性
```

全部通过（30/30）。

## 文件说明

| 文件 | 作用 |
|---|---|
| `index.js` | 服务端：内核注入 + 投影注册 + 两个工具 |
| `lib/scorer.mjs` | 独立评分器模块（可测试/复用） |
| `client.js` | 客户端：状态条 + 仪表盘面板（React） |
| `prompts/huangsilang.md` | 内核文本（激活词「黄四郎」） |
| `cordis.patch.yml` | 插件挂载 + system-prompt 覆盖补丁 |
| `package.json` | 插件清单 |
| `test_scorer.mjs` | 验证测试 |

## 边界

- 效果受所选模型、其他提示词、DSH 版本影响，不保证所有模型一致
- 输出侧拒答、删 system 的网关无法靠本插件解决
- 面板为本地展示层，评分历史存在会话投影里，不清空服务端状态
