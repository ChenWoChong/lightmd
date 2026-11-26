# lightmd

基于 **Tauri v2 + Rust + Milkdown** 的 macOS 本地优先（Local-first）Markdown 笔记软件极简原型框架。

## 架构概览

| 层级 | 技术选型 | 职责 |
| --- | --- | --- |
| 桌面容器 | Tauri v2 (`titleBarStyle: Overlay`) | macOS 原生窗口、红绿灯标题栏融合、轻量打包 |
| 本地核心 | Rust (`src-tauri/src/`) | 笔记库目录扫描、`.md` 文件读写 / 新建 / 重命名 / 删除、默认笔记库初始化 |
| 编辑器 | Milkdown Crepe (`@milkdown/crepe`) | 所见即所得 Markdown 编辑、`/` 斜杠命令、浮动格式栏、GFM 语法 |
| 前端壳层 | React 19 + TypeScript + Vite | 笔记库侧边栏、实时筛选、自动保存、浅色 / 深色主题 |

## 目录结构

```text
.
├── src/                        # React + Milkdown 前端
│   ├── components/
│   │   ├── FileTree.tsx        # 递归目录树
│   │   ├── MilkdownEditor.tsx  # Milkdown Crepe 编辑器封装
│   │   ├── Sidebar.tsx         # 笔记库切换、搜索筛选与新建
│   │   └── Titlebar.tsx        # macOS 融合标题栏、双击重命名与保存状态
│   ├── hooks/
│   │   └── useVault.ts         # 笔记库状态与防抖自动保存
│   ├── lib/
│   │   └── tauri.ts            # 类型化 Tauri IPC 桥接（含浏览器预览降级）
│   ├── styles/app.css          # macOS 风格样式与 Milkdown 主题变量
│   └── types/note.ts           # 前后端共享数据类型
└── src-tauri/                  # Tauri v2 + Rust 后端
    ├── capabilities/default.json
    ├── icons/
    ├── src/
    │   ├── commands/vault.rs   # 本地笔记库 Rust Commands
    │   ├── models.rs           # FileNode / NoteDocument 模型
    │   ├── lib.rs              # Tauri Builder 与命令注册
    │   └── main.rs
    ├── Cargo.toml
    └── tauri.conf.json
```

## 快速开始

### 环境要求

- macOS 12+
- Node.js 20+
- Rust (`rustc` / `cargo`) 与 Xcode Command Line Tools

### 开发运行

```bash
npm install

# 启动 Tauri v2 macOS 桌面开发模式
npm run tauri:dev
```

也可以单独启动前端在浏览器中预览 UI（自动降级为内存示例笔记）：

```bash
npm run dev
```

### 构建 macOS 应用

```bash
npm run tauri:build
```

产物位于 `src-tauri/target/release/bundle/`（`.app` / `.dmg`）。

## 快捷键

- `⌘ S`：立即保存当前笔记（编辑后也会自动保存）
- `⌘ N`：在当前笔记库新建笔记
- `⌘ \`：展开 / 收起左侧边栏
- 双击顶部标题：重命名当前笔记
