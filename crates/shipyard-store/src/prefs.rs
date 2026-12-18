//! Personal preferences in the app data folder (spec `shell` REQ-015: not in the browser storage).

use std::collections::BTreeMap;
use std::path::Path;

use serde::{Deserialize, Serialize};
use specta::Type;

use crate::Result;
use crate::project::{Accent, write_atomic};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum Theme {
    Light,
    Dark,
    /// True black surfaces for an OLED screen (spec `themes`, REQ-001).
    Oled,
    System,
    /// The system choice, with OLED in place of dark.
    #[serde(rename = "system-oled")]
    SystemOled,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum Density {
    Default,
    Compact,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum Contrast {
    Default,
    High,
}

/// The personal role of Settings / Me: one of the nine team roles (`team-rights`, Q-145). It only
/// narrows the rights of the team file. An older Shipyard stored `lead` and `junior`: `lead` loads
/// as `po`. `junior` stays: it is `developer` without `code.merge` and `runs.approve` (REQ-015).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum Role {
    None,
    #[serde(alias = "lead")]
    Po,
    Pm,
    Architect,
    Techlead,
    Ba,
    Developer,
    /// A role of an older Shipyard. Settings / Me does not offer it.
    Junior,
    Qa,
    Designer,
    Viewer,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum Lang {
    En,
    Fr,
    De,
    Es,
}

/// The side of the window that the assistant panel sits on (spec `assistant`, REQ-025).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum PanelSide {
    Left,
    Right,
}

/// A source of events that can notify the person (spec `shell`, REQ-008). One list feeds the
/// notification centre and the system notifications.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "kebab-case")]
pub enum EventSource {
    /// A factory question.
    Question,
    Approval,
    /// A run that waits for a person.
    Run,
    SyncFailure,
    Update,
    /// The remote head moved.
    RemoteHead,
    /// A budget reached its Warn at level (`shell-setup-rights` REQ-007).
    Budget,
    /// A run ended, done or failed.
    RunEnded,
    /// The checks of a pull request of the person passed or failed.
    PrChecks,
    /// A quality or security scan failed that the person did not start.
    ScanFailed,
    /// An agent review draft is ready to post.
    ReviewDraft,
}

/// Which releases the update check follows: the stable ones, or the pre-releases too.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum ReleaseChannel {
    #[default]
    Stable,
    Preview,
}

/// Where the terminal drawer docks.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum TerminalDock {
    Bottom,
    Left,
    Right,
}

/// The motion of the interface: follow the system setting, or reduce it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum Motion {
    System,
    Reduce,
}

/// When the focus ring shows: for the keyboard only, or for each focus.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum FocusRing {
    Keyboard,
    Always,
}

/// The widths of the focus ring, in pixels.
pub const FOCUS_WIDTHS: [u8; 2] = [2, 3];

pub const PANEL_WIDTH: std::ops::RangeInclusive<u32> = 280..=900;
/// The size of a panel that a splitter resizes, in pixels.
pub const PANEL_SIZE: std::ops::RangeInclusive<u32> = 120..=2000;
const PANEL_SIZES_MAX: usize = 32;

fn default_panel_width() -> u32 {
    400
}

fn default_panel_side() -> PanelSide {
    PanelSide::Right
}

fn left() -> PanelSide {
    PanelSide::Left
}

fn motion_system() -> Motion {
    Motion::System
}

fn ring_keyboard() -> FocusRing {
    FocusRing::Keyboard
}

fn default_focus_width() -> u8 {
    2
}

