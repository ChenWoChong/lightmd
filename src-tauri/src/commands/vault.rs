use std::cmp::Ordering;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use tauri::{AppHandle, Manager};

use crate::models::{FileNode, NoteDocument};

const WELCOME_CONTENT: &str = r#"# Welcome to lightmd

A minimal, local-first macOS Markdown notes app built with **Tauri v2**, **Rust**, and **Milkdown**.

## Quick Start

- Type `/` anywhere on a new line to open the Milkdown slash command menu
- Select text to format with the floating toolbar
- Changes auto-save locally to plain `.md` files (or press `⌘S` anytime)
- Use `⌘N` to create a new note or click the folder button in the sidebar to open any local vault

## Features Ready to Extend

- [x] Native macOS overlay titlebar
- [x] Rust-powered local vault scanning & file I/O
- [x] Milkdown Crepe WYSIWYG Markdown editor
- [ ] Full-text search / backlinks / SQLite index (Rust)

```rust
fn main() {
    println!("Hello from lightmd + Tauri v2!");
}
```
"#;

const IGNORED_DIRS: &[&str] = &["node_modules", "target", ".git", ".obsidian", ".trash"];
const MARKDOWN_EXTS: &[&str] = &["md", "markdown", "mdown", "mkd", "mdx"];

fn is_markdown_file(path: &Path) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| MARKDOWN_EXTS.contains(&ext.to_ascii_lowercase().as_str()))
        .unwrap_or(false)
}

fn is_hidden_name(name: &str) -> bool {
    name.starts_with('.') || IGNORED_DIRS.contains(&name)
}

fn modified_millis(path: &Path) -> u64 {
    fs::metadata(path)
        .and_then(|meta| meta.modified())
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or(0)
}

fn sanitize_note_name(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("文件名不能为空".to_string());
    }
    if trimmed.contains('/') || trimmed.contains('\\') || trimmed == "." || trimmed == ".." {
        return Err("文件名不能包含路径分隔符".to_string());
    }
    if is_markdown_file(Path::new(trimmed)) {
        Ok(trimmed.to_string())
    } else {
        Ok(format!("{trimmed}.md"))
    }
}

fn scan_directory(dir: &Path, depth: usize) -> Result<Vec<FileNode>, String> {
    if depth > 12 {
        return Ok(Vec::new());
    }

    let entries = fs::read_dir(dir).map_err(|e| format!("无法读取目录 {}: {e}", dir.display()))?;
    let mut nodes = Vec::new();

    for entry in entries.flatten() {
        let path = entry.path();
        let Some(name) = path.file_name().and_then(|n| n.to_str()).map(String::from) else {
            continue;
        };

        if is_hidden_name(&name) {
            continue;
        }

        let Ok(file_type) = entry.file_type() else {
            continue;
        };

        if file_type.is_dir() {
            let children = scan_directory(&path, depth + 1).unwrap_or_default();
            nodes.push(FileNode {
                name,
                path: path.to_string_lossy().into_owned(),
                is_dir: true,
                children: Some(children),
            });
        } else if file_type.is_file() && is_markdown_file(&path) {
            nodes.push(FileNode {
                name,
                path: path.to_string_lossy().into_owned(),
                is_dir: false,
                children: None,
            });
        }
    }

    nodes.sort_by(|a, b| match (a.is_dir, b.is_dir) {
        (true, false) => Ordering::Less,
        (false, true) => Ordering::Greater,
        _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
    });

    Ok(nodes)
}

fn build_note_document(path: &Path, content: String) -> NoteDocument {
    let name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("Untitled.md")
        .to_string();

    NoteDocument {
        name,
        path: path.to_string_lossy().into_owned(),
        content,
        modified_at: modified_millis(path),
    }
}

