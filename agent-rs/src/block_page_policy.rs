//! Offline block-page policy. The renderer can only see validated text, colors and a bounded static PNG.
use crate::error::{AgentError, Result};
use base64::{Engine, engine::general_purpose::STANDARD};
use serde::Deserialize;
use serde_json::Value;
use std::io::Cursor;

#[derive(Debug, Clone, Deserialize)]
#[serde(deny_unknown_fields)]
pub(crate) struct BlockPage {
    pub organization: String,
    pub title: String,
    pub message: String,
    #[serde(default)]
    pub contact: String,
    #[serde(default)]
    pub footer: String,
    pub primary_color: String,
    pub secondary_color: String,
    #[serde(default)]
    pub logo_png: String,
    pub show_category: bool,
}

impl Default for BlockPage {
    fn default() -> Self {
        Self {
            organization: "OpenEMS".into(),
            title: "Access blocked".into(),
            message: "Your organization has blocked access to this site.".into(),
            contact: "Contact your IT team if you need access.".into(),
            footer: "OpenEMS".into(),
            primary_color: "#087e72".into(),
            secondary_color: "#13b89b".into(),
            logo_png: String::new(),
            show_category: true,
        }
    }
}

impl BlockPage {
    pub fn parse(value: &Value) -> Result<Self> {
        let invalid = || AgentError::Policy("invalid block_page".into());
        if !value.is_object() {
            return Err(invalid());
        }
        let page = Self::deserialize(value).map_err(|_| invalid())?;
        for (text, limit, required, multiline) in [
            (&page.organization, 100, true, false),
            (&page.title, 100, true, false),
            (&page.message, 500, true, true),
            (&page.contact, 160, false, false),
            (&page.footer, 160, false, false),
        ] {
            if required && text.trim().is_empty()
                || text.chars().count() > limit
                || text.chars().any(|c| c.is_control() && !(multiline && c == '\n'))
            {
                return Err(invalid());
            }
        }
        for color in [&page.primary_color, &page.secondary_color] {
            if color.len() != 7 || !color.starts_with('#') || !color[1..].bytes().all(|b| b.is_ascii_hexdigit()) {
                return Err(invalid());
            }
        }
        if !page.logo_png.is_empty() && !valid_logo(&page.logo_png) {
            return Err(invalid());
        }
        Ok(page)
    }
}

fn valid_logo(encoded: &str) -> bool {
    const MAX_BYTES: usize = 48 * 1024;
    if encoded.len() > MAX_BYTES / 3 * 4 {
        return false;
    }
    let Ok(data) = STANDARD.decode(encoded) else { return false };
    if data.len() > MAX_BYTES || !static_chunks(&data) {
        return false;
    }
    let mut options = png::DecodeOptions::default();
    options.set_ignore_checksums(false);
    options.set_skip_ancillary_crc_failures(false);
    options.set_ignore_text_chunk(true);
    options.set_ignore_iccp_chunk(true);
    let mut decoder = png::Decoder::new_with_options(Cursor::new(data), options);
    decoder.set_limits(png::Limits { bytes: 8 * 1024 * 1024 });
    let Ok(info) = decoder.read_header_info() else { return false };
    if !(1..=1024).contains(&info.width) || !(1..=512).contains(&info.height) {
        return false;
    }
    let Ok(mut reader) = decoder.read_info() else { return false };
    // Decode one row at a time. Do not retain uncompressed pixels in the policy.
    loop {
        match reader.next_interlaced_row() {
            Ok(Some(_)) => {}
            Ok(None) => return reader.finish().is_ok(),
            Err(_) => return false,
        }
    }
}

// PNG decoders can accept animations, unknown extensions and bytes after IEND.
// Reject those envelopes before handing the compressed stream to the decoder.
fn static_chunks(data: &[u8]) -> bool {
    let Some(mut chunks) = data.strip_prefix(b"\x89PNG\r\n\x1a\n") else { return false };
    while let [a, b, c, d, kind @ ..] = chunks {
        let size = u32::from_be_bytes([*a, *b, *c, *d]) as usize;
        if kind.len() < 8 || size > kind.len() - 8 {
            return false;
        }
        let name = &kind[..4];
        match name {
            b"IEND" => return size == 0 && kind.len() == 8,
            b"acTL" | b"fcTL" | b"fdAT" => return false,
            b"IHDR" | b"IDAT" | b"PLTE" => {}
            _ if name[0].is_ascii_lowercase() && name.iter().all(u8::is_ascii_alphabetic) => {}
            _ => return false,
        }
        chunks = &kind[8 + size..];
    }
    false
}
