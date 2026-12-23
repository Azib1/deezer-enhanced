fn main() {
    println!("cargo:rerun-if-changed=../web/dist/inject.js");
    // Declaring the command makes it subject to capabilities/deezer.json.
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(&["view_call"])),
    )
    .expect("tauri build script failed");
}
