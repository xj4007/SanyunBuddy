# SanyunBuddy 品牌改名方案（2026-11-28）

把 ZeoKeel Harness 换成 **SanyunBuddy / 三云Buddy**。本文件是这次改名的**唯一真源**：
所有并行改动都按第 2 节的映射表，第 4 节列出的内部标识**不动**，第 5 节的命令是验收。

## 1 目标与已定决策

| 决策点 | 结论 |
| --- | --- |
| 官网域名 | `https://sanyunbuddy.sycjlht.com`（原 `https://www.zeokeel.com`） |
| 更新/下载源 | `https://download.sanyunbuddy.sycjlht.com`（原 `https://release.zeokeel.com`） |
| 代码/发布仓 | `xj4007/SanyunBuddy`（原 `zeokeel/ZeoKeel-Harness`，本仓 origin 已指向它） |
| 改名深度 | 折中：**用户可见面 + 路径/目录/二进制/镜像/appId/协议 scheme** 全换；npm scope `@zeokeel/*`、Go module path、`ZEOKEEL_*` 环境变量**保留** |
| 数据根 | `~/.zeokeel-harness` → `~/.sanyunbuddy`，**不做迁移**（老安装升级后看不到旧数据，属已知取舍） |
| 历史文档 | `docs/decisions`、`docs/releases`、`docs/AUDIT-*`、`docs/planning`、`changes/` 原文保留，不改写历史 |

中文面统一写 **三云Buddy**，英文面统一写 **SanyunBuddy**；同一个字符串同时服务中英时用 `SanyunBuddy`。

## 2 改名映射表（唯一真源）

| 键 | 旧 | 新 |
| --- | --- | --- |
| 显示名 / productName / window title | `ZeoKeel Harness` | `SanyunBuddy` |
| 中文显示名 | —（旧无中文名） | `三云Buddy` |
| 短名（tray、About、PWA short_name） | `ZeoKeel` | `SanyunBuddy` |
| slug（产物名、目录） | `ZeoKeel-Harness` | `SanyunBuddy` |
| app id | `com.zeokeel.harness` | `com.sanyunbuddy.app` |
| 深链 scheme | `zeokeel` / `zeokeel://` | `sanyunbuddy` / `sanyunbuddy://` |
| 应用 origin scheme | `zeokeel-app://` | `sanyunbuddy-app://` |
| 用户数据根 | `.zeokeel-harness` | `.sanyunbuddy` |
| 渠道数据根后缀 | `.zeokeel-harness-<channel>` | `.sanyunbuddy-<channel>` |
| app 配置目录名 | `ZeoKeel Harness` | `SanyunBuddy` |
| 服务端二进制 | `zeokeel-server` | `sanyunbuddy-server` |
| 服务端镜像 | `ghcr.io/zeokeel/zeokeel-harness-server` | `ghcr.io/xj4007/sanyunbuddy-server` |
| 镜像内目录 | `/opt/zeokeel` | `/opt/sanyunbuddy` |
| 服务端数据目录（部署脚本） | `zeokeel-data` | `sanyunbuddy-data` |
| 演示应用（demoapp） | `zeokeel-app-builder` 等 | `sanyunbuddy-app-builder` 等 |
| 自建应用请求头 | `X-ZeoKeel-App-Id` / `X-ZeoKeel-App-Version` | `X-SanyunBuddy-App-Id` / `X-SanyunBuddy-App-Version` |
| 管理后台标题 | `ZeoKeel 管理后台` | `三云Buddy 管理后台` |
| 版权 | `© 2026 ZeoKeel` | `© 2026 SanyunBuddy` |
| 登录/会话标题 | `ZeoKeel 登录`、`ZeoKeel 企业登录` | `三云Buddy 登录`、`三云Buddy 企业登录` |
| 升级文案 | `Update ZeoKeel Harness` 等 | 同结构换 `SanyunBuddy` |
| 遥测 release 名 | `zeokeel-desktop` | `sanyunbuddy-desktop` |
| Linux maintainer | `zeokeel` | `sanyunbuddy` |
| 官网域名 | `www.zeokeel.com` | `sanyunbuddy.sycjlht.com` |
| 更新域名 | `release.zeokeel.com` | `download.sanyunbuddy.sycjlht.com` |
| GitHub 仓 | `zeokeel/ZeoKeel-Harness` | `xj4007/SanyunBuddy` |
| 技能来源目录 | `.zeokeel`（`PROVENANCE_DIR`） | `.sanyunbuddy` |