fn bottom() -> TerminalDock {
    TerminalDock::Bottom
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct Prefs {
    pub theme: Theme,
    pub density: Density,
    pub contrast: Contrast,
    pub role: Role,
    pub sidebar_open: bool,
    /// `None` until the person picks one. The UI then follows the system language.
    pub lang: Option<Lang>,
    /// Where the update check reads the latest release (spec `shell`, REQ-014). It only informs.
    #[serde(default = "default_release_url")]
    pub release_url: String,
    /// Width of the assistant panel, in pixels.
    #[serde(default = "default_panel_width")]
    pub assistant_width: u32,
    #[serde(default = "default_panel_side")]
    pub assistant_side: PanelSide,
    /// The sources that do not notify. Empty means all are on, so a new source starts on.
    #[serde(default)]
    pub notify_off: Vec<EventSource>,
    /// The version whose changelog the person has seen. `None` until the first check records it.
    #[serde(default)]
    pub seen_version: Option<String>,
    /// The chords that the person set, by action id (`mod+shift+s`). An action with no entry
    /// keeps its default chord.
    #[serde(default)]
    pub shortcuts: BTreeMap<String, String>,
    /// Interface font: a key of `UI_FONTS`. Empty is the system font.
    #[serde(default)]
    pub ui_font: String,
    /// Code font: a key of `CODE_FONTS`. Empty is the system monospace font.
    #[serde(default)]
    pub code_font: String,
    /// Path of the shell that the terminal starts. Empty is `$SHELL`.
    #[serde(default)]
    pub terminal_shell: String,
    /// Extra font family for the terminal, ahead of the code font.
    #[serde(default)]
    pub terminal_font: String,
    /// Id of the outside terminal app that "open a terminal here" starts (`iterm2`, `warp`...).
    /// Empty means the first one found on the machine.
    #[serde(default)]
    pub terminal_app: String,
    #[serde(default = "default_terminal_font_size")]
    pub terminal_font_size: u8,
    /// Id of the agent CLI that new work starts with. Empty means the first one found.
    #[serde(default)]
    pub default_agent: String,
    #[serde(default)]
    pub default_model: String,
    /// Whether the app checks for a new version at start and every 6 hours.
    #[serde(default = "yes")]
    pub auto_update_check: bool,
    /// The releases that the check follows. Preview reads the pre-releases of the same release
    /// address (`shell-setup-rights` REQ-007).
    #[serde(default)]
    pub release_channel: ReleaseChannel,
    /// A system notification makes a sound.
    #[serde(default = "yes")]
    pub sound: bool,
    /// Language of the prompts that the assistant sends: `en` or `fr`. Empty follows the interface.
    #[serde(default)]
    pub prompt_lang: String,
    /// Format of a new diagram board: one of `DIAGRAM_FORMATS`. Empty is the first one.
    #[serde(default)]
    pub diagram_format: String,
    /// The accent colour of the interface. `None` keeps the colour of the theme. A project
    /// override wins.
    #[serde(default)]
    pub accent: Option<Accent>,
    /// The side of the navigation bar.
    #[serde(default = "left")]
    pub nav_side: PanelSide,
    /// The side of the drawers, such as the files.
    #[serde(default = "left")]
    pub drawer_side: PanelSide,
    /// Show the pages that the project profile hides. No role loses access to a view.
    #[serde(default)]
    pub show_all_pages: bool,
    /// One of `DATE_FORMATS`. Empty follows the language.
    #[serde(default)]
    pub date_format: String,
    /// When the window closes, push the commit that the auto-commit made.
    #[serde(default)]
    pub close_push: bool,
    /// Where the terminal drawer docks.
    #[serde(default = "bottom")]
    pub terminal_dock: TerminalDock,
    /// The size in pixels that the person gave to each resizable panel, by panel key.
    /// A panel with no entry keeps its default size.
    #[serde(default)]
    pub panel_sizes: BTreeMap<String, u32>,
    /// The last visit of Home / Today, in seconds since 1970. 0: never.
    #[serde(default)]
    pub today_seen: u32,
    /// The ids of the Setup / Start steps that the person marked Not needed.
    #[serde(default)]
    pub start_skipped: Vec<String>,
    /// The font size of the interface in pixels. It scales the text and the spacing.
    #[serde(default = "default_ui_scale")]
    pub ui_scale: u8,
    /// The menu bar item (the system tray) is on.
    #[serde(default = "yes")]
    pub tray: bool,
    /// Follow the system motion setting, or reduce the motion.
    #[serde(default = "motion_system")]
    pub motion: Motion,
    /// When the focus ring shows.
    #[serde(default = "ring_keyboard")]
    pub focus_ring: FocusRing,
    /// The width of the focus ring in pixels: one of `FOCUS_WIDTHS`.
    #[serde(default = "default_focus_width")]
    pub focus_width: u8,
    /// The person closed or ended the onboarding tour. A file without it opens the tour once.
    #[serde(default)]
    pub tour_seen: bool,
    /// The OS permissions that Shipyard asked for once, such as `files`. Only the backend writes it.
    #[serde(default)]
    pub permissions_asked: Vec<String>,
    /// The id of the theme of the library that applies over `theme`. Empty: none (spec `themes`).
    #[serde(default)]
    pub custom_theme: String,
    /// The code of the language pack that applies over `lang`. Empty: none (spec `languages`).
    #[serde(default)]
    pub lang_pack: String,
}

pub const DATE_FORMATS: [&str; 3] = ["iso", "dmy", "mdy"];

pub const DIAGRAM_FORMATS: [&str; 4] = ["excalidraw", "mermaid", "drawio", "bpmn"];

fn yes() -> bool {
    true
}

pub const UI_FONTS: [&str; 5] = shipyard_core::theme::FONTS;
pub const CODE_FONTS: [&str; 3] = ["system", "menlo", "courier"];
pub const TERMINAL_FONT_SIZE: std::ops::RangeInclusive<u8> = 9..=24;
/// The font size of the interface, in pixels, written on the root element.
pub const UI_SCALE: std::ops::RangeInclusive<u8> = 14..=20;

fn default_ui_scale() -> u8 {
    16
}

fn default_terminal_font_size() -> u8 {
    13
}

/// A font name reaches CSS: strip the characters that end a rule, and cap the length.
fn clean_font(v: &str) -> String {
    v.chars()
        .filter(|c| !matches!(c, ';' | '{' | '}' | '<' | '>' | '\\' | '\n'))
        .take(120)
        .collect::<String>()
        .trim()
        .to_string()
}

/// The latest release of the Shipyard repository, in the GitHub API form.
pub const DEFAULT_RELEASE_URL: &str =
    "https://api.github.com/repos/me-cedric/Shipyard/releases/latest";

fn default_release_url() -> String {
    DEFAULT_RELEASE_URL.into()
}

impl Default for Prefs {
    fn default() -> Self {
        Self {
            // A person with no stored theme opens in Light (`app-redesign` REQ-025).
            theme: Theme::Light,
            density: Density::Default,
            contrast: Contrast::Default,
            role: Role::None,
            sidebar_open: true,
            lang: None,
            release_url: default_release_url(),
            assistant_width: default_panel_width(),
            assistant_side: default_panel_side(),
            notify_off: Vec::new(),
            seen_version: None,
            shortcuts: BTreeMap::new(),
            ui_font: String::new(),
            code_font: String::new(),
            terminal_shell: String::new(),
            terminal_font: String::new(),
            terminal_app: String::new(),
            terminal_font_size: default_terminal_font_size(),
            default_agent: String::new(),
            default_model: String::new(),
            auto_update_check: true,
            release_channel: ReleaseChannel::Stable,
            sound: true,
            prompt_lang: String::new(),
            diagram_format: String::new(),
            accent: None,
            nav_side: PanelSide::Left,
            drawer_side: PanelSide::Left,
            show_all_pages: false,
            date_format: String::new(),
            close_push: false,
            terminal_dock: TerminalDock::Bottom,
            panel_sizes: BTreeMap::new(),
            today_seen: 0,
            start_skipped: Vec::new(),
            ui_scale: default_ui_scale(),
            tray: true,
            motion: Motion::System,
            focus_ring: FocusRing::Keyboard,
            focus_width: default_focus_width(),
            tour_seen: false,
            permissions_asked: Vec::new(),
            custom_theme: String::new(),
            lang_pack: String::new(),
        }
    }
}

#[derive(Debug, Default, Clone, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct PrefsPatch {
    pub theme: Option<Theme>,
    pub density: Option<Density>,
    pub contrast: Option<Contrast>,
    pub role: Option<Role>,
    pub sidebar_open: Option<bool>,
    pub lang: Option<Lang>,
    pub release_url: Option<String>,
    pub assistant_width: Option<u32>,
    pub assistant_side: Option<PanelSide>,
    pub notify_off: Option<Vec<EventSource>>,
    pub seen_version: Option<String>,
    pub shortcuts: Option<BTreeMap<String, String>>,
    pub ui_font: Option<String>,
    pub code_font: Option<String>,
    pub terminal_shell: Option<String>,
    pub terminal_font: Option<String>,
    pub terminal_app: Option<String>,
    pub terminal_font_size: Option<u8>,
    pub default_agent: Option<String>,
    pub default_model: Option<String>,
    pub auto_update_check: Option<bool>,
    pub release_channel: Option<ReleaseChannel>,
    pub sound: Option<bool>,
    pub prompt_lang: Option<String>,
    pub diagram_format: Option<String>,
    /// `Some(None)` is not sent by the view: a patch with `clear_accent` goes back to the theme.
    pub accent: Option<Accent>,
    pub clear_accent: Option<bool>,
    pub nav_side: Option<PanelSide>,
    pub drawer_side: Option<PanelSide>,
    pub show_all_pages: Option<bool>,
    pub date_format: Option<String>,
    pub close_push: Option<bool>,
    pub terminal_dock: Option<TerminalDock>,
    /// Replaces the whole map, so a missing key goes back to its default size.
    pub panel_sizes: Option<BTreeMap<String, u32>>,
    pub today_seen: Option<u32>,
    /// Replaces the whole list, so a missing id is a step that is needed again.
    pub start_skipped: Option<Vec<String>>,
    pub ui_scale: Option<u8>,
    pub tray: Option<bool>,
    pub motion: Option<Motion>,
    pub focus_ring: Option<FocusRing>,
    pub focus_width: Option<u8>,
    pub tour_seen: Option<bool>,
    pub custom_theme: Option<String>,
    pub lang_pack: Option<String>,
}

