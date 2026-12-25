# 宗门掌门模拟器

接任青岚宗掌门，在十年内修复山门、培养弟子、应对仙盟重审。经营决策同时改变掌门寿元、宗门预计存续时间、财库、战力、声望和弟子人心。首局依次体验主要事件，之后的重开路线会引入随机和条件事件。

## 本地体验

运行下方命令生成试玩页后，可以直接打开 `dist/card.html` 体验卡面，点选流派后继续。`dist/index.html` 是完整游戏，包含宗门经营、资源告急时的最后抉择、主动结算、结局图鉴及遗物。两个页面均可用浏览器离线打开，存档保存在浏览器当前设备中。

构建和验证需要 Node.js 与 npm。

```powershell
npm ci
npm run build
npm run check
```

## 抖音兴趣卡适配

`interest-card/` 提供抖音平台模板的卡面和落地页源。卡面支持点选流派和即时回显属性变化。落地页使用同一套剧本、状态规则和结局定义，并用抖音设备存储和平台分享组件承接图鉴与分享。分享只携带公开的结局编号，访问别人分享的结局不会增加自己的图鉴收集进度。

以下命令生成 `build/interest-card-overlay` 本地适配目录。

```powershell
node scripts/prepare-interest-card.mjs
```

抖音账号完成授权后，使用官方 CLI 创建并拉取全新的空白兴趣卡工程。确认模板为自定义卡且使用无业务服务端模式后，在本项目运行以下命令，并传入刚拉下的模板目录。

```powershell
node scripts/prepare-interest-card.mjs --apply '<新抖音兴趣卡工程的绝对路径>'
```

同步脚本写入两端业务源、共享游戏逻辑、设计说明及宿主标题和按钮文案，并保留平台已经生成的工程身份、路由、构建脚本和素材。卡面点击后可携带流派进入对应生涯。使用未带参数的入口时，落地页进入山门首页。已存在进行中的存档时，玩家可以选择继续原局或另开。

正式发布所需的账号关联、AppID、落地页链接、信息流背景图和宿主配乐由抖音项目配置。可以将 `assets/sect.webp` 作为可选落地页主图提交平台转存，再把平台返回的素材地址设为 `QINGLAN_CARD_HERO_URL` 后运行适配脚本。

同步后执行 `interest-card-cli verify --full --json` 与 `interest-card-cli preview --json`，在抖音客户端核对首次进卡、流派传参、进度恢复和分享。送审前使用 `interest-card-cli precheck --json` 检查当前版本与作品材料。[抖音兴趣卡产品说明](https://developer.open-douyin.com/forum/share/post/6b0ceac84a08e2f447d2a5f0) · [抖音兴趣卡 CLI 官方安装指南](https://lf3-static.bytednsdoc.com/obj/eden-cn/nuptubqnuhbo/interest-card-cli-installation-guide.md)
