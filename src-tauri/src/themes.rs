//! Backgrounds of the built-in themes, and the user's own files.

use std::{fs, path::Path};

use base64::{engine::general_purpose::STANDARD, Engine};

const MAX_BYTES: u64 = 25 * 1024 * 1024;

const USER_FILES: [(&str, &str); 4] = [
    ("wallpaper.jpg", "image/jpeg"),
    ("wallpaper.jpeg", "image/jpeg"),
    ("wallpaper.png", "image/png"),
    ("wallpaper.webp", "image/webp"),
];

/// Only known theme names, never a path coming from the page.
fn bundled(theme: &str) -> Option<&'static [u8]> {
    Some(match theme {
        "nuit-urbaine" => include_bytes!("../../assets/themes/nuit-urbaine.webp"),
        "foret-de-minuit" | "foret-de-minuit-complet" => {
            include_bytes!("../../assets/themes/foret-de-minuit.webp")
        }
        "studio-1974" => include_bytes!("../../assets/themes/studio-1974.webp"),
        "aurore-boreale" => include_bytes!("../../assets/themes/aurore-boreale.webp"),
        "vice-city" | "vice-city-complet" => include_bytes!("../../assets/themes/vice-city.webp"),
        _ => return None,
    })
}

fn data_url(mime: &str, bytes: &[u8]) -> String {
    format!("data:{mime};base64,{}", STANDARD.encode(bytes))
}

/// The user's wallpaper if there is one, else the picture of the theme.
pub fn wallpaper(dir: &Path, theme: &str) -> Option<String> {
    for (name, mime) in USER_FILES {
        let file = dir.join(name);
        let Ok(infos) = fs::metadata(&file) else {
            continue;
        };
        if infos.len() > MAX_BYTES {
            eprintln!("{name} is larger than 25 MB, ignoring it.");
            continue;
        }
        if let Ok(bytes) = fs::read(&file) {
            return Some(data_url(mime, &bytes));
        }
    }
    bundled(theme).map(|bytes| data_url("image/webp", bytes))
}

/// The picture chosen in the settings.
const OWN_PICTURE: &str = "background.jpg";
const JPEG_PREFIX: &str = "data:image/jpeg;base64,";

/// One background by its name, whatever the theme.
pub fn background(dir: &Path, name: &str) -> Option<String> {
    if name == "image" {
        let bytes = fs::read(dir.join(OWN_PICTURE)).ok()?;
        return Some(data_url("image/jpeg", &bytes));
    }
    bundled(name).map(|bytes| data_url("image/webp", bytes))
}

/// Keeps the user's own picture. The page chooses neither the name nor the
/// place of the file, and only a JPEG is accepted.
pub fn save_background(dir: &Path, picture: &str) -> Result<(), String> {
    let data = picture
        .strip_prefix(JPEG_PREFIX)
        .ok_or("not a JPEG picture")?;
    if data.len() as u64 > MAX_BYTES {
        return Err("picture too large".into());
    }
    let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
    if !bytes.starts_with(&[0xFF, 0xD8, 0xFF]) {
        return Err("not a JPEG picture".into());
    }
    let save = || {
        fs::create_dir_all(dir)?;
        // Written aside then renamed: a crash never leaves half a picture.
        let temporary = dir.join("background.tmp");
        fs::write(&temporary, &bytes)?;
        fs::rename(temporary, dir.join(OWN_PICTURE))
    };
    save().map_err(|e: std::io::Error| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_own_picture() {
        let dir = std::env::temp_dir().join(format!("de-background-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        assert!(background(&dir, "image").is_none());
        assert!(background(&dir, "vice-city").is_some());
        assert!(background(&dir, "../x").is_none());
        assert!(save_background(&dir, "data:image/png;base64,AAAA").is_err());
        assert!(save_background(&dir, "data:image/jpeg;base64,AAAA").is_err());
        let picture = data_url("image/jpeg", &[0xFF, 0xD8, 0xFF, 1]);
        save_background(&dir, &picture).unwrap();
        assert_eq!(background(&dir, "image"), Some(picture));
    }

    #[test]
    fn only_known_themes() {
        let nowhere = Path::new("does-not-exist");
        assert!(wallpaper(nowhere, "vice-city")
            .unwrap()
            .starts_with("data:image/webp;base64,UklGR"));
        assert!(wallpaper(nowhere, "../../secret").is_none());
        assert!(wallpaper(nowhere, "deezer").is_none());
    }
}
