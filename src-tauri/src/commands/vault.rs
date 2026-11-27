use std::cmp::Ordering;
use std::collections::BTreeSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use tauri::{AppHandle, Manager};

use crate::models::{KeepNote, KeepWorkspace, SaveNotePayload};

const META_DIR: &str = ".lightmd";
const LABELS_FILE: &str = "labels.json";
const ASSETS_DIR: &str = "assets";
const MARKDOWN_EXTS: &[&str] = &["md", "markdown", "mdown", "mkd", "mdx"];

const DEFAULT_LABELS: &[&str] = &[
    "ARTS",
    "GoodArticle",
    "Life",
    "NOTES",
    "TODO LIST",
    "TOOLS",
    "Women",
    "Work",
    "英语",
];

struct SeedSpec<'a> {
    file_name: &'a str,
    title: &'a str,
    color: &'a str,
    pinned: bool,
    archived: bool,
    is_checklist: bool,
    labels: &'a [&'a str],
    content: &'a str,
}

const SEED_NOTES: &[SeedSpec<'_>] = &[
    SeedSpec {
        file_name: "savideo-summary.md",
        title: "Savideo Summary",
        color: "sage",
        pinned: true,
        archived: false,
        is_checklist: true,
        labels: &["ARTS"],
        content: "- [ ] 面向对象，面向对象的思想写代码\n- [ ] 如何实现进程池：https://github.com/robfig/cron\n- [ ] 从别人的代码中学习\n- [ ] 查找少儿编程软件",
    },
    SeedSpec {
        file_name: "git-mybranch1-notes.md",
        title: "",
        color: "default",
        pinned: false,
        archived: false,
        is_checklist: false,
        labels: &["ARTS", "NOTES"],
        content: "https://www.zhihu.com/question/20019419\n\n我要把本地分支 mybranch1 与远程仓库 origin 里的分支 mybranch1 建立关联。\n\n（如果使用下列途径 1 的话，首先，你要切换到 mybranch1 分支上 `git checkout mybranch1`）\n\n两个途径：\n1. `git push -u origin mybranch1`\n2. `git branch --set-upstream-to=origin/mybranch1 mybranch1`\n\n这两种方式都可以达到目的。但是 1 方法更通用，因为你的远程库有可能并没有 mybranch1 分支，这种情况下你用 2 方法就不可行，连目标分支都不存在，怎么进行关联呢？",
    },
    SeedSpec {
        file_name: "golang-reading-list.md",
        title: "",
        color: "default",
        pinned: false,
        archived: false,
        is_checklist: true,
        labels: &["ARTS", "GoodArticle"],
        content: "- [ ] 整理本地知识库索引方案\n- [x] https://studygolang.com/articles/14666\n- [x] http://shouce.jb51.net/gopl-zh/index.html\n- [x] https://blog.gojekengineering.com/grab-a-slice-on-the-go-c606344186c1",
    },
    SeedSpec {
        file_name: "tcp-three-way-handshake.md",
        title: "三次握手：请求->响应->确认 四次挥手：请求->响应->准备完毕->确认",
        color: "blossom",
        pinned: false,
        archived: false,
        is_checklist: false,
        labels: &["ARTS", "NOTES"],
        content: "https://hit-alibaba.github.io/interview/basic/network/TCP.html\n\n所谓三次握手（Three-way Handshake），是指建立一个 TCP 连接时，需要客户端和服务器总共发送 3 个包。",
    },
    SeedSpec {
        file_name: "rpc-notes.md",
        title: "RPC 远程过程调用笔记",
        color: "fog",
        pinned: false,
        archived: false,
        is_checklist: false,
        labels: &["ARTS"],
        content: "RPC 是指远程过程调用，也就是说两台服务器 A、B，一个应用部署在 A 服务器上，想要调用 B 服务器上应用提供的函数/方法，由于不在一个内存空间，不能直接调用，需要通过网络来表达调用的语义和传达调用的数据。\n\n首先，要解决通讯的问题，主要是通过在客户端和服务器之间建立 TCP 连接，远程过程调用的所有交换的数据都在这个连接里传输。",
    },
    SeedSpec {
        file_name: "lightmd-keep-welcome.md",
        title: "本地版 Google Keep 指南",
        color: "sand",
        pinned: true,
        archived: false,
        is_checklist: true,
        labels: &["NOTES", "TODO LIST"],
        content: "- [x] 1:1 复刻 Google Keep 界面与交互\n- [x] 每条记事保存为本地纯文本 .md 文件\n- [x] 支持 Milkdown 所见即所得 Markdown 编辑\n- [ ] 试试点击右上角视图切换、调色板与快捷键 ⌘K",
    },
];

