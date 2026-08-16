# 灵笺 Letterwall · Self Letter Wall

> 把灵感写成一封信，贴上墙，随时拆封回看。
> Write your inspiration as a letter, pin it to the wall, and reopen it anytime.

**创客营第三课 · 前端进阶作业** ｜ Web Coding Bootcamp Lesson 3 · Frontend Advanced Assignment

---

## ✨ 项目简介 · About

「灵笺 Letterwall」是一个**纯前端、零依赖、零构建**的个人灵感存档库。它把「记灵感」这件小事，重新设计成一件有仪式感的事：**提笔写信 → 贴上灵感墙 → 拆封回看**。信笺以「自由散落」的方式贴在墙上，鼠标划过即放大高亮，随时可增删改查、搜索、分类筛选、置顶收藏。

Letterwall is a **pure-frontend, zero-dependency, zero-build** personal inspiration archive. It reimagines "jotting down an idea" as a small ritual: *write a letter → pin it to the wall → reopen it*. Letters scatter freely across the wall, enlarge and highlight on hover, and support full CRUD, search, category filtering, pinning and starring.

## 🎯 功能特性 · Features

| 功能 Feature | 说明 Description |
|---|---|
| 卡片增删改查 CRUD | 新建 / 编辑 / 删除（软删除进回收站），本地持久化 Create / edit / delete (soft-delete to trash), persisted locally |
| 自由散落布局 Scatter layout | 信笺随机偏移 + 旋转、轻微重叠，hover 放大高亮 Cards scatter with slight overlap & rotation; enlarge + highlight on hover |
| 分类筛选 Category | 文学 / 设计 / 艺术 / 生活 四大类，侧边栏一键遴选 Literature / Design / Art / Life, one-click filter in sidebar |
| 标签系统 Tags | 火漆印章标签，可筛选、写信时可点选历史标签 Wax-seal tags, filterable, reusable when composing |
| 实时搜索 Search | 标题 / 正文 / 标签命中高亮 Title / content / tag matching with highlight |
| 双主题 Theme | 暗色「墨夜」+ 亮色「信纸」，可跟随系统 Dark "Ink Night" + Light "Paper", follows system |
| 导入导出 Import/Export | JSON 备份与迁移 JSON backup & migration |
| 动效治理 Motion | 三档开关 + 移动端自动降级 + 尊重系统偏好 3-level toggle + mobile auto-reduce + respects system preference |
| 更多 More | 置顶/收藏、今日灵感随机回顾、统计面板、键盘快捷键、回收站 Pin/star, random recall, stats, keyboard shortcuts, trash |

## 🚀 快速开始 · Getting Started

无需安装、无需构建，**双击 `index.html` 即可在浏览器中运行**。数据保存在浏览器 `localStorage`。

No install, no build — **just double-click `index.html`**. Data is stored in the browser's `localStorage`.

> 首次打开会自动载入 10 封示例信笺（文学 5 + 建筑 5）作为展示模板。
> On first launch, 10 sample letters (5 literature + 5 architecture) are preloaded as demo content.

## 🛠 技术栈 · Tech Stack

- **HTML** — 语义化内容骨架 Semantic content skeleton
- **CSS** — Design Token 固化的视觉系统（玻璃拟态 2.0）Design Token-driven visual system (Glassmorphism 2.0)
- **JavaScript** — 单一数据源 + 全量重绘架构（无框架、无构建）Single-source-of-truth + full re-render (no framework, no build)
- **localStorage** — 本地持久化 Local persistence

## 📁 目录结构 · Project Structure

```
Self-Letter-Wall/
├── README.md
├── LICENSE
├── index.html                       # 结构 Structure
├── style.css                        # 视觉 Visuals
├── app.js                           # 逻辑 Logic
├── 示例信笺-文学建筑.json             # 示例数据 Demo data (importable)
├── 灵感卡片墙-产品设计文档.md          # 产品设计文档 Product design doc
├── 灵感卡片墙-开发BUG记录.md           # 开发 BUG 记录 Bug log
└── 灵感卡片墙-设计资产沉淀.md          # 设计资产沉淀 Design assets
```

## 🎨 设计理念 · Design Philosophy

- **Prop-First** — 所有可调项集中在 `CONFIG`，改配置即可定制
- **Design Token 固化** — 把「高级、文艺」翻译成可执行的 CSS 变量，杜绝魔法数值
- **单一数据源 + 全量重绘** — 一个架构决策根除「状态残留 / 冷启动 / 编辑跳转」三类 bug
- **动效克制** — Less Is More，移动端自动降级
- **负向清单** — 明确「不要 AI 味、不要阴影堆砌」，用边界约束审美

## 📚 作业背景 · Course Context

本项目是「创客营第三课：前端进阶 · 协同开发与 UI 优化技巧」的作业，遵循「先对齐、再生成」的流程，完整交付三部分：

1. **产品** — 可运行的灵感卡片墙
2. **BUG 记录** — 12 个问题的现象 / 根因 / 修复 / 产品意图
3. **设计资产沉淀** — Design Token + 8 个可复用代码片段

This project follows the "align first, then generate" workflow and delivers: (1) the product, (2) a bug log, (3) a design-asset collection.

## 📄 License

MIT — 代码自由使用、修改与分发。 Free to use, modify, and distribute.
