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
- `styles/` 中的原生 CSS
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
npm run dev        # 启动开发服务器
npm run typecheck  # 用 tsc 检查类型
npm run build      # 先检查类型，再做生产构建
npm run lint       # 运行 ESLint
npm run preview    # 预览生产构建
```

开发服务器会打印本地地址，通常是 http://localhost:5173/。

要检查生产构建，先运行 `npm run build`，再运行 `npm run preview`。网站会在
http://localhost:4173/Weather-App/ 打开；`/Weather-App/` 路径与 GitHub Pages 一致。

## 项目结构

```
src/
  App.tsx                  应用外壳、数据请求、单位和语言状态
  main.tsx                 入口文件
  types.ts                 天气、语言和设置的类型
  components/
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
styles/                    应用和基础 CSS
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