fn now_millis() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn modified_millis(path: &Path) -> u64 {
    fs::metadata(path)
        .and_then(|meta| meta.modified())
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or_else(now_millis)
}

fn is_markdown_file(path: &Path) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| MARKDOWN_EXTS.contains(&ext.to_ascii_lowercase().as_str()))
        .unwrap_or(false)
}

fn yaml_escape(value: &str) -> String {
    let escaped = value
        .replace('\\', "\\\\")
        .replace('"', "\\\"")
        .replace('\n', "\\n");
    format!("\"{escaped}\"")
}

fn yaml_unescape(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.starts_with('"') && trimmed.ends_with('"') && trimmed.len() >= 2 {
        let inner = &trimmed[1..trimmed.len() - 1];
        let mut out = String::with_capacity(inner.len());
        let mut chars = inner.chars();
        while let Some(ch) = chars.next() {
            if ch == '\\' {
                match chars.next() {
                    Some('n') => out.push('\n'),
                    Some('"') => out.push('"'),
                    Some('\\') => out.push('\\'),
                    Some(other) => {
                        out.push('\\');
                        out.push(other);
                    }
                    None => out.push('\\'),
                }
            } else {
                out.push(ch);
            }
        }
        out
    } else if trimmed.starts_with('\'') && trimmed.ends_with('\'') && trimmed.len() >= 2 {
        trimmed[1..trimmed.len() - 1].replace("''", "'")
    } else {
        trimmed.to_string()
    }
}

fn parse_inline_list(raw: &str) -> Vec<String> {
    let trimmed = raw.trim();
    if !(trimmed.starts_with('[') && trimmed.ends_with(']')) {
        return Vec::new();
    }
    let inner = trimmed[1..trimmed.len() - 1].trim();
    if inner.is_empty() {
        return Vec::new();
    }

    let mut items = Vec::new();
    let mut current = String::new();
    let mut in_quotes = false;
    let mut quote_char = '"';
    let mut escaped = false;

    for ch in inner.chars() {
        if escaped {
            current.push('\\');
            current.push(ch);
            escaped = false;
            continue;
        }
        if ch == '\\' && in_quotes {
            escaped = true;
            continue;
        }
        if (ch == '"' || ch == '\'') && (!in_quotes || ch == quote_char) {
            in_quotes = !in_quotes;
            quote_char = ch;
            current.push(ch);
            continue;
        }
        if ch == ',' && !in_quotes {
            let val = yaml_unescape(&current);
            if !val.is_empty() {
                items.push(val);
            }
            current.clear();
            continue;
        }
        current.push(ch);
    }

    let tail = yaml_unescape(&current);
    if !tail.is_empty() {
        items.push(tail);
    }

    items
}

pub fn serialize_note_markdown(note: &KeepNote) -> String {
    let mut out = String::from("---\n");
    out.push_str(&format!("id: {}\n", yaml_escape(&note.id)));
    out.push_str(&format!("title: {}\n", yaml_escape(&note.title)));
    out.push_str(&format!("color: {}\n", yaml_escape(&note.color)));
    out.push_str(&format!("pinned: {}\n", note.pinned));
    out.push_str(&format!("archived: {}\n", note.archived));
    out.push_str(&format!("trashed: {}\n", note.trashed));
    out.push_str(&format!("isChecklist: {}\n", note.is_checklist));

    let labels_serialized: Vec<String> = note.labels.iter().map(|l| yaml_escape(l)).collect();
    out.push_str(&format!("labels: [{}]\n", labels_serialized.join(", ")));

    if let Some(reminder) = &note.reminder {
        if !reminder.trim().is_empty() {
            out.push_str(&format!("reminder: {}\n", yaml_escape(reminder)));
        }
    }

    if !note.images.is_empty() {
        let images_serialized: Vec<String> = note.images.iter().map(|i| yaml_escape(i)).collect();
        out.push_str(&format!("images: [{}]\n", images_serialized.join(", ")));
    }

    if let Some(order) = note.order {
        out.push_str(&format!("order: {order}\n"));
    }

    out.push_str(&format!("createdAt: {}\n", note.created_at));
    out.push_str(&format!("updatedAt: {}\n", note.updated_at));
    out.push_str("---\n");
    if !note.content.is_empty() {
        out.push_str(&note.content);
        if !note.content.ends_with('\n') {
            out.push('\n');
        }
    }
    out
}

