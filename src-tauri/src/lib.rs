mod commands;
mod models;

use commands::vault::{
    delete_keep_note_forever, delete_label, empty_trash, get_default_vault, load_keep_workspace,
    rename_label, save_keep_note, save_labels, save_note_image,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            get_default_vault,
            load_keep_workspace,
            save_keep_note,
            delete_keep_note_forever,
            empty_trash,
            save_labels,
            rename_label,
            delete_label,
            save_note_image,
        ])
        .run(tauri::generate_context!())
        .expect("error while running lightmd");
}
