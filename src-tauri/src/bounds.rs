//! Position, size and zoom of the window, kept between two starts.

use std::{env, fs, path::Path, sync::Mutex};

use serde::{Deserialize, Serialize};
use tauri::{Manager, PhysicalPosition, PhysicalSize, WebviewWindow, Window};

use crate::{settings, AppState};

const FILE_NAME: &str = "bounds.json";
/// Part of the title bar that must stay within reach, in pixels.
const REACHABLE: (i64, i64) = (120, 20);

/// In physical pixels.
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
pub struct Rect {
    x: i32,
    y: i32,
    width: u32,
    height: u32,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Bounds {
    /// Of the window when it is not maximized.
    bounds: Option<Rect>,
    maximized: bool,
    pub zoom: f64,
}

impl Default for Bounds {
    fn default() -> Self {
        Self {
            bounds: None,
            maximized: false,
            zoom: 1.0,
        }
    }
}

/// The test window is placed off screen on purpose. Never in a released version.
pub fn is_test() -> bool {
    cfg!(debug_assertions) && env::var_os("DE_DEBUG_PORT").is_some()
}

pub fn load(dir: &Path) -> Option<Bounds> {
    if is_test() {
        return None;
    }
    let mut bounds: Bounds =
        serde_json::from_str(&fs::read_to_string(dir.join(FILE_NAME)).ok()?).ok()?;
    if !(0.25..=3.0).contains(&bounds.zoom) {
        bounds.zoom = 1.0;
    }
    Some(bounds)
}

/// Whether enough of the title bar is on one of the screens.
fn is_reachable(window: Rect, screens: &[Rect]) -> bool {
    let overlap = |start: i32, length: i64, screen_start: i32, screen_length: u32| {
        let (start, screen_start) = (i64::from(start), i64::from(screen_start));
        (start + length).min(screen_start + i64::from(screen_length)) - start.max(screen_start)
    };
    let (width, height) = REACHABLE;
    screens.iter().any(|screen| {
        overlap(window.x, i64::from(window.width), screen.x, screen.width) >= width
            && overlap(window.y, 2 * height, screen.y, screen.height) >= height
    })
}

pub fn restore(window: &WebviewWindow, saved: &Bounds) -> tauri::Result<()> {
    let screens: Vec<_> = window
        .available_monitors()?
        .iter()
        .map(|monitor| {
            let area = monitor.work_area();
            Rect {
                x: area.position.x,
                y: area.position.y,
                width: area.size.width,
                height: area.size.height,
            }
        })
        .collect();
    if let Some(rect) = saved.bounds.filter(|rect| is_reachable(*rect, &screens)) {
        // The position first: it decides the scale of the screen.
        window.set_position(PhysicalPosition::new(rect.x, rect.y))?;
        window.set_size(PhysicalSize::new(rect.width, rect.height))?;
    }
    if saved.maximized {
        window.maximize()?;
    }
    if saved.zoom != 1.0 {
        window.set_zoom(saved.zoom)?;
    }
    Ok(())
}

/// Asks Windows itself: when the window grows, Tauri announces the new
/// position before it knows that the window is maximized.
#[cfg(windows)]
fn is_maximized(window: &Window) -> tauri::Result<bool> {
    use windows::Win32::UI::WindowsAndMessaging::IsZoomed;
    Ok(unsafe { IsZoomed(window.hwnd()?) }.as_bool())
}

#[cfg(not(windows))]
fn is_maximized(window: &Window) -> tauri::Result<bool> {
    window.is_maximized()
}

/// The last known bounds, followed while the window moves.
pub struct Tracker(Mutex<Bounds>);

impl Tracker {
    pub fn new(saved: Option<Bounds>) -> Self {
        Self(Mutex::new(saved.unwrap_or_default()))
    }

    pub fn follow(&self, window: &Window) -> tauri::Result<()> {
        if window.is_minimized()? || window.is_fullscreen()? {
            return Ok(());
        }
        let maximized = is_maximized(window)?;
        let (position, size) = (window.outer_position()?, window.inner_size()?);
        let mut last = self.0.lock().unwrap();
        last.maximized = maximized;
        if !maximized {
            last.bounds = Some(Rect {
                x: position.x,
                y: position.y,
                width: size.width,
                height: size.height,
            });
        }
        Ok(())
    }
}

pub fn save(manager: &impl Manager<tauri::Wry>) {
    if is_test() {
        return;
    }
    // Absent when the application stops before its window exists.
    let Some(state) = manager.try_state::<AppState>() else {
        return;
    };
    let bounds = Bounds {
        zoom: *state.zoom.lock().unwrap(),
        ..*state.bounds.0.lock().unwrap()
    };
    if let Err(e) = settings::write_json(&state.dir, FILE_NAME, &bounds) {
        eprintln!("Unable to save the position of the window: {e}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const fn rect(x: i32, y: i32, width: u32, height: u32) -> Rect {
        Rect {
            x,
            y,
            width,
            height,
        }
    }

    #[test]
    fn restores_only_a_window_within_reach() {
        let screens = [rect(0, 0, 1920, 1040), rect(-1280, 0, 1280, 1024)];
        for window in [
            rect(100, 100, 1280, 800),
            rect(-8, 0, 1280, 800),
            rect(-1000, 200, 800, 600),
            rect(1700, 900, 1280, 800),
        ] {
            assert!(is_reachable(window, &screens), "{window:?}");
        }
        for window in [
            rect(1900, 100, 1280, 800),
            rect(3000, 100, 1280, 800),
            rect(100, -300, 1280, 800),
            rect(100, 1035, 1280, 800),
            rect(-32000, -32000, 1280, 800),
            rect(i32::MAX, i32::MAX, u32::MAX, u32::MAX),
        ] {
            assert!(!is_reachable(window, &screens), "{window:?}");
        }
        assert!(!is_reachable(rect(0, 0, 1280, 800), &[]));
    }

    #[test]
    fn reads_back_what_it_writes() {
        let bounds = Bounds {
            bounds: Some(rect(-5, 6, 700, 800)),
            maximized: true,
            zoom: 1.25,
        };
        let text = serde_json::to_string(&bounds).unwrap();
        assert_eq!(serde_json::from_str::<Bounds>(&text).unwrap(), bounds);
        assert_eq!(
            serde_json::from_str::<Bounds>("{}").unwrap(),
            Bounds::default()
        );
    }
}