## 3 涉及面（按端口，含文件/命中数）

以 `-i zeokeel` 统计、已排除 `node_modules|.git|dist|lib|build|temp|.yarn|.e2e-*`：

| 端口 | 目录 | 文件 | 命中 |
| --- | --- | --- | --- |
| 桌面端 | `packages/**` | 651 | 5162 |
| 服务端 | `server/**` | 763 | 2867 |
| 官网/文档 | `site/**` + `docs/**` | 57 + 221 | 687 + 1390 |
| 门禁/CI | `scripts/**` + `.github/**` | 29 + 4 | 349 + 40 |
| 品牌资源 | `brands/**` | 3 | 30 |
| 其他 | 根文件 / `patches` / `changes` / `integration-tests` / `community` | 10/8/17/4/1 | 90/19/63/22/3 |

关键锚点（行号会漂，以 grep 为准）：

- 桌面默认名：`packages/host/desktop/src/desktop-channel.ts` 的 `OFFICIAL_PRODUCT_NAME`，同值复写在 `electron-runtime.ts`、`tray-locale.ts`、`channel-content.ts`；`main.ts` 里 `com.zeokeel.harness` 回落值、`zeokeel-app://` 注册、`app.setName`。
- 数据根唯一常量：`packages/host/host-home/src/index.ts` 的 `PRODUCT_DSH_HOME_DIR = '.zeokeel-harness'`；改这一处，其余逻辑通用。
- 渠道包校验：`scripts/lib/check-channel-json.mjs` 的 `OFFICIAL_HOME_DIR` 必须与上一行同步，且「beta 必须等于官方目录、品牌渠道不许等于官方目录」两条规则一起改。
- 品牌事实源：`brands/official/brand.json`（schema v1，含 `sources` 映射）+ `brands/official/assistedMessages.yml`（NSIS 三语文案）。**logo.svg / logo-dark.svg 是纯几何无文字**，不需要新美术资源。
- 官网：`site/astro.config.mjs`（`site`、starlight `title`/`description`）、`site/public/robots.txt`、`site/src/components/site-nav.mjs` 的 `REPOSITORY`。
- 服务端：`server/Makefile`（`BIN`/`IMAGE`/`zeokeel-app-compile`/`/opt/zeokeel`）、`server/Caddyfile.*`、`cmd/server/main.go` 门户页脚、`server/scripts/{install-server,deploy}.sh`。
- 管理后台：`server/webadmin/index.html` 标题、`App.tsx`、`Login.tsx`、`Brand.tsx` 默认常量。

## 4 明确保留（内部标识，不参与改名）

1. npm scope `@zeokeel/*` 与 workspace 包名 `zeokeel-webadmin`、`zeokeel-site`（内部 id，不改则不动 `yarn.lock`）。
2. Go module path `github.com/zeokeel/zeokeel-harness/server`（1408 处 import）。
3. 全部 `ZEOKEEL_*` 环境变量（部署对该命名空间有依赖；`ZEOKEEL_APPS_BASE_DOMAIN`、`ZEOKEEL_TRUSTED_PROXIES_EXPLICIT` 等废弃名还被清理逻辑按字面匹配，改了就漏清理）。
4. Cordis 内部约定：事件 `zeokeel/channel-changed`、服务名 `zeokeelSession`、桌面本地端点 `/api/zeokeel/channel`。
5. `deepseek-harness/` 上游子模块：永不编辑。
6. 历史记录：`docs/decisions/`、`docs/releases/`、`docs/AUDIT-*`、`docs/planning/`、`changes/`、`.agents/notes/`。
7. 构建产物（`dist/`、`lib/`、`build/` 派生件）不手改，由构建再生成。