const FILE: &str = "prefs.json";

impl Prefs {
    /// A missing or unreadable file gives the defaults. Preferences are not worth a failure.
    pub fn load(dir: &Path) -> Self {
        std::fs::read(dir.join(FILE))
            .ok()
            .and_then(|b| serde_json::from_slice(&b).ok())
            .unwrap_or_default()
    }

    pub fn save(&self, dir: &Path) -> Result<()> {
        write_atomic(&dir.join(FILE), &serde_json::to_vec_pretty(self)?)
    }

    pub fn apply(&mut self, p: PrefsPatch) {
        self.theme = p.theme.unwrap_or(self.theme);
        self.density = p.density.unwrap_or(self.density);
        self.contrast = p.contrast.unwrap_or(self.contrast);
        self.role = p.role.unwrap_or(self.role);
        self.sidebar_open = p.sidebar_open.unwrap_or(self.sidebar_open);
        self.lang = p.lang.or(self.lang);
        if let Some(w) = p.assistant_width {
            self.assistant_width = w.clamp(*PANEL_WIDTH.start(), *PANEL_WIDTH.end());
        }
        self.assistant_side = p.assistant_side.unwrap_or(self.assistant_side);
        if let Some(off) = p.notify_off {
            self.notify_off.clear();
            for source in off {
                if !self.notify_off.contains(&source) {
                    self.notify_off.push(source);
                }
            }
        }
        self.seen_version = p.seen_version.or(self.seen_version.take());
        if let Some(map) = p.shortcuts {
            // An empty chord resets the action. A chord has at most 40 characters.
            self.shortcuts = map
                .into_iter()
                .filter(|(k, v)| !v.trim().is_empty() && v.len() <= 40 && k.len() <= 60)
                .collect();
        }
        // An unknown font key goes back to the system font.
        if let Some(f) = p.ui_font {
            self.ui_font = if UI_FONTS.contains(&f.as_str()) {
                f
            } else {
                String::new()
            };
        }
        if let Some(f) = p.code_font {
            self.code_font = if CODE_FONTS.contains(&f.as_str()) {
                f
            } else {
                String::new()
            };
        }
        if let Some(f) = p.terminal_font {
            self.terminal_font = clean_font(&f);
        }
        // An id is lower case letters, digits and `-`; an app that a person chose is an absolute path.
        // The launcher refuses an id that it does not know and a path that it does not accept.
        if let Some(v) = p.terminal_app {
            let v = v.trim();
            self.terminal_app = if std::path::Path::new(v).is_absolute() {
                v.chars().filter(|c| !c.is_control()).take(1024).collect()
            } else {
                v.chars()
                    .filter(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || *c == '-')
                    .take(40)
                    .collect()
            };
        }
        if let Some(n) = p.terminal_font_size {
            self.terminal_font_size =
                n.clamp(*TERMINAL_FONT_SIZE.start(), *TERMINAL_FONT_SIZE.end());
        }
        // The shell path is checked when the terminal starts, so a moved shell does not break Settings.
        if let Some(v) = p.terminal_shell {
            self.terminal_shell = v.trim().chars().take(300).collect();
        }
        if let Some(v) = p.default_agent {
            self.default_agent = clean_font(&v);
        }
        if let Some(v) = p.default_model {
            self.default_model = clean_font(&v);
        }
        self.auto_update_check = p.auto_update_check.unwrap_or(self.auto_update_check);
        self.release_channel = p.release_channel.unwrap_or(self.release_channel);
        self.sound = p.sound.unwrap_or(self.sound);
        // Only a known value stays. An unknown one goes back to the default.
        if let Some(v) = p.prompt_lang {
            self.prompt_lang = if matches!(v.as_str(), "en" | "fr" | "de" | "es") {
                v
            } else {
                String::new()
            };
        }
        if let Some(v) = p.diagram_format {
            self.diagram_format = if DIAGRAM_FORMATS.contains(&v.as_str()) {
                v
            } else {
                String::new()
            };
        }
        if p.clear_accent == Some(true) {
            self.accent = None;
        }
        self.accent = p.accent.or(self.accent);
        self.nav_side = p.nav_side.unwrap_or(self.nav_side);
        self.drawer_side = p.drawer_side.unwrap_or(self.drawer_side);
        self.show_all_pages = p.show_all_pages.unwrap_or(self.show_all_pages);
        if let Some(v) = p.date_format {
            self.date_format = if DATE_FORMATS.contains(&v.as_str()) {
                v
            } else {
                String::new()
            };
        }
        self.close_push = p.close_push.unwrap_or(self.close_push);
        self.terminal_dock = p.terminal_dock.unwrap_or(self.terminal_dock);
        self.tray = p.tray.unwrap_or(self.tray);
        self.motion = p.motion.unwrap_or(self.motion);
        self.focus_ring = p.focus_ring.unwrap_or(self.focus_ring);
        self.tour_seen = p.tour_seen.unwrap_or(self.tour_seen);
        if let Some(w) = p.focus_width.filter(|w| FOCUS_WIDTHS.contains(w)) {
            self.focus_width = w;
        }
        // An id is lower case letters, digits and `-`, as the file name in the library.
        if let Some(v) = p.custom_theme {
            self.custom_theme = v
                .chars()
                .filter(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || *c == '-')
                .take(40)
                .collect();
        }
        // A code is letters, digits and `-`, as the file name in the language library.
        if let Some(v) = p.lang_pack {
            self.lang_pack = v
                .chars()
                .filter(|c| c.is_ascii_alphanumeric() || *c == '-')
                .take(20)
                .collect();
        }
        if let Some(n) = p.ui_scale {
            self.ui_scale = n.clamp(*UI_SCALE.start(), *UI_SCALE.end());
        }
        if let Some(map) = p.panel_sizes {
            self.panel_sizes = map
                .into_iter()
                .filter(|(k, _)| !k.is_empty() && k.len() <= 40)
                .take(PANEL_SIZES_MAX)
                .map(|(k, v)| (k, v.clamp(*PANEL_SIZE.start(), *PANEL_SIZE.end())))
                .collect();
        }
        if let Some(t) = p.today_seen {
            self.today_seen = t;
        }
        if let Some(ids) = p.start_skipped {
            let mut kept: Vec<String> = Vec::new();
            for id in ids {
                if !id.is_empty() && id.len() <= 40 && !kept.contains(&id) && kept.len() < 20 {
                    kept.push(id);
                }
            }
            self.start_skipped = kept;
        }
        if let Some(url) = p.release_url {
            // An empty value goes back to the default.
            self.release_url = if url.trim().is_empty() {
                default_release_url()
            } else {
                url.trim().to_string()
            };
        }
    }
}

