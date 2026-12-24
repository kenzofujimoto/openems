use openems_agent::{
    blockpage,
    categories::CategorySet,
    https_blockpage::BlockedDomains,
    policy::{WebRules, policy_digest, validate_assignment, validate_policy},
    runtime::StopSignal,
};
use serde_json::{Value, json};
use std::{
    io::{Read, Write},
    net::{TcpListener, TcpStream},
    sync::Arc,
    time::Duration,
};

const LOGO: &str = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg==";

fn custom() -> Value {
    json!({
        "organization": "Test & Lab", "title": "No <entry>", "message": "Hello {host}\n\"<script>\"",
        "primary_color": "#Aa3300", "secondary_color": "#00bbcc",
        "contact": "Ask 'support'", "footer": "A & B", "logo_png": LOGO, "show_category": true
    })
}

fn apply(page: Value, blocked: &BlockedDomains) {
    let body = json!({"block_page":page,"web_filter":{"blocked_categories":["games"]}});
    let raw = json!({"vdom":"Test","version":1,"digest":policy_digest(body.as_object().unwrap()),"body":body});
    let policy = validate_assignment(&raw).unwrap();
    let cached = validate_assignment(&policy.raw).unwrap();
    blocked.replace(cached.web_filter().unwrap());
}

fn get(port: u16) -> String {
    let mut client = TcpStream::connect(("127.0.0.1", port)).unwrap();
    client.set_read_timeout(Some(Duration::from_secs(5))).unwrap();
    client.write_all(b"GET / HTTP/1.1\r\nHost: games.example\r\n\r\n").unwrap();
    let mut response = String::new();
    client.read_to_string(&mut response).unwrap();
    response
}

#[test]
fn policy_is_applied_offline_to_http_and_reset_on_release() {
    let port = TcpListener::bind(("127.0.0.1", 0)).unwrap().local_addr().unwrap().port();
    let stop = Arc::new(StopSignal::default());
    let blocked = Arc::new(BlockedDomains::default());
    blocked.categories().insert("games", CategorySet::from_domains(&["games.example".to_owned()]));
    apply(custom(), &blocked);
    let worker = blockpage::start(port, blocked.clone(), stop.clone()).unwrap();
    let page = get(port);
    for expected in [
        "<title>No &lt;entry&gt;</title>",
        "Test &amp; Lab",
        "Hello {host}",
        "&quot;&lt;script&gt;&quot;",
        "Ask &#x27;support&#x27;",
        "A &amp; B",
        "#Aa3300",
        "#00bbcc",
        "Category: Games",
        "<div class=\"host\">games.example</div>",
        "Content-Security-Policy: default-src 'none'",
    ] {
        assert!(page.contains(expected), "missing {expected}");
    }
    assert!(page.contains(&format!("data:image/png;base64,{LOGO}")));
    assert!(!page.contains("<script>") && !page.contains("https://"));
    let mut next = custom();
    next["show_category"] = json!(false);
    for field in ["contact", "footer", "logo_png"] {
        next.as_object_mut().unwrap().remove(field);
    }
    apply(next, &blocked);
    let hidden = get(port);
    assert!(hidden.contains("Test &amp; Lab") && !hidden.contains("Category:"));
    assert!(!hidden.contains("<img") && !hidden.contains("<footer>") && !hidden.contains("support"));
    assert!(blocked.contains("games.example"));
    blocked.replace(WebRules::default());
    let reset = get(port);
    assert!(reset.contains("<title>Access blocked</title>") && !reset.contains("Test &amp; Lab"));
    stop.stop();
    worker.join().unwrap();
}

#[test]
fn block_page_policy_rejects_invalid_or_unsafe_content_without_affecting_legacy_profiles() {
    assert!(validate_policy(&json!({})).is_ok());
    for bad in [json!(null), json!([]), json!({}), json!(false)] {
        assert!(validate_policy(&json!({"block_page":bad})).is_err());
    }
    for (field, bad) in [
        ("title", json!("  ")),
        ("organization", json!("Example\nLab")),
        ("message", json!("A\u{85}B")),
        ("primary_color", json!("#abc")),
        ("secondary_color", json!("#111111;url(x)")),
        ("show_category", json!(1)),
        ("extra", json!("unexpected")),
        ("contact", json!(null)),
        ("logo_png", json!("https://invalid.example/image.png")),
        ("logo_png", json!("PHN2Zy8+")),
        ("logo_png", json!(format!("{LOGO}\n"))),
        ("logo_png", json!(LOGO.replace("AAAAEAAAAB", "AAAAEAAAAC"))),
        ("logo_png", json!("A".repeat(65540))),
    ] {
        let mut data = custom();
        data[field] = bad;
        assert!(validate_policy(&json!({"block_page":data})).is_err(), "{field}");
    }
    for (field, limit) in [("title", 100), ("organization", 100), ("message", 500), ("contact", 160), ("footer", 160)] {
        let mut data = custom();
        data[field] = json!("é".repeat(limit));
        assert!(validate_policy(&json!({"block_page":data})).is_ok(), "{field}");
        data[field] = json!("é".repeat(limit + 1));
        assert!(validate_policy(&json!({"block_page":data})).is_err(), "{field}");
    }
}
