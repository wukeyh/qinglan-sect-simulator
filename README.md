# 宗门掌门模拟器

从 36 岁接任青岚宗掌门。一生一局，十年后接受仙盟重审，通过后可继续执掌。修行、宗务、门人和游历共八项行动，影响寿元、香火、财库、战力、声望和弟子人心。经营满三次主行动后可以主动封卷。指定首徒可继续经营，正式交印会结束本局。

每一世独立计算。再来一局重新选派，境界、门人、灵石、债契与盟约全部重置。宗门志保留已收录的结局、首次档案、最近简报与纪录。旧版进行中的存档可以按十年制完成。

## 本地体验

运行下方命令后，可以用浏览器离线打开三个独立页面。

- `dist/showcase.html` 分屏试玩。十一个章节从真实路线选取存档，示例使用内存存储，切换章节会复位。
- `dist/card.html` 模拟信息流选派，可跳转到同目录的完整游戏。
- `dist/index.html` 完整游戏。存档保存在本机浏览器，运行中离开不会消耗时间。多个页面交替操作时，旧页面会在下次保存前检查进度变化，发现冲突会载入较新的存档并提示。遇到破损存档时，仍可查看能读取的记录，当前页面不会覆盖原档。通过网页地址分享只传递结局编号，本地文件分享使用文字。

进入「门人」或「掌门手札」可翻阅在宗与旧人小传。七名初始门人均可指点，三次亲授并满足个人条件后可立首徒。离宗、出师或寿尽后保留在“旧人”中。正在进行的旧版终身局只补足原来未署名的人数，补录从当前执掌年起算。已封卷记录不回填。详见 [立绘与角色规则](docs/门人立绘.md)。

`npm run check` 包含旧版兼容、1 万局随机经营、跨年时序、存档冲突与损坏保护，以及读档后逐步回放全部结局。另可运行 `npm run check:long`，从开局和中后期存档分支模拟 1,350 局，核对跨年、门人、传位、纪事顺序和读档。单独运行 `node scripts/ending-routes.mjs` 可复核 53 个事件和 36 个结局的可达性。

页面标题使用随包分发的马善政楷书字体子集，授权见 `assets/OFL.txt`。

构建和验证需要 Node.js 与 npm。

```powershell
npm ci
npm run size
npm run check
```

## 抖音兴趣卡适配

`interest-card/` 提供原生信息流卡面和落地页源代码。卡面按 343 × 300、370 × 442、398 × 481 三档布局，点选流派后显示两项属性变化。落地页与本地试玩共用一生一局规则、剧本、结局与存档迁移逻辑。两端存档分别保存在当前设备的浏览器和抖音中。分享只携带公开的结局编号，收到分享不会增加个人图鉴进度。

以下命令生成 `build/interest-card-overlay` 本地适配目录。

```powershell
node scripts/prepare-interest-card.mjs
```

抖音账号完成授权后，使用官方 CLI 创建并拉取全新的空白兴趣卡工程。确认模板为自定义卡且使用无业务服务端模式后，在本项目运行以下命令，并传入刚拉下的模板目录。

```powershell
node scripts/prepare-interest-card.mjs --apply '<新抖音兴趣卡工程的绝对路径>'
```

同步脚本写入卡面和落地页、共享规则与旧版引擎、设计说明及宿主文案，保留模板的工程身份、路由和构建脚本。带流派入口直达第一幕，重复打开同一入口时恢复进度。宿主通用入口进入山门首页。已有生涯时可继续原局，另开需二次确认。存量十年制存档仍可按原规则完成，重开后只保留图鉴和纪录。

账号关联、AppID、落地页链接和信息流外层背景图由抖音项目配置。要在原生卡面与落地页使用完整插画，先将下表素材转存到平台，再把平台返回的 HTTPS 地址设为对应环境变量，重新运行适配脚本。未配置时自动使用渐变底和篆印。

正式抖音工程还需要设置 `QINGLAN_CARD_APP_ID`，它会写入卡面的小程序预加载配置。未设置时保留 `YOUR_DOUYIN_APP_ID` 占位文本，适合本地构建和模拟测试。正式导入前必须替换为平台分配的落地页 AppID。

| 工程素材 | 环境变量 | 用途 |
| --- | --- | --- |
| `assets/compact/sect.webp` | `QINGLAN_CARD_HERO_URL` | 卡面山门与落地页页头 |
| `assets/compact/choices.webp` | `QINGLAN_CARD_CHOICES_URL` | 卡面专用三派横图 |
| `assets/compact/sun.webp` | `QINGLAN_CARD_SUN_URL` | 山门首页竖幅远景 |
| `assets/compact/sheet.webp` | `QINGLAN_CARD_SHEET_URL` | 落地页流派与剧情人物 |
| `assets/compact/icons.webp` | `QINGLAN_CARD_ICONS_URL` | 宗务、场景和手札图标 |
| `assets/compact/young.webp` | `QINGLAN_CARD_YOUNG_URL` | 十二名普通门人青年像 |
| `assets/compact/elder.webp` | `QINGLAN_CARD_ELDER_URL` | 对应的暮年像 |
| `assets/compact/master.webp` | `QINGLAN_CARD_MASTER_URL` | 掌门三阶段和剧情门人暮年像 |

完整配置时，信息流卡内只引用 HERO 和 CHOICES。为兼容原配置，缺少 HERO 时回退到 SUN，缺少 CHOICES 时回退到 SHEET，体积会随之变化。两者都缺失时使用渐变或篆印。落地页的字体沿用系统字库，适配脚本在模板的 `src/app.css` 中导入页面样式，使用模板自带的 Tailwind 字号。

同步后执行 `interest-card-cli verify --full --json` 与 `interest-card-cli preview --json`，在抖音客户端核对首次进卡、流派传参、进度恢复和分享。送审前使用 `interest-card-cli precheck --json` 检查当前版本与作品材料。[抖音兴趣卡产品说明](https://developer.open-douyin.com/forum/share/post/6b0ceac84a08e2f447d2a5f0) · [抖音兴趣卡 CLI 官方安装指南](https://lf3-static.bytednsdoc.com/obj/eden-cn/nuptubqnuhbo/interest-card-cli-installation-guide.md)

## 体积复核

`npm run size` 重新构建三个 H5 页面并生成 `dist/size.json`。它会核实卡面只内嵌两张图和小标题字库，并检查项目预算（独立 H5 卡面 125 KB，两图共 80 KB）。若本地备选图超过 100,000 字节，会提示复核。[抖音 CLI 图片优化说明](https://unpkg.com/@open-dy/interest-card-cli@0.1.24/card-skills/douyin-interest-card-optimize/references/images/oversized-images.md) 将此数值用于单图复核，宿主外层背景单独处理。这些数值均不代表平台整包上限。

已有原生构建时，可用以下命令同时统计 `opencard/dist` 和 `dist-tt`。第二个路径可选，指向包含 `opencard.zip` 和 `microapp.zip` 的目录。

```powershell
node scripts/size.mjs '<已编译的兴趣卡工程>' '<压缩包目录>'
```

构建文件、包含调试映射的 ZIP、远端图片和 H5 离线试玩分别列出。发布前还需核对实际素材地址的响应体积、宿主外层背景、平台产物与真机冷启动。详见 [本轮本地测量](docs/包体复核.md)。