pub fn parse_note_markdown(path: &Path, raw: &str) -> KeepNote {
    let file_name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("note.md")
        .to_string();
    let stem = path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("note")
        .to_string();

    let fallback_time = modified_millis(path);
    let mut note = KeepNote {
        id: stem.clone(),
        path: path.to_string_lossy().into_owned(),
        file_name,
        title: String::new(),
        content: raw.to_string(),
        color: "default".to_string(),
        pinned: false,
        archived: false,
        trashed: false,
        is_checklist: false,
        labels: Vec::new(),
        reminder: None,
        images: Vec::new(),
        order: None,
        created_at: fallback_time,
        updated_at: fallback_time,
    };

    let normalized = raw.replace("\r\n", "\n");
    if let Some(after_start) = normalized.strip_prefix("---\n") {
        if let Some(end_idx) = after_start.find("\n---\n") {
            let frontmatter = &after_start[..end_idx];
            let body = &after_start[end_idx + 5..];
            parse_frontmatter_lines(frontmatter, &mut note);
            note.content = body.trim_end_matches('\n').to_string();
            return note;
        } else if let Some(frontmatter) = after_start.strip_suffix("\n---") {
            parse_frontmatter_lines(frontmatter, &mut note);
            note.content = String::new();
            return note;
        }
    }

    // Plain markdown without frontmatter: infer title from first heading if present
    let mut lines = normalized.lines();
    if let Some(first_line) = lines.next() {
        if let Some(heading) = first_line.strip_prefix("# ") {
            note.title = heading.trim().to_string();
            note.content = lines.collect::<Vec<_>>().join("\n").trim_start_matches('\n').to_string();
        }
    }
    note
}

fn parse_frontmatter_lines(frontmatter: &str, note: &mut KeepNote) {
    for line in frontmatter.lines() {
        let Some((key, val)) = line.split_once(':') else {
            continue;
        };
        let key = key.trim();
        let val = val.trim();
        match key {
            "id" => {
                let parsed = yaml_unescape(val);
                if !parsed.is_empty() {
                    note.id = parsed;
                }
            }
            "title" => note.title = yaml_unescape(val),
            "color" => {
                let c = yaml_unescape(val);
                if !c.is_empty() {
                    note.color = c;
                }
            }
            "pinned" => note.pinned = val == "true",
            "archived" => note.archived = val == "true",
            "trashed" => note.trashed = val == "true",
            "isChecklist" | "is_checklist" => note.is_checklist = val == "true",
            "labels" => note.labels = parse_inline_list(val),
            "reminder" => {
                let r = yaml_unescape(val);
                note.reminder = if r.is_empty() { None } else { Some(r) };
            }
            "images" => note.images = parse_inline_list(val),
            "order" => {
                if let Ok(ord) = val.parse::<i64>() {
                    note.order = Some(ord);
                }
            }
            "createdAt" | "created_at" => {
                if let Ok(ts) = val.parse::<u64>() {
                    note.created_at = ts;
                }
            }
            "updatedAt" | "updated_at" => {
                if let Ok(ts) = val.parse::<u64>() {
                    note.updated_at = ts;
                }
            }
            _ => {}
        }
    }
}

fn sanitize_slug(raw: &str) -> String {
    let mut slug = String::new();
    let mut prev_dash = false;
    for ch in raw.trim().chars() {
        if ch.is_alphanumeric() || ('\u{4e00}'..='\u{9fff}').contains(&ch) {
            slug.push(ch.to_ascii_lowercase());
            prev_dash = false;
        } else if !prev_dash && !slug.is_empty() {
            slug.push('-');
            prev_dash = true;
        }
        if slug.chars().count() >= 36 {
            break;
        }
    }
    let trimmed = slug.trim_matches('-').to_string();
    if trimmed.is_empty() {
        "note".to_string()
    } else {
        trimmed
    }
}

fn read_labels_file(vault_dir: &Path) -> Vec<String> {
    let path = vault_dir.join(META_DIR).join(LABELS_FILE);
    if let Ok(raw) = fs::read_to_string(&path) {
        if let Ok(parsed) = serde_json::from_str::<Vec<String>>(&raw) {
            return parsed;
        }
    }
    Vec::new()
}

