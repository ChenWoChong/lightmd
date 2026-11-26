mod commands;
mod models;

use commands::vault::{
    create_note, delete_note, get_default_vault, read_note, read_vault_tree, rename_note,
    write_note,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            get_default_vault,
            read_vault_tree,
            read_note,
            write_note,
            create_note,
            rename_note,
            delete_note,
        ])
        .run(tauri::generate_context!())
        .expect("error while running lightmd");
}
