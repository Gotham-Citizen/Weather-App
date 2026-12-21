# 天气应用

一个使用 React 和 Vite 构建的小型天气面板。可以查看任意城市的当前天气、降雨临近预报、逐小时图表和 10 天预报。界面支持英语、西班牙语和简体中文。

[![演示](./media/demo.gif)](./media/demo.mp4)

## ▶️ 在线演示

<a href="https://gotham-citizen.github.io/Weather-App/">
  <img src="./media/demo.png" alt="天气应用演示" width="600">
</a>

点击上方图片或[这里](https://gotham-citizen.github.io/Weather-App/)试用。

## 功能

- **当前天气**：温度、体感温度、湿度、风速、空气质量、日出、日落和月相。
- **降雨临近预报**：未来两小时的降雨，每 15 分钟一根柱子。鼠标悬停可以看到雨量。
  柱高使用同一套刻度（见 `src/lib/weather.ts` 中的 `rainBarHeight`）：平方根曲线会抬高小雨量，
  使毛毛雨也能看见；刻度上限被限制在每格 1 毫米到 3 毫米之间；只要下雨就保留最小高度。
- **逐小时预报**：24 小时温度和降水概率图表，共用同一组网格线。
- **10 天预报**：紧凑列表，以及带雨量、风速、湿度、日出和日落的详情页。
- **单位**：摄氏度配毫米，或华氏度配英寸。小雨量会保留足够的小数位（0.03 毫米和 0.001 英寸）。
- **多语言**：英语、西班牙语和简体中文。根据浏览器语言自动选择，没有语言按钮。
- **隐藏演示**：在网址后加 `?nowcast=demo` 可显示覆盖四种柱子样式的示例降雨柱。
- **测试语言**：在网址后加 `?lang=en`（英语）、`?lang=es`（西班牙语）或 `?lang=zh`（中文），
  例如 `?lang=es&nowcast=demo`。不加参数时使用浏览器语言。

## 技术栈

- React 19 与 Vite 8
- 严格模式的 TypeScript，`npm run build` 会用 `tsc` 检查类型
- `styles/` 中的原生 CSS，使用间距（8 点刻度，4 像素半步）、颜色、圆角、最大宽度、断点和 z-index 变量，以及移动优先断点和统一的网格间距
- 使用 Vitest、Testing Library 和 axe-core 编写测试
- ESLint 与 React hooks 插件和 TypeScript 规则

## 数据来源

- [Open-Meteo 天气 API](https://open-meteo.com/)：天气数据
- [Open-Meteo 空气质量 API](https://open-meteo.com/en/docs/air-quality-api)：空气质量
- [Open-Meteo 地理编码 API](https://open-meteo.com/en/docs/geocoding-api)：城市搜索
- [BigDataCloud](https://www.bigdatacloud.com/)：浏览器位置的逆地理编码

不需要 API 密钥。

## 快速开始

```bash
npm install
npm run dev            # 启动开发服务器
npm run typecheck      # 用 tsc 检查类型
npm run build          # 先检查类型，再做生产构建
npm run lint           # 运行 ESLint
npm test               # 运行一次测试
npm run test:coverage  # 运行测试并输出覆盖率表
npm run test:coverage:html  # 运行测试并生成 HTML 覆盖率报告
npm run preview        # 预览生产构建
```

开发服务器会打印本地地址，通常是 http://localhost:5173/。

要检查生产构建，先运行 `npm run build`，再运行 `npm run preview`。网站会在
http://localhost:4173/Weather-App/ 打开；`/Weather-App/` 路径与 GitHub Pages 一致。

## 测试和持续集成

- 每个组件和工具函数旁边都有对应的 `*.test.tsx` 或 `*.test.ts` 文件。
- `src/App.a11y.test.tsx` 在首页、天气面板、每日详情页、错误状态和加载状态上运行 axe-core，
  并且用西班牙语（`?lang=es`）和中文（`?lang=zh`）检查天气面板和详情页，
  检查页面结构、标签和地标。它还使用 axe 的颜色计算检查主题颜色对比度，不依赖布局：
  在每个天气背景上的玻璃卡片上检查正文、次要文字、强调色、强调色上的文字、空气质量和错误提示变量。
- `src/cssTokens.test.ts` 检查 `styles/App.css` 和各个组件中用到的每个 `var(--*)` 变量
  都在 `styles/index.css` 中有定义，也包括 `App.tsx` 中使用的 `--weather-bg-*` 变量。
- `npm test` 运行一次全部测试。`npm run test:coverage` 还会输出覆盖率表。
- GitHub Actions 会在每个拉取请求上运行 `npm audit --audit-level=high`（有高危或严重漏洞时失败）、
  代码检查、类型检查、`npm run test:coverage` 和构建（`.github/workflows/ci.yml`）。推送到 `master` 时会运行同样的检查，
  然后部署到 GitHub Pages（`.github/workflows/deploy.yml`）。

## 无障碍和安全

- 有“跳到主要内容”链接、一个 `<header>` 地标、一个 `<main>` 地标，标题层级从 `h1` 到 `h2`。
- 每日预报标题和每日卡片都是真正的 `<button>` 元素，可以用键盘操作。
  图标按钮有供屏幕阅读器读取的文字标签。搜索框有一个视觉隐藏的 `<label>`，
  用 `for` 和 `id` 与输入框关联，所以占位提示消失后输入框仍然有名称。
- 加载和错误消息使用实时区域（`role="status"` 和 `role="alert"`）。
  错误消息带有深色玻璃背景、边框、圆角和内边距，所以在任何天气背景上都清楚可读。
- 逐小时图表对屏幕阅读器隐藏（`aria-hidden`）。一个视觉隐藏的表格用文字给出同样的数据：
  每小时一行，第一列是“小时”列标题，后面是温度和降水概率两列。当小时在午夜之后时，小时行还会给出日期。
- 错误提示文字在每个主题下有各自的颜色：`#ff9b9b` 是根值，深色主题和天气主题设置之前的首次渲染用它；
  浅色主题改用 `#5c0a0a` 覆盖。两个值在每个天气背景上的错误表面上都达到 4.5:1 的对比度。
  `src/App.a11y.test.tsx` 中的主题测试会检查这两个值。
- 焦点有可见的轮廓线，动画和滚动会遵循 `prefers-reduced-motion`，
  空气质量徽章的文字颜色有足够的对比度。
- `index.html` 设置了针对 API 域名的内容安全策略、`no-referrer` 策略和 `X-Content-Type-Options`。
  应用不会在浏览器中保存令牌或个人数据。
- GitHub Pages 不会发送自定义 HTTP 响应头。浏览器会忽略 meta 标签中的 `X-Content-Type-Options`，
  所以防止类型嗅探需要托管方发送真正的响应头。

## 项目结构

```
src/
  App.tsx                  应用外壳、数据请求、单位和语言状态
  App.test.tsx             应用测试
  App.a11y.test.tsx        axe 无障碍测试（页面结构、标签和地标）
  cssTokens.test.ts        检查用到的 CSS 变量都在 styles/index.css 中有定义
  main.tsx                 入口文件
  types.ts                 天气、语言和设置的类型
  components/              每个组件都有一个 .tsx 文件和一个 .test.tsx 文件
    search/                城市搜索和定位按钮
    weather/               当前天气卡片
    nowcast/               降雨临近预报柱状图
    hourly/                逐小时图表
    daily/                 10 天列表和详情页
  lib/
    weather.ts             天气代码、时间和雨量工具，以及共用的柱高刻度
  utils/
    i18n.ts                语言注册表、浏览器语言检测和 {占位符} 替换
    locales/
      en/translation.ts    英语文本
      es/translation.ts    西班牙语文本
      zh/translation.ts    简体中文文本
  test/                    测试夹具、测试设置，以及测试读取文件用的 Node 类型声明
styles/                    基础 CSS 和变量（index.css），应用和页面样式（App.css）
.github/workflows/         持续集成检查和 GitHub Pages 部署
```

## 添加或修改语言

1. 复制 `src/utils/locales/en/translation.ts` 到 `src/utils/locales/<代码>/translation.ts`。
2. 翻译每一个值。保留所有键名和每一个 `{名称}` 占位符。
3. 在 `src/utils/i18n.ts` 中导入该文件，并加入 `locales` 和 `Language` 类型。

语言由 `detectLanguage` 根据浏览器语言从 `locales` 中选择。网址参数 `?lang=<代码>` 可以覆盖它；
未知的代码会退回浏览器语言。

## 说明

- `README.md` 是本文件的英文版本。
- 应用没有后端、没有账号、没有数据库，全部在浏览器中运行。

## 许可证

MIT