fn write_labels_file(vault_dir: &Path, labels: &[String]) -> Result<(), String> {
    let meta_dir = vault_dir.join(META_DIR);
    fs::create_dir_all(&meta_dir)
        .map_err(|e| format!("无法创建配置目录 {}: {e}", meta_dir.display()))?;
    let path = meta_dir.join(LABELS_FILE);
    let json = serde_json::to_string_pretty(labels)
        .map_err(|e| format!("序列化标签失败: {e}"))?;
    fs::write(&path, json).map_err(|e| format!("保存标签配置失败: {e}"))
}

fn ensure_seed_vault(vault_dir: &Path) -> Result<(), String> {
    let has_markdown = fs::read_dir(vault_dir)
        .map(|entries| {
            entries
                .flatten()
                .any(|entry| entry.path().is_file() && is_markdown_file(&entry.path()))
        })
        .unwrap_or(false);

    if has_markdown {
        return Ok(());
    }

    let base_time = now_millis();
    for (idx, seed) in SEED_NOTES.iter().enumerate() {
        let target = vault_dir.join(seed.file_name);
        let ts = base_time.saturating_sub((idx as u64) * 120_000);
        let note = KeepNote {
            id: seed.file_name.trim_end_matches(".md").to_string(),
            path: target.to_string_lossy().into_owned(),
            file_name: seed.file_name.to_string(),
            title: seed.title.to_string(),
            content: seed.content.to_string(),
            color: seed.color.to_string(),
            pinned: seed.pinned,
            archived: seed.archived,
            trashed: false,
            is_checklist: seed.is_checklist,
            labels: seed.labels.iter().map(|s| s.to_string()).collect(),
            reminder: None,
            images: Vec::new(),
            order: Some((idx as i64) * 100),
            created_at: ts,
            updated_at: ts,
        };
        let serialized = serialize_note_markdown(&note);
        fs::write(&target, serialized)
            .map_err(|e| format!("无法初始化示例笔记 {}: {e}", target.display()))?;
    }

    let default_labels: Vec<String> = DEFAULT_LABELS.iter().map(|s| s.to_string()).collect();
    write_labels_file(vault_dir, &default_labels)?;
    Ok(())
}

fn collect_markdown_files(dir: &Path, depth: usize, out: &mut Vec<PathBuf>) {
    if depth > 6 {
        return;
    }
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let Some(name) = path.file_name().and_then(|n| n.to_str()) else {
            continue;
        };
        if name.starts_with('.') || name == "node_modules" || name == "target" {
            continue;
        }
        let Ok(file_type) = entry.file_type() else {
            continue;
        };
        if file_type.is_dir() {
            collect_markdown_files(&path, depth + 1, out);
        } else if file_type.is_file() && is_markdown_file(&path) {
            out.push(path);
        }
    }
}

fn load_all_notes(vault_dir: &Path) -> Vec<KeepNote> {
    let mut files = Vec::new();
    collect_markdown_files(vault_dir, 0, &mut files);

    let mut notes = Vec::new();
    for path in files {
        if let Ok(raw) = fs::read_to_string(&path) {
            notes.push(parse_note_markdown(&path, &raw));
        }
    }

    notes.sort_by(|a, b| match (a.pinned, b.pinned) {
        (true, false) => Ordering::Less,
        (false, true) => Ordering::Greater,
        _ => {
            let ord_a = a.order.unwrap_or(-(a.updated_at as i64));
            let ord_b = b.order.unwrap_or(-(b.updated_at as i64));
            ord_a.cmp(&ord_b).then_with(|| b.updated_at.cmp(&a.updated_at))
        }
    });

    notes
}

fn merged_labels(vault_dir: &Path, notes: &[KeepNote]) -> Vec<String> {
    let mut ordered = read_labels_file(vault_dir);
    let mut seen: BTreeSet<String> = ordered.iter().cloned().collect();

    for note in notes {
        for label in &note.labels {
            let trimmed = label.trim();
            if !trimmed.is_empty() && seen.insert(trimmed.to_string()) {
                ordered.push(trimmed.to_string());
            }
        }
    }
    ordered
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
    ensure_seed_vault(&vault_dir)?;

    Ok(vault_dir.to_string_lossy().into_owned())
}