/// The size and the place of the main window when it closed, in logical pixels.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct WindowState {
    pub width: f64,
    pub height: f64,
    pub x: f64,
    pub y: f64,
    pub maximized: bool,
}

const WINDOW_FILE: &str = "window.json";

impl WindowState {
    /// `None` when no window closed yet, or when the size is too small to use.
    pub fn load(dir: &Path) -> Option<Self> {
        std::fs::read(dir.join(WINDOW_FILE))
            .ok()
            .and_then(|b| serde_json::from_slice::<Self>(&b).ok())
            .filter(|w| w.width >= 400.0 && w.height >= 300.0)
    }

    pub fn save(&self, dir: &Path) -> Result<()> {
        write_atomic(&dir.join(WINDOW_FILE), &serde_json::to_vec(self)?)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_file_from_before_the_release_address_keeps_its_values() {
        let dir = tempfile::tempdir().unwrap();
        let old = r#"{"theme":"dark","density":"default","contrast":"default","role":"none","sidebarOpen":true,"lang":"fr"}"#;
        std::fs::write(dir.path().join(FILE), old).unwrap();
        let p = Prefs::load(dir.path());
        assert_eq!((p.theme, p.lang), (Theme::Dark, Some(Lang::Fr)));
        assert_eq!(p.release_url, DEFAULT_RELEASE_URL);
    }

    #[test]
    fn no_stored_theme_opens_in_light_and_a_stored_theme_stays() {
        // `app-redesign` REQ-025, `q:Q-168`: the default changes, no stored file changes.
        let dir = tempfile::tempdir().unwrap();
        assert_eq!(Prefs::load(dir.path()).theme, Theme::Light);
        for (stored, theme) in [("system", Theme::System), ("dark", Theme::Dark)] {
            let old = format!(
                r#"{{"theme":"{stored}","density":"default","contrast":"default","role":"none","sidebarOpen":true,"lang":null}}"#
            );
            std::fs::write(dir.path().join(FILE), old).unwrap();
            assert_eq!(Prefs::load(dir.path()).theme, theme);
        }
    }

    #[test]
    fn an_older_personal_role_loads_as_its_team_role() {
        let roles: Vec<Role> = serde_json::from_str(r#"["lead","junior","techlead"]"#).unwrap();
        assert_eq!(roles, [Role::Po, Role::Junior, Role::Techlead]);
        // `junior` saves as it loads: the narrowing stays.
        assert_eq!(serde_json::to_string(&Role::Junior).unwrap(), r#""junior""#);
        assert_eq!(serde_json::to_string(&Role::Po).unwrap(), r#""po""#);
    }

    #[test]
    fn the_oled_themes_and_a_custom_theme_id_round_trip() {
        let t: Vec<Theme> = serde_json::from_str(r#"["oled","system-oled"]"#).unwrap();
        assert_eq!(t, [Theme::Oled, Theme::SystemOled]);
        let mut p = Prefs::default();
        p.apply(PrefsPatch {
            theme: Some(Theme::Oled),
            custom_theme: Some("Harbor-night/../x".into()),
            ..Default::default()
        });
        assert_eq!(
            (p.theme, p.custom_theme.as_str()),
            (Theme::Oled, "arbor-nightx")
        );
    }

    #[test]
    fn german_spanish_and_a_language_pack_code_round_trip() {
        let l: Vec<Lang> = serde_json::from_str(r#"["de","es"]"#).unwrap();
        assert_eq!(l, [Lang::De, Lang::Es]);
        let mut p = Prefs::default();
        p.apply(PrefsPatch {
            lang: Some(Lang::De),
            lang_pack: Some("pt-BR/../x".into()),
            prompt_lang: Some("es".into()),
            ..Default::default()
        });
        assert_eq!(
            (p.lang, p.lang_pack.as_str(), p.prompt_lang.as_str()),
            (Some(Lang::De), "pt-BRx", "es")
        );
    }

    #[test]
    fn update_check_prompt_language_and_diagram_format_keep_known_values_only() {
        let mut p = Prefs::default();
        assert!(p.auto_update_check);
        p.apply(PrefsPatch {
            auto_update_check: Some(false),
            prompt_lang: Some("fr".into()),
            diagram_format: Some("bpmn".into()),
            ..Default::default()
        });
        assert_eq!(
            (
                p.auto_update_check,
                p.prompt_lang.as_str(),
                p.diagram_format.as_str()
            ),
            (false, "fr", "bpmn")
        );
        p.apply(PrefsPatch {
            prompt_lang: Some("xx".into()),
            diagram_format: Some("visio".into()),
            ..Default::default()
        });
        assert_eq!(
            (p.prompt_lang.as_str(), p.diagram_format.as_str()),
            ("", "")
        );
    }

    #[test]
    fn the_look_and_close_choices_persist_and_keep_known_values_only() {
        let dir = tempfile::tempdir().unwrap();
        let mut p = Prefs::default();
        assert_eq!(
            (p.nav_side, p.drawer_side),
            (PanelSide::Left, PanelSide::Left)
        );
        p.apply(PrefsPatch {
            accent: Some(Accent::Green),
            nav_side: Some(PanelSide::Right),
            drawer_side: Some(PanelSide::Right),
            show_all_pages: Some(true),
            date_format: Some("dmy".into()),
            close_push: Some(true),
            ..Default::default()
        });
        p.save(dir.path()).unwrap();
        let q = Prefs::load(dir.path());
        assert_eq!(q.accent, Some(Accent::Green));
        assert_eq!(
            (q.nav_side, q.drawer_side),
            (PanelSide::Right, PanelSide::Right)
        );
        assert!(q.show_all_pages && q.close_push);
        assert_eq!(q.date_format, "dmy");
        p.apply(PrefsPatch {
            clear_accent: Some(true),
            date_format: Some("yyyy".into()),
            ..Default::default()
        });
        assert_eq!((p.accent, p.date_format.as_str()), (None, ""));
    }

    #[test]
    fn the_motion_and_the_focus_ring_persist_and_keep_known_values_only() {
        let dir = tempfile::tempdir().unwrap();
        let mut p = Prefs::default();
        assert_eq!(
            (p.motion, p.focus_ring, p.focus_width),
            (Motion::System, FocusRing::Keyboard, 2)
        );
        p.apply(PrefsPatch {
            motion: Some(Motion::Reduce),
            focus_ring: Some(FocusRing::Always),
            focus_width: Some(3),
            ..Default::default()
        });
        p.save(dir.path()).unwrap();
        let q = Prefs::load(dir.path());
        assert_eq!(
            (q.motion, q.focus_ring, q.focus_width),
            (Motion::Reduce, FocusRing::Always, 3)
        );
        // A width that is not offered changes nothing.
        p.apply(PrefsPatch {
            focus_width: Some(9),
            ..Default::default()
        });
        assert_eq!(p.focus_width, 3);
        // An old file with no such key gets the defaults.
        let mut v = serde_json::to_value(Prefs::default()).unwrap();
        for k in ["motion", "focusRing", "focusWidth"] {
            v.as_object_mut().unwrap().remove(k);
        }
        let old: Prefs = serde_json::from_value(v).unwrap();
        assert_eq!((old.motion, old.focus_width), (Motion::System, 2));
    }

    #[test]
    fn the_terminal_dock_and_the_panel_sizes_persist_and_stay_in_range() {
        let dir = tempfile::tempdir().unwrap();
        let mut p = Prefs::default();
        assert_eq!(p.terminal_dock, TerminalDock::Bottom);
        p.apply(PrefsPatch {
            terminal_dock: Some(TerminalDock::Right),
            panel_sizes: Some(BTreeMap::from([
                ("terminal".to_string(), 5000),
                ("inspector".to_string(), 10),
                (String::new(), 300),
            ])),
            ..Default::default()
        });
        p.save(dir.path()).unwrap();
        let q = Prefs::load(dir.path());
        assert_eq!(q.terminal_dock, TerminalDock::Right);
        assert_eq!(
            q.panel_sizes,
            BTreeMap::from([
                ("terminal".to_string(), 2000),
                ("inspector".to_string(), 120)
            ])
        );
        // An empty map resets every panel.
        p.apply(PrefsPatch {
            panel_sizes: Some(BTreeMap::new()),
            ..Default::default()
        });
        assert!(p.panel_sizes.is_empty());
    }

    #[test]
    fn the_steps_marked_not_needed_persist_and_stay_clean() {
        let dir = tempfile::tempdir().unwrap();
        let mut p = Prefs::default();
        assert!(p.start_skipped.is_empty());
        p.apply(PrefsPatch {
            start_skipped: Some(vec![
                "codeHost".to_string(),
                String::new(),
                "codeHost".to_string(),
                "team".to_string(),
            ]),
            ..Default::default()
        });
        p.save(dir.path()).unwrap();
        assert_eq!(
            Prefs::load(dir.path()).start_skipped,
            vec!["codeHost".to_string(), "team".to_string()]
        );
        // An empty list needs every step again.
        p.apply(PrefsPatch {
            start_skipped: Some(Vec::new()),
            ..Default::default()
        });
        assert!(p.start_skipped.is_empty());
    }

    #[test]
    fn the_window_state_persists_and_a_tiny_window_is_left_out() {
        let dir = tempfile::tempdir().unwrap();
        assert_eq!(WindowState::load(dir.path()), None);
        let w = WindowState {
            width: 1280.0,
            height: 800.0,
            x: 10.0,
            y: 20.0,
            maximized: false,
        };
        w.save(dir.path()).unwrap();
        assert_eq!(WindowState::load(dir.path()), Some(w));
        WindowState { width: 50.0, ..w }.save(dir.path()).unwrap();
        assert_eq!(WindowState::load(dir.path()), None);
    }

    #[test]
    fn the_panel_width_and_side_persist_and_the_width_stays_in_range() {
        let dir = tempfile::tempdir().unwrap();
        let mut p = Prefs::default();
        assert_eq!(
            (p.assistant_width, p.assistant_side),
            (400, PanelSide::Right)
        );
        p.apply(PrefsPatch {
            assistant_width: Some(5000),
            assistant_side: Some(PanelSide::Left),
            ..Default::default()
        });
        assert_eq!(
            (p.assistant_width, p.assistant_side),
            (900, PanelSide::Left)
        );
        p.save(dir.path()).unwrap();
        let q = Prefs::load(dir.path());
        assert_eq!(
            (q.assistant_width, q.assistant_side),
            (900, PanelSide::Left)
        );
    }

    #[test]
    fn the_shortcuts_persist_and_an_empty_chord_resets_the_action() {
        let dir = tempfile::tempdir().unwrap();
        let mut p = Prefs::default();
        let map = |a: &str, b: &str| {
            BTreeMap::from([
                ("sync".to_string(), a.to_string()),
                ("commit".to_string(), b.to_string()),
            ])
        };
        p.apply(PrefsPatch {
            shortcuts: Some(map("mod+shift+s", "")),
            ..Default::default()
        });
        assert_eq!(p.shortcuts.len(), 1);
        p.save(dir.path()).unwrap();
        assert_eq!(Prefs::load(dir.path()).shortcuts["sync"], "mod+shift+s");
    }

    #[test]
    fn every_source_notifies_until_the_person_turns_one_off() {
        let mut p = Prefs::default();
        assert!(p.notify_off.is_empty());
        p.apply(PrefsPatch {
            notify_off: Some(vec![
                EventSource::Update,
                EventSource::Update,
                EventSource::Run,
            ]),
            ..Default::default()
        });
        assert_eq!(p.notify_off, [EventSource::Update, EventSource::Run]);
        p.apply(PrefsPatch::default());
        assert_eq!(p.notify_off.len(), 2, "an empty patch keeps the choice");
        p.apply(PrefsPatch {
            notify_off: Some(vec![]),
            seen_version: Some("0.2.0".into()),
            ..Default::default()
        });
        assert!(p.notify_off.is_empty());
        assert_eq!(p.seen_version.as_deref(), Some("0.2.0"));
        let dir = tempfile::tempdir().unwrap();
        std::fs::write(dir.path().join(FILE), r#"{"theme":"dark","density":"default","contrast":"default","role":"none","sidebarOpen":true,"lang":null}"#).unwrap();
        assert!(
            Prefs::load(dir.path()).notify_off.is_empty(),
            "an old file: all on"
        );
    }

    #[test]
    fn sound_and_the_channel_start_on_stable_and_a_patch_changes_them() {
        let mut p = Prefs::default();
        assert!(p.sound);
        assert_eq!(p.release_channel, ReleaseChannel::Stable);
        p.apply(PrefsPatch {
            sound: Some(false),
            release_channel: Some(ReleaseChannel::Preview),
            ..PrefsPatch::default()
        });
        assert!(!p.sound);
        assert_eq!(p.release_channel, ReleaseChannel::Preview);
        // An old file with neither key reads the defaults.
        let old: Prefs = serde_json::from_str(
            &serde_json::to_string(&Prefs::default())
                .unwrap()
                .replace(",\"releaseChannel\":\"stable\"", "")
                .replace(",\"sound\":true", ""),
        )
        .unwrap();
        assert!(old.sound && old.release_channel == ReleaseChannel::Stable);
        assert_eq!(
            serde_json::to_string(&ReleaseChannel::Preview).unwrap(),
            "\"preview\""
        );
    }

    #[test]
    fn the_budget_source_has_a_kebab_name_and_starts_on() {
        assert_eq!(
            serde_json::to_string(&EventSource::Budget).unwrap(),
            "\"budget\""
        );
        assert!(!Prefs::default().notify_off.contains(&EventSource::Budget));
    }

    #[test]
    fn the_new_sources_have_kebab_names_and_start_on() {
        let names = [
            (EventSource::RunEnded, "run-ended"),
            (EventSource::PrChecks, "pr-checks"),
            (EventSource::ScanFailed, "scan-failed"),
            (EventSource::ReviewDraft, "review-draft"),
        ];
        for (source, name) in names {
            assert_eq!(
                serde_json::to_string(&source).unwrap(),
                format!("\"{name}\"")
            );
            assert!(!Prefs::default().notify_off.contains(&source));
        }
        let off: Vec<EventSource> =
            serde_json::from_str(r#"["pr-checks","review-draft"]"#).unwrap();
        assert_eq!(off, [EventSource::PrChecks, EventSource::ReviewDraft]);
    }

    #[test]
    fn the_release_address_changes_and_an_empty_one_restores_the_default() {
        let mut p = Prefs::default();
        let set = |p: &mut Prefs, url: &str| {
            p.apply(PrefsPatch {
                release_url: Some(url.into()),
                ..Default::default()
            })
        };
        set(&mut p, " https://example.com/latest ");
        assert_eq!(p.release_url, "https://example.com/latest");
        set(&mut p, " ");
        assert_eq!(p.release_url, DEFAULT_RELEASE_URL);
    }

    #[test]
    fn the_ui_scale_defaults_to_16_and_clamps() {
        let mut p = Prefs::default();
        assert_eq!(p.ui_scale, 16);
        p.apply(PrefsPatch {
            ui_scale: Some(99),
            ..Default::default()
        });
        assert_eq!(p.ui_scale, 20);
        p.apply(PrefsPatch {
            ui_scale: Some(2),
            ..Default::default()
        });
        assert_eq!(p.ui_scale, 14);
        let old: Prefs = serde_json::from_str(
            r#"{"theme":"dark","density":"default","contrast":"default","role":"none","sidebarOpen":true,"lang":null}"#,
        )
        .unwrap();
        assert_eq!(old.ui_scale, 16, "a file with no value gets the default");
    }

    #[test]
    fn the_menu_bar_item_defaults_on_and_a_patch_turns_it_off() {
        let mut p = Prefs::default();
        assert!(p.tray);
        p.apply(PrefsPatch {
            tray: Some(false),
            ..Default::default()
        });
        assert!(!p.tray);
        let old: Prefs = serde_json::from_str(
            r#"{"theme":"dark","density":"default","contrast":"default","role":"none","sidebarOpen":true,"lang":null}"#,
        )
        .unwrap();
        assert!(old.tray, "a file with no value gets the default");
    }

    #[test]
    fn the_tour_opens_once_and_an_older_file_shows_it() {
        let mut p = Prefs::default();
        assert!(!p.tour_seen && p.permissions_asked.is_empty());
        p.apply(PrefsPatch {
            tour_seen: Some(true),
            ..Default::default()
        });
        assert!(p.tour_seen);
        p.apply(PrefsPatch::default());
        assert!(p.tour_seen, "a patch without the value keeps it");
        let old: Prefs = serde_json::from_str(
            r#"{"theme":"dark","density":"default","contrast":"default","role":"none","sidebarOpen":true,"lang":null}"#,
        )
        .unwrap();
        assert!(!old.tour_seen);
    }

    #[test]
    fn the_font_shell_and_agent_choices_persist_and_stay_clean() {
        let mut p = Prefs::default();
        assert_eq!(p.terminal_font_size, 13);
        p.apply(PrefsPatch {
            ui_font: Some("serif".into()),
            code_font: Some("nope".into()),
            terminal_font: Some("Meslo{};LGS".into()),
            terminal_font_size: Some(90),
            terminal_shell: Some(" /bin/zsh ".into()),
            terminal_app: Some(" iterm2;rm ".into()),
            default_agent: Some("claude".into()),
            default_model: Some("opus".into()),
            ..Default::default()
        });
        assert_eq!((p.ui_font.as_str(), p.code_font.as_str()), ("serif", ""));
        assert_eq!(p.terminal_font, "MesloLGS");
        assert_eq!(p.terminal_font_size, 24);
        assert_eq!(p.terminal_shell, "/bin/zsh");
        assert_eq!(p.terminal_app, "iterm2rm", "only a-z, 0-9 and `-` stay");
        p.apply(PrefsPatch {
            terminal_app: Some(" /Applications/My Term.app ".into()),
            ..Default::default()
        });
        assert_eq!(p.terminal_app, "/Applications/My Term.app", "a path stays");
        let dir = tempfile::tempdir().unwrap();
        p.save(dir.path()).unwrap();
        let q = Prefs::load(dir.path());
        assert_eq!(
            (q.default_agent.as_str(), q.default_model.as_str()),
            ("claude", "opus")
        );
        p.apply(PrefsPatch {
            terminal_shell: Some(String::new()),
            ..Default::default()
        });
        assert!(
            p.terminal_shell.is_empty(),
            "an empty value restores the default"
        );
    }
}