#[tauri::command]
pub fn get_default_vault(app: AppHandle) -> Result<String, String> {
    let base_dir = app
        .path()
        .document_dir()
        .or_else(|_| app.path().app_data_dir())
        .map_err(|e| format!("无法定位默认笔记目录: {e}"))?;

    let vault_dir = base_dir.join("LightMD");
    fs::create_dir_all(&vault_dir)
        .map_err(|e| format!("无法创建默认笔记目录 {}: {e}", vault_dir.display()))?;

    let is_empty = fs::read_dir(&vault_dir)
        .map(|mut entries| entries.next().is_none())
        .unwrap_or(false);

    if is_empty {
        let welcome_path = vault_dir.join("Welcome.md");
        fs::write(&welcome_path, WELCOME_CONTENT)
            .map_err(|e| format!("无法创建示例笔记: {e}"))?;
    }

    Ok(vault_dir.to_string_lossy().into_owned())
}

#[tauri::command]
pub fn read_vault_tree(root_path: String) -> Result<Vec<FileNode>, String> {
    let root = PathBuf::from(&root_path);
    if !root.is_dir() {
        return Err(format!("目录不存在: {root_path}"));
    }
    scan_directory(&root, 0)
}

#[tauri::command]
pub fn read_note(path: String) -> Result<NoteDocument, String> {
    let file_path = PathBuf::from(&path);
    let content = fs::read_to_string(&file_path)
        .map_err(|e| format!("无法读取笔记 {}: {e}", file_path.display()))?;
    Ok(build_note_document(&file_path, content))
}

#[tauri::command]
pub fn write_note(path: String, content: String) -> Result<NoteDocument, String> {
    let file_path = PathBuf::from(&path);
    if let Some(parent) = file_path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("无法创建父目录 {}: {e}", parent.display()))?;
    }
    fs::write(&file_path, &content)
        .map_err(|e| format!("无法写入笔记 {}: {e}", file_path.display()))?;
    Ok(build_note_document(&file_path, content))
}

#[tauri::command]
pub fn create_note(dir_path: String, file_name: String) -> Result<NoteDocument, String> {
    let dir = PathBuf::from(&dir_path);
    if !dir.is_dir() {
        return Err(format!("目标目录不存在: {dir_path}"));
    }

    let safe_name = sanitize_note_name(&file_name)?;
    let stem = Path::new(&safe_name)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("Untitled")
        .to_string();

    let mut target = dir.join(&safe_name);
    let mut counter = 2usize;
    while target.exists() {
        target = dir.join(format!("{stem} {counter}.md"));
        counter += 1;
    }

    let title = target
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or(&stem);
    let initial_content = format!("# {title}\n\n");

    fs::write(&target, &initial_content)
        .map_err(|e| format!("无法创建笔记 {}: {e}", target.display()))?;

    Ok(build_note_document(&target, initial_content))
}

#[tauri::command]
pub fn rename_note(old_path: String, new_name: String) -> Result<NoteDocument, String> {
    let source = PathBuf::from(&old_path);
    if !source.is_file() {
        return Err(format!("笔记不存在: {old_path}"));
    }

    let parent = source
        .parent()
        .ok_or_else(|| "无法解析笔记所在目录".to_string())?;
    let safe_name = sanitize_note_name(&new_name)?;
    let target = parent.join(safe_name);

    if target == source {
        return read_note(old_path);
    }
    if target.exists() {
        return Err(format!("目标文件已存在: {}", target.display()));
    }

    fs::rename(&source, &target).map_err(|e| format!("重命名失败: {e}"))?;
    let content = fs::read_to_string(&target).map_err(|e| format!("读取重命名后的笔记失败: {e}"))?;
    Ok(build_note_document(&target, content))
}

#[tauri::command]
pub fn delete_note(path: String) -> Result<(), String> {
    let target = PathBuf::from(&path);
    if !target.is_file() {
        return Err(format!("笔记不存在: {path}"));
    }
    fs::remove_file(&target).map_err(|e| format!("删除笔记失败: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sanitizes_note_names() {
        assert_eq!(sanitize_note_name("Daily Note").unwrap(), "Daily Note.md");
        assert_eq!(sanitize_note_name("README.md").unwrap(), "README.md");
        assert!(sanitize_note_name("   ").is_err());
        assert!(sanitize_note_name("../escape").is_err());
    }
}