#[tauri::command]
pub fn load_keep_workspace(vault_path: String) -> Result<KeepWorkspace, String> {
    let vault_dir = PathBuf::from(&vault_path);
    if !vault_dir.is_dir() {
        return Err(format!("笔记库目录不存在: {vault_path}"));
    }

    let notes = load_all_notes(&vault_dir);
    let labels = merged_labels(&vault_dir, &notes);

    Ok(KeepWorkspace {
        vault_path,
        labels,
        notes,
    })
}

#[tauri::command]
pub fn save_keep_note(vault_path: String, payload: SaveNotePayload) -> Result<KeepNote, String> {
    let vault_dir = PathBuf::from(&vault_path);
    if !vault_dir.is_dir() {
        return Err(format!("笔记库目录不存在: {vault_path}"));
    }

    let now = now_millis();
    let target_path = if let Some(existing_path) = payload.path.as_ref().filter(|p| !p.is_empty()) {
        PathBuf::from(existing_path)
    } else {
        let base_slug = sanitize_slug(if payload.title.trim().is_empty() {
            payload.content.lines().next().unwrap_or("note")
        } else {
            &payload.title
        });
        let mut candidate = vault_dir.join(format!("{base_slug}.md"));
        let mut index = 2usize;
        while candidate.exists() {
            candidate = vault_dir.join(format!("{base_slug}-{index}.md"));
            index += 1;
        }
        candidate
    };

    if let Some(parent) = target_path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("无法创建目录 {}: {e}", parent.display()))?;
    }

    let file_name = target_path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("note.md")
        .to_string();
    let id = payload
        .id
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| format!("note-{now}"));

    let note = KeepNote {
        id,
        path: target_path.to_string_lossy().into_owned(),
        file_name,
        title: payload.title,
        content: payload.content,
        color: if payload.color.is_empty() {
            "default".to_string()
        } else {
            payload.color
        },
        pinned: payload.pinned,
        archived: payload.archived,
        trashed: payload.trashed,
        is_checklist: payload.is_checklist,
        labels: payload.labels,
        reminder: payload.reminder,
        images: payload.images,
        order: payload.order,
        created_at: payload.created_at.unwrap_or(now),
        updated_at: now,
    };

    let serialized = serialize_note_markdown(&note);
    fs::write(&target_path, serialized)
        .map_err(|e| format!("写入笔记失败 {}: {e}", target_path.display()))?;

    Ok(note)
}

#[tauri::command]
pub fn delete_keep_note_forever(path: String) -> Result<(), String> {
    let target = PathBuf::from(&path);
    if target.is_file() {
        fs::remove_file(&target).map_err(|e| format!("永久删除失败: {e}"))?;
    }
    Ok(())
}

#[tauri::command]
pub fn empty_trash(vault_path: String) -> Result<(), String> {
    let vault_dir = PathBuf::from(&vault_path);
    if !vault_dir.is_dir() {
        return Err(format!("笔记库目录不存在: {vault_path}"));
    }

    for note in load_all_notes(&vault_dir) {
        if note.trashed {
            let path = PathBuf::from(&note.path);
            if path.is_file() {
                fs::remove_file(&path).map_err(|e| format!("清空回收站失败: {e}"))?;
            }
        }
    }
    Ok(())
}

#[tauri::command]
pub fn save_labels(vault_path: String, labels: Vec<String>) -> Result<Vec<String>, String> {
    let vault_dir = PathBuf::from(&vault_path);
    if !vault_dir.is_dir() {
        return Err(format!("笔记库目录不存在: {vault_path}"));
    }
    let mut cleaned = Vec::new();
    let mut seen = BTreeSet::new();
    for label in labels {
        let trimmed = label.trim();
        if !trimmed.is_empty() && seen.insert(trimmed.to_string()) {
            cleaned.push(trimmed.to_string());
        }
    }
    write_labels_file(&vault_dir, &cleaned)?;
    Ok(cleaned)
}

