"""Use readable English URLs and keep the original Portuguese deep links."""

import json
from html.parser import HTMLParser
from pathlib import Path


SLUGS = {
    "index": "",
    "inicio": "quickstart",
    "windows": "install-windows",
    "linux": "install-linux",
    "macos": "install-macos",
    "grupos": "groups",
    "inventario": "inventory",
    "personalizacao": "branding",
    "dominios": "web-filter",
    "categorias": "categories",
    "youtube": "youtube-test",
    "aplicativos": "applications",
    "usb": "usb-storage",
    "diagnostico": "troubleshooting",
    "api": "automation",
    "desenvolvimento": "development",
    "contribuicao": "contributing",
    "releases": "release-notes",
}


def on_files(files, config):
    for file in files.documentation_pages():
        if file.src_uri.startswith("en/"):
            slug = SLUGS[file.name]
            file.dest_uri = f"{slug}/index.html" if slug else "index.html"
        elif file.src_uri == "index.md":
            file.dest_uri = "pt-br/index.html"


def on_page_context(context, page, config, nav):
    english = page.file.src_uri.startswith("en/")
    section = nav.items[0 if english else 1]
    pages = [item for group in section.children for item in group.children]
    index = pages.index(page)
    alternate = next(item for item in nav.pages if item.file.name == page.file.name and item != page)
    context.update(
        en=english,
        edition=section,
        alternate=alternate,
        home=pages[0],
        previous=pages[index - 1] if index else None,
        following=pages[index + 1] if index + 1 < len(pages) else None,
    )
    return context



class SearchText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.words = []

    def handle_data(self, data):
        self.words.extend(data.split())


def on_post_build(config):
    """Serve plain text snippets to both language editions."""
    path = Path(config.site_dir) / "search" / "search_index.json"
    index = json.loads(path.read_text(encoding="utf-8"))
    for doc in index["docs"]:
        parser = SearchText()
        parser.feed(doc["text"])
        parser.close()
        doc["text"] = " ".join(parser.words)
    path.write_text(json.dumps(index, ensure_ascii=False), encoding="utf-8")