## 5 验收

```bash
node scripts/brand-residue.mjs                 # 全仓残留：0 条
node scripts/brand-residue.mjs --scope packages/host/desktop
corepack yarn check                                  # 20 条根守卫 + 17 包
cd server && make check-fast
```

改名命中“必须改的字符串仍在”或“该保留的被改掉”都算失败；`brand-residue.mjs` 的
allowlist 就是第 4 节的机器版本，改 allowlist 等于改验收口径。

## 6 外部依赖与风险

- **私有渠道仓** `zeokeel/channels` 的 `official/channel.json` 不在本仓：CI 打渠道镜像时仍会写入旧显示名，需要那个仓同步改；本仓只保证官方构建（无 `build/channel.json`）走新名。
- **DNS/R2**：`sanyunbuddy.sycjlht.com`、`download.sanyunbuddy.sycjlht.com` 需要先配好解析与证书，否则官网 sitemap、客户端自动更新会指向空地址。
- **GHCR**：`ghcr.io/xj4007/sanyunbuddy-server` 需要该账号有 push 权限，否则 `make image` / CI 发布失败。
- **更新链断代**：产物名随 slug 变化（`SanyunBuddy-<version>-...`），旧 R2 上的更新清单不复用，必须在新下载域重新发布一轮。
- **数据根无迁移**：已装 ZeoKeel 的用户升级后是空状态（用户已确认接受）。
- **存量服务端不是「只换镜像」**（2026-11-28 复核发现）：compose 对 `/data` 的 bind mount 从 `./data` 变成 `./sanyunbuddy-data`，部署根也从 `/opt/zeokeel` 变成 `/opt/sanyunbuddy`。旧栈直接换镜像会挂到空目录 → 生成新 `master.key` → 原 PG 凭据无法解密。升级文档必须给出四步（停栈 → `mv data sanyunbuddy-data` 并保留 `master.key` 与 PG 目录 → `docker compose config` 核对挂载 → 起栈验 `--version`/`/healthz`/管理后台登录），并明确**不提供**自动迁移；「只换镜像、刷新 compose 无影响」的旧说法全部作废。
- **门禁判据**：`check-channel-json.mjs`、`scripts/verify-ci-scripts.mjs`、`check-no-real-domains.mjs` 白名单、`check-root-guards.mjs` 的摘要都要跟着改；按 AGENTS.md §4，改判据要单独提交并更新摘要（`node scripts/check-guard-parser-integrity.mjs --print-digests`）。
- **`patches/*.patch`** 里若有产品显示名（如 `ZEOKEEL_PRODUCT_NAME ?? 'ZeoKeel Harness'` 的回落值），改完必须重跑 `check-patch-pin` / `verify-patches`。

## 7 并行写域（互不重叠）

| 写域 | 路径 | 负责 |
| --- | --- | --- |
| A 桌面 | `packages/host/desktop/**`、`integration-tests/**` | desktop 工作者 |
| B 界面壳 | `packages/host/enterprise/**`、`packages/client/**` | shell 工作者 |
| C 其它包 | `packages/host/{browser,capability-center,connectors,cron,gateway-client,host-home,host-locale,wasm-apps-host}/**`、`packages/vendor/**` | runtime 工作者 |
| D 服务端 | `server/**` | server 工作者 |
| E 官网站点+现行文档 | `site/**`、根 `README*`/`AGENTS.md`/`CONTRIBUTING*`、`docs/**`（历史目录除外） | site/docs 工作者 |
| F 品牌资源+门禁 | `brands/**`、`scripts/**`、`.github/**`、`patches/**`、根配置文件 | guards 工作者 |
