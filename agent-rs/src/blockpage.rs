//! Offline HTTP and HTTPS responses for domains redirected to loopback.
use crate::block_page_policy::BlockPage;
use crate::error::Result;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::Arc;
use std::thread::JoinHandle;
use std::time::Duration;

use crate::https_blockpage::BlockedDomains;
use crate::runtime::StopSignal;

const SHIELD: &str = r#"<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6Z"/><path d="m8 12 3 3 5-6"/></svg>"#;

fn escape_html(text: &str) -> String {
    text.chars().fold(String::with_capacity(text.len()), |mut out, character| {
        match character {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#x27;"),
            other => out.push(other),
        }
        out
    })
}

pub fn render(host: &str, category: Option<&str>) -> String {
    render_policy(&BlockPage::default(), host, category)
}

pub(crate) fn render_policy(page: &BlockPage, host: &str, category: Option<&str>) -> String {
    let host = if host.is_empty() { "this site".to_owned() } else { escape_html(host) };
    let category = category
        .filter(|_| page.show_category)
        .map_or_else(String::new, |label| format!("<div class=\"category\">Category: {}</div>", escape_html(label)));
    let contact =
        if page.contact.is_empty() { String::new() } else { format!("<p>{}</p>", escape_html(&page.contact)) };
    let footer =
        if page.footer.is_empty() { String::new() } else { format!("<footer>{}</footer>", escape_html(&page.footer)) };
    let logo = if page.logo_png.is_empty() {
        SHIELD.to_owned()
    } else {
        format!("<img src=\"data:image/png;base64,{}\" alt=\"\">", page.logo_png)
    };
    // A single formatting pass keeps placeholder-like text inside user-supplied values literal.
    format!(
        include_str!("blockpage.html"),
        organization = escape_html(&page.organization),
        title = escape_html(&page.title),
        message = escape_html(&page.message),
        primary = page.primary_color,
        secondary = page.secondary_color,
        logo = logo,
        host = host,
        category = category,
        contact = contact,
        footer = footer
    )
}

pub(crate) fn response(status: &str, body: &str) -> String {
    format!(
        "HTTP/1.1 {status}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\n\
         Content-Security-Policy: default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'\r\n\
         Referrer-Policy: no-referrer\r\nX-Content-Type-Options: nosniff\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{body}",
        body.len()
    )
}

pub(crate) fn english_category(id: &str) -> Option<&'static str> {
    let label = match id {
        "adult" => "Adult content",
        "dating" => "Dating",
        "gambling" => "Gambling",
        "malware" => "Malware",
        "phishing" => "Phishing",
        "hacking" => "Hacking",
        "proxy" => "VPN and proxies",
        "drugs" => "Drugs",
        "violence" => "Violence and hate",
        "weapons" => "Dangerous materials",
        "warez" => "Piracy",
        "games" => "Games",
        "streaming" => "Audio and video",
        "filehosting" => "File hosting and downloads",
        "social" => "Social media",
        "chat" => "Chat and messaging",
        "webmail" => "Webmail",
        "shopping" => "Shopping",
        "sports" => "Sports",
        "press" => "News",
        "ads" => "Advertising",
        "ai" => "Artificial intelligence",
        "bank" => "Banking",
        "financial" => "Financial services",
        "jobsearch" => "Jobs",
        "webhosting" => "Web hosting",
        "celebrity" => "Celebrities",
        _ => return None,
    };
    Some(label)
}

fn host_header(request: &str) -> String {
    request
        .lines()
        .find_map(|line| {
            line.split_once(':')
                .filter(|(name, _)| name.trim().eq_ignore_ascii_case("host"))
                .map(|(_, value)| value.trim())
        })
        .map(|value| {
            value
                .rsplit_once(':')
                .filter(|(_, port)| port.chars().all(|c| c.is_ascii_digit()))
                .map_or(value, |(host, _)| host)
        })
        .unwrap_or_default()
        .chars()
        .take(253)
        .collect()
}

fn serve(mut stream: TcpStream, blocked: &BlockedDomains) {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
    let _ = stream.set_write_timeout(Some(Duration::from_secs(5)));
    let mut buffer = [0u8; 8192];
    let length = stream.read(&mut buffer).unwrap_or(0);
    let request = String::from_utf8_lossy(&buffer[..length]);
    let host = host_header(&request);
    let body = blocked.blocked_page(&host).unwrap_or_else(|| render(&host, None));
    let response = response("200 OK", &body);
    let _ = stream.write_all(response.as_bytes());
}

/// Bind before returning so callers can report startup failures.
pub fn start(port: u16, blocked: Arc<BlockedDomains>, stop: Arc<StopSignal>) -> Result<JoinHandle<()>> {
    let listener = TcpListener::bind(("127.0.0.1", port))?;
    listener.set_nonblocking(true)?;
    Ok(std::thread::Builder::new().name("openems-blockpage".into()).spawn(move || {
        std::thread::scope(|scope| {
            for _ in 0..4 {
                let listener = &listener;
                let stop = &stop;
                let blocked = &blocked;
                scope.spawn(move || {
                    while !stop.is_stopped() {
                        match listener.accept() {
                            Ok((stream, _)) => {
                                if stream.set_nonblocking(false).is_ok() {
                                    serve(stream, blocked);
                                }
                            }
                            Err(_) => {
                                stop.wait(Duration::from_millis(200));
                            }
                        }
                    }
                });
            }
        });
    })?)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn page_is_branded_offline_and_escapes_hosts() {
        let page = render("<script>alert(1)</script>", None);
        assert!(page.contains("Access blocked") && page.contains("#087e72") && page.contains("#13b89b"));
        assert!(page.contains("<footer>OpenEMS</footer>") && page.contains("<header><svg"));
        assert!(page.contains("Your organization has blocked access to this site."));
        assert!(page.contains("Contact your IT team if you need access."));
        assert!(!page.contains("RSM"));
        assert!(page.contains("&lt;script&gt;") && !page.contains("<script>"));
        assert!(!page.contains("http://") && !page.contains("https://"));
    }

    #[test]
    fn serves_the_page_for_any_host() {
        let stop = Arc::new(StopSignal::default());
        let probe = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = probe.local_addr().unwrap().port();
        drop(probe);
        let worker = start(port, Arc::new(BlockedDomains::default()), Arc::clone(&stop)).unwrap();
        let mut client = TcpStream::connect(("127.0.0.1", port)).unwrap();
        client.write_all(b"GET /x HTTP/1.1\r\nHost: blocked.example:80\r\n\r\n").unwrap();
        let mut response = String::new();
        client.read_to_string(&mut response).unwrap();
        assert!(response.starts_with("HTTP/1.1 200 OK") && response.contains("blocked.example"));
        stop.stop();
        worker.join().unwrap();
    }
}
