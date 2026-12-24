"""Loopback-only HTTP block page. The last applied profile works offline."""

from __future__ import annotations

import html
import socket
import sys
from collections.abc import Callable
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

if __package__:
    from .policy import validate_block_page
else:
    from policy import validate_block_page

_DEFAULT = {
    "organization": "OpenEMS",
    "title": "Access blocked",
    "message": "Your organization has blocked access to this site.",
    "contact": "Contact your IT team if you need access.",
    "footer": "OpenEMS",
    "primary_color": "#087e72",
    "secondary_color": "#13b89b",
    "show_category": True,
}
_SHIELD = """<svg width="40" height="40" viewBox="0 0 24 24" stroke="currentColor"
  fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
  <path d="M12 2 3 6v6q0 7 9 10 9-3 9-10V6z"/><path d="m8 12 3 3 5-6"/></svg>"""

_PAGE = """<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<style>
  :root {{ --primary:{primary_color}; --secondary:{secondary_color}; --gray:#888b8d;
    --ink:#1f2428; --text:#515356; --line:#e7e9ec; --canvas:#f6f7f9; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; min-height:100vh; display:flex; flex-direction:column; background:var(--canvas);
    color:var(--text); font:16px/1.6 "Noto Sans","Segoe UI","Helvetica Neue",Arial,sans-serif; overflow-wrap:anywhere; }}
  .brandbar {{ display:flex; height:6px; }}
  .brandbar span:nth-child(1) {{ flex:1; background:var(--gray); }}
  .brandbar span:nth-child(2) {{ flex:2; background:var(--secondary); }}
  .brandbar span:nth-child(3) {{ flex:7; background:var(--primary); }}
  header {{ display:flex; flex-wrap:wrap; align-items:center; gap:12px; padding:24px 32px;
    color:var(--primary); font-weight:600; font-size:21px; }}
  header img {{ height:40px; max-width:160px; object-fit:contain; }}
  main {{ flex:1; display:flex; align-items:center; justify-content:center; padding:24px; }}
  .card {{ width:100%; max-width:600px; background:#fff; border:1px solid var(--line); border-radius:16px;
    padding:44px clamp(16px, 6vw, 40px); text-align:center; }}
  .badge {{ width:64px; height:64px; margin:0 auto 20px; border-radius:16px; background:#e7f6f3;
    display:flex; align-items:center; justify-content:center; }}
  h1 {{ margin:0; color:var(--ink); font-size:28px; font-weight:500; letter-spacing:-0.01em; }}
  .host {{ display:inline-block; max-width:100%; margin:16px 0 20px; padding:8px 14px; border-radius:10px;
    background:var(--canvas); border:1px solid var(--line); color:var(--ink); font:15px/1.4 Consolas,monospace; }}
  .category {{ margin:-8px 0 20px; color:var(--ink); font-weight:500; }}
  p {{ margin:0 auto; max-width:440px; white-space:pre-line; }}
  p + p {{ margin-top:8px; }}
  footer {{ padding:24px; text-align:center; font-size:13px; }}
</style></head>
<body>
  <div class="brandbar" aria-hidden="true"><span></span><span></span><span></span></div>
  <header>{logo}<span>{organization}</span></header>
  <main>
    <div class="card">
      <div class="badge" aria-hidden="true">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
          <rect x="4" y="10.5" width="16" height="10" rx="2.5" stroke="{primary_color}" stroke-width="1.8"/>
          <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="{primary_color}" stroke-width="1.8" stroke-linecap="round"/>
          <circle cx="12" cy="15.5" r="1.4" fill="{secondary_color}"/>
        </svg>
      </div>
      <h1>{title}</h1>
      <div class="host">{host}</div>
      {category}
      <p>{message}</p>
      {contact}
    </div>
  </main>
  {footer}
</body></html>
"""


def render(host: str, page: dict[str, Any] | None = None, category: str | None = None) -> bytes:
    if page is None:
        page = _DEFAULT
    validate_block_page(page)
    logo = page.get("logo_png")
    contact = page.get("contact")
    footer = page.get("footer")
    return _PAGE.format(
        host=html.escape(host or "this site"),
        logo=f'<img src="data:image/png;base64,{logo}" alt="">' if logo else _SHIELD,
        organization=html.escape(page["organization"]),
        title=html.escape(page["title"]),
        message=html.escape(page["message"]),
        category=f'<div class="category">Category: {html.escape(category)}</div>' if category and page["show_category"] else "",
        contact=f"<p>{html.escape(contact)}</p>" if contact else "",
        footer=f"<footer>{html.escape(footer)}</footer>" if footer else "",
        primary_color=page["primary_color"],
        secondary_color=page["secondary_color"],
    ).encode("utf-8")


class _Handler(BaseHTTPRequestHandler):
    server: _LocalHTTPServer

    def _serve(self) -> None:
        host = (self.headers.get("Host", "") or "").split(":")[0][:253]
        page = self.server.page_provider() if self.server.page_provider else None
        body = render(host, page)
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    do_GET = _serve

    def do_POST(self) -> None:
        self._serve()

    def log_message(self, *args) -> None:  # silence
        pass


class _LocalHTTPServer(ThreadingHTTPServer):
    page_provider: Callable[[], dict[str, Any] | None] | None = None
    allow_reuse_address = False
    allow_reuse_port = False

    def server_bind(self) -> None:
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def create_server(port: int = 80, bind: str = "127.0.0.1") -> _LocalHTTPServer:
    """Bind before starting the worker so callers can report startup failures."""
    return _LocalHTTPServer((bind, port), _Handler)


def serve(port: int = 80, bind: str = "127.0.0.1") -> None:
    with create_server(port, bind) as server:
        server.serve_forever()


if __name__ == "__main__":
    serve(int(sys.argv[1]) if len(sys.argv) > 1 else 80)
