//! The shell: the native menu labels, the system notification and the update check.

use std::collections::HashMap;

use shipyard_http::Client;
use shipyard_store::prefs::{Lang, Prefs, ReleaseChannel};
use tauri::{AppHandle, Manager};
use tauri_plugin_notification::NotificationExt;

use super::{Api, AppState, Res, blocking, err};
use crate::shell::menu;
use crate::shell::update::{
    CHANGELOG, CHANGELOG_DE, CHANGELOG_ES, CHANGELOG_FR, UpdateInfo, check_on,
};

/// Replaces the native menu with one in the language of the person. `labels` is keyed by item id.
#[tauri::command]
#[specta::specta]
pub async fn shell_menu(app: AppHandle, labels: HashMap<String, String>) -> Api<()> {
    let menu = menu::build(&app, &labels).map_err(err)?;
    app.set_menu(menu).map_err(err)?;
    Ok(())
}

/// A system notification, for an event of the "needs you" class while the window is in the
/// background. The UI decides when: it also shows the event in the notification centre, once.
#[tauri::command]
#[specta::specta]
pub async fn notify_os(app: AppHandle, title: String, body: String) -> Api<()> {
    let sound = Prefs::load(&app.state::<AppState>().dir).sound;
    let mut note = app.notification().builder().title(title).body(body);
    if sound {
        note = note.sound("default");
    }
    note.show().map_err(|e| err(e).into())
}

pub fn update(s: &AppState) -> Res<UpdateInfo> {
    let prefs = Prefs::load(&s.dir);
    check_on(
        &Client,
        &prefs.release_url,
        env!("CARGO_PKG_VERSION"),
        prefs.seen_version.as_deref(),
        prefs.release_channel == ReleaseChannel::Preview,
        match prefs.lang {
            Some(Lang::Fr) => CHANGELOG_FR,
            Some(Lang::De) => CHANGELOG_DE,
            Some(Lang::Es) => CHANGELOG_ES,
            _ => CHANGELOG,
        },
    )
}

/// Reads the release address of the preferences and says whether a newer version exists.
/// It installs nothing.
#[tauri::command]
#[specta::specta]
pub async fn update_check(app: AppHandle) -> Api<UpdateInfo> {
    blocking(app, update).await
}