#[tauri::command]
pub fn rename_label(
    vault_path: String,
    old_name: String,
    new_name: String,
) -> Result<KeepWorkspace, String> {
    let vault_dir = PathBuf::from(&vault_path);
    let trimmed_new = new_name.trim().to_string();
    if trimmed_new.is_empty() {
        return Err("标签名称不能为空".to_string());
    }

    let mut notes = load_all_notes(&vault_dir);
    for note in &mut notes {
        if note.labels.iter().any(|l| l == &old_name) {
            let mut next_labels = Vec::new();
            let mut seen = BTreeSet::new();
            for l in &note.labels {
                let mapped = if l == &old_name {
                    trimmed_new.clone()
                } else {
                    l.clone()
                };
                if seen.insert(mapped.clone()) {
                    next_labels.push(mapped);
                }
            }
            note.labels = next_labels;
            note.updated_at = now_millis();
            let serialized = serialize_note_markdown(note);
            fs::write(&note.path, serialized).map_err(|e| format!("更新笔记标签失败: {e}"))?;
        }
    }

    let mut labels = read_labels_file(&vault_dir);
    let mut next_order = Vec::new();
    let mut seen = BTreeSet::new();
    for l in labels.drain(..) {
        let mapped = if l == old_name {
            trimmed_new.clone()
        } else {
            l
        };
        if seen.insert(mapped.clone()) {
            next_order.push(mapped);
        }
    }
    if seen.insert(trimmed_new.clone()) {
        next_order.push(trimmed_new);
    }
    write_labels_file(&vault_dir, &next_order)?;

    load_keep_workspace(vault_path)
}

#[tauri::command]
pub fn delete_label(vault_path: String, name: String) -> Result<KeepWorkspace, String> {
    let vault_dir = PathBuf::from(&vault_path);
    let mut notes = load_all_notes(&vault_dir);
    for note in &mut notes {
        let prev_len = note.labels.len();
        note.labels.retain(|l| l != &name);
        if note.labels.len() != prev_len {
            note.updated_at = now_millis();
            let serialized = serialize_note_markdown(note);
            fs::write(&note.path, serialized).map_err(|e| format!("移除笔记标签失败: {e}"))?;
        }
    }

    let mut labels = read_labels_file(&vault_dir);
    labels.retain(|l| l != &name);
    write_labels_file(&vault_dir, &labels)?;

    load_keep_workspace(vault_path)
}

#[tauri::command]
pub fn save_note_image(
    vault_path: String,
    file_name: String,
    bytes: Vec<u8>,
) -> Result<String, String> {
    let vault_dir = PathBuf::from(&vault_path);
    let assets_dir = vault_dir.join(META_DIR).join(ASSETS_DIR);
    fs::create_dir_all(&assets_dir)
        .map_err(|e| format!("无法创建图片资源目录 {}: {e}", assets_dir.display()))?;

    let ext = Path::new(&file_name)
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("png");
    let stem = sanitize_slug(
        Path::new(&file_name)
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("image"),
    );
    let target = assets_dir.join(format!("{stem}-{}.{ext}", now_millis()));
    fs::write(&target, bytes).map_err(|e| format!("保存图片失败: {e}"))?;
    Ok(target.to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trips_note_frontmatter() {
        let note = KeepNote {
            id: "test-1".to_string(),
            path: "/tmp/test-1.md".to_string(),
            file_name: "test-1.md".to_string(),
            title: "Hello \"Keep\"".to_string(),
            content: "- [ ] First item\n- [x] Done item".to_string(),
            color: "sage".to_string(),
            pinned: true,
            archived: false,
            trashed: false,
            is_checklist: true,
            labels: vec!["ARTS".to_string(), "NOTES".to_string()],
            reminder: Some("2026-11-27 09:00".to_string()),
            images: vec![],
            order: Some(42),
            created_at: 1000,
            updated_at: 2000,
        };

        let raw = serialize_note_markdown(&note);
        let parsed = parse_note_markdown(Path::new("/tmp/test-1.md"), &raw);

        assert_eq!(parsed.id, "test-1");
        assert_eq!(parsed.title, "Hello \"Keep\"");
        assert_eq!(parsed.color, "sage");
        assert!(parsed.pinned);
        assert!(parsed.is_checklist);
        assert_eq!(parsed.labels, vec!["ARTS", "NOTES"]);
        assert_eq!(parsed.reminder.as_deref(), Some("2026-11-27 09:00"));
        assert_eq!(parsed.order, Some(42));
        assert_eq!(parsed.content, "- [ ] First item\n- [x] Done item");
    }

    #[test]
    fn parses_plain_markdown_without_frontmatter() {
        let raw = "# Plain Title\n\nBody paragraph";
        let parsed = parse_note_markdown(Path::new("/tmp/plain.md"), raw);
        assert_eq!(parsed.title, "Plain Title");
        assert_eq!(parsed.content, "Body paragraph");
        assert_eq!(parsed.color, "default");
    }
}
