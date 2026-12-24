#[cfg(windows)]
fn main() {
    use std::{env, path::PathBuf, process::Command};

    if env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("windows") {
        return;
    }
    println!("cargo:rerun-if-changed=assets/relay.ico");
    println!("cargo:rerun-if-changed=installer/relay.rc");
    let target = env::var("TARGET").expect("Cargo target");
    // Cargo may run outside a developer command prompt. Discover the SDK
    // through the same MSVC toolchain already used to compile native code.
    let compiler = find_msvc_tools::find_tool(&target, "cl.exe").expect("MSVC build tools");
    let sdk_path = compiler.env().into_iter().find(|(key, _)| key.eq_ignore_ascii_case("PATH"));
    let path = sdk_path.map(|(_, value)| value.clone()).or_else(|| env::var_os("PATH")).expect("PATH");
    let rc = env::split_paths(&path)
        .map(|dir| dir.join("rc.exe"))
        .find(|file| file.is_file())
        .expect("Install the Windows SDK resource compiler (rc.exe)");
    let output = PathBuf::from(env::var_os("OUT_DIR").expect("Cargo output directory")).join("relay.res");
    let status = Command::new(rc)
        .args(["/nologo", "/fo"])
        .arg(&output)
        .arg("installer/relay.rc")
        .status()
        .expect("Run the Windows SDK resource compiler");
    assert!(status.success(), "Resource compiler failed with {status}");
    for binary in ["openems-agent", "openems-session"] {
        println!("cargo:rustc-link-arg-bin={binary}={}", output.display());
    }
}

#[cfg(not(windows))]
fn main() {}
