# lightmd · Local Google Keep

基于 **Tauri v2 + Rust + Milkdown** 构建的本地优先（Local-first）**Google Keep 1:1 复刻版**，所有记事均以带 YAML Frontmatter 的纯文本 `.md` 文件保存在本地目录（默认 `~/Documents/LightMD`）。

## 已复刻的 Google Keep 核心特性

- **1:1 界面与路由**：
  - `64px` 顶部融合标题栏（`#label/ARTS` 视图显示标签名，`#home` 显示 Keep 标志，居中 `搜索` 框支持关键词与颜色筛选，支持网格/列表视图切换、刷新、深浅色主题切换）
  - `280px` 左侧导航栏（`记事`、`提醒`、标签列表如 `ARTS`、`修改标签`、`归档`、`回收站`，支持折叠为图标栏与 `#feefc3` 暖黄胶囊高亮）
  - `600px` 顶部「添加记事…」创建栏（支持直接新建清单、带格式记事、含图片记事；在 `#label/<name>` 视图下新建自动附带当前标签）
  - `240px` 多列瀑布流网格与 `600px` 列表视图（`已固定` / `其他` 分区）
- **交互与富文本**：
  - 卡片支持悬停多选、置顶、12 色 Material You 调色板、提醒预设、标签管理、归档/回收站（含左下角「撤销」Snackbar）、链接预览条与卡片内直接勾选清单项
  - 弹窗编辑器内嵌 **Milkdown Crepe** 所见即所得 Markdown 编辑器与 Keep 风格可折叠已完成清单编辑器
  - 所有图片保存至本地 `.lightmd/assets/`，标签顺序保存至 `.lightmd/labels.json`，每条记事保存为标准 `.md` 文件

设计、数据格式与当前限制见 [设计说明](docs/design.md)。

## 运行与构建

```bash
npm install

# 浏览器预览（内置内存/localStorage 示例数据）
npm run dev

# 启动 macOS 原生 Tauri v2 桌面端
npm run tauri:dev

# 构建 macOS .app / .dmg
npm run tauri:build
```

## 校验

```bash
npm run lint
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
```
