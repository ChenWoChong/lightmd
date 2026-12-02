# LightMD 设计说明

本文描述当前实现，面向维护者；运行方式和功能概览见 [README](../README.md)。

## 架构与数据流

```text
React 界面（App、components）
        ↓ 交互与状态
useKeepVault（加载、筛选、排序、保存）
        ↓
lib/tauri.ts（运行环境适配）
    ├─ 桌面端：Tauri invoke → Rust commands/vault.rs → 本地文件
    └─ 浏览器：localStorage 中的模拟工作区
```

`src/types/note.ts` 定义前端笔记、工作区和保存参数；Rust 对应模型位于 `src-tauri/src/models.rs`。Milkdown 负责富文本 Markdown 编辑，清单使用独立组件。路由使用 URL hash；主题、视图模式和上次笔记库路径保存在 WebView 的 localStorage。

## 数据组织

桌面端默认使用系统文档目录下的 `LightMD`；无法取得文档目录时使用应用数据目录。用户也可以选择已有目录。默认库根目录没有 Markdown 文件时，会创建示例笔记和默认标签；自选目录加载时不会执行示例初始化。

```text
LightMD/
├── 笔记.md
└── .lightmd/
    ├── labels.json      # 标签顺序
    └── assets/          # 图片
```

加载时递归扫描根目录及最多六层子目录，跳过隐藏项、`node_modules` 和 `target`；识别 `md`、`markdown`、`mdown`、`mkd`、`mdx` 扩展名。无法读取的文件被跳过。标签列表由 `labels.json` 和笔记中出现的标签合并得到。

每篇笔记保存为一个文件，正文是 Markdown，元数据位于文件开头的 Frontmatter：

```yaml
---
id: "note-1730000000000"
title: "示例"
color: "default"
pinned: false
archived: false
trashed: false
isChecklist: false
labels: ["工作"]
createdAt: 1730000000000
updatedAt: 1730000000000
---
笔记正文
```

`reminder`、`images` 和 `order` 按需写入；时间为 Unix 毫秒。图片路径记录在 `images` 中，图片文件放在 `.lightmd/assets/`。没有 Frontmatter 的文件也可加载；首行是 `# 标题` 时会将其解析为标题。新建笔记根据标题或正文首行生成文件名，重名时追加数字；已有笔记按原路径保存。

## 主要操作

- **启动和刷新**：优先打开上次使用的目录，失败则使用默认库；刷新会重新扫描磁盘。
- **编辑和保存**：前端组装完整笔记，通过适配层保存；桌面端序列化后直接写入文件，再更新前端状态。
- **归档和回收站**：修改笔记的 `archived` 或 `trashed` 元数据，文件仍留在原位置；永久删除和清空回收站会删除对应 Markdown 文件。删除笔记不会自动清理图片文件。
- **标签**：顺序保存在 `labels.json`；重命名或删除标签会逐个重写受影响的笔记及标签配置。
- **提醒**：当前作为笔记元数据用于展示和筛选；代码中没有系统通知调度。

浏览器预览使用 localStorage 和内置示例，不读写桌面笔记库；它适合界面开发，不能用来验证真实文件操作。

## 当前限制与维护注意事项

- Frontmatter 使用项目内的简化解析器，并非完整 YAML 实现：只识别已知字段和行内列表。保存时重新生成元数据，未知字段、注释及不支持的 YAML 结构不会保留；使用已有 Markdown 库前应备份。
- 当前没有文件监听或修改冲突检测；外部修改需手动刷新，刷新前从应用保存可能覆盖外部改动。写入使用直接覆盖，没有原子写入或内置版本恢复。
- 批量修改标签及清空回收站逐文件执行，出错时可能只完成一部分；图片也可能因笔记删除或替换而留存。
- 扫描过程中无法读取的目录或文件会被跳过；刷新结果不一定代表所有文件均已成功读取。
