"""Production React bundle against a real disposable API, without an installed agent."""

from __future__ import annotations

import re
import csv
import io
from pathlib import Path

import pytest
from playwright.sync_api import expect, sync_playwright

from app.models import RegisterRequest
from tests.test_agent_integration import live_server
from tests.test_native_agent import INVITATION


@pytest.fixture(scope="module")
def browser():
    assert (Path(__file__).resolve().parents[1] / "app/panel_dist/index.html").is_file(), "Run npm run build in web first"
    with sync_playwright() as playwright, playwright.chromium.launch(headless=True) as instance:
        yield instance


@pytest.fixture
def page(browser):
    with browser.new_context(viewport={"width": 1440, "height": 1000}) as context:
        yield context.new_page()


@pytest.fixture
def server():
    with live_server() as (service, origin, client):
        client.post("/api/v1/profiles/Default", json={
            "web_filter": {"blocked": ["old.example"]}, "app_control": {"blocked": ["legacy.exe"]},
            "usb_control": {"default_action": "allow", "rules": []},
        }).raise_for_status()
        endpoint = service.register(RegisterRequest(devid="browser-pc", hostname="Browser PC", invitation=INVITATION))
        client.post("/api/v1/admins", json={"username": "reader", "password": "reader-test-password", "role": "viewer"}).raise_for_status()
        yield service, origin, client, endpoint


def login(page, origin, username="operator", password="e2e-test-password", path="/panel/"):
    page.goto(origin + path)
    page.get_by_role("combobox", name=re.compile(r"^(Language|Idioma)$")).select_option("pt-BR")
    page.get_by_label("Usuário", exact=True).fill(username)
    page.get_by_label("Senha", exact=True).fill(password)
    page.get_by_role("button", name="Entrar", exact=True).click()
    expect(page.get_by_role("banner").get_by_role("button", name=re.compile(username))).to_be_visible()


def test_language_choice_survives_navigation_and_reload(page, server):
    _, origin, _, _ = server
    page.set_default_timeout(5000)
    login(page, origin)
    expect(page.locator("html")).to_have_attribute("lang", "pt-BR")
    page.get_by_role("combobox", name="Idioma", exact=True).select_option("en")
    page.get_by_role("link", name="Devices", exact=True).click()
    expect(page.get_by_role("button", name="Open browser-pc", exact=True)).to_be_visible()
    page.reload()
    expect(page.locator("html")).to_have_attribute("lang", "en")
    expect(page.get_by_role("heading", name="Devices", exact=True)).to_be_visible()
    page.get_by_role("combobox", name="Language", exact=True).select_option("pt-BR")
    page.reload()
    expect(page.get_by_role("heading", name="Dispositivos", exact=True)).to_be_visible()


def test_real_cookie_login_error_and_csrf_logout(page, server):
    _, origin, _, _ = server
    page.goto(origin + "/panel/")
    language = page.get_by_role("combobox", name=re.compile(r"^(Language|Idioma)$"))
    if language.input_value() == "pt-BR":
        expect(page.get_by_role("heading", name="Entrar", exact=True)).to_be_visible()
        language.select_option("en")
    expect(page.get_by_role("heading", name="Sign in", exact=True)).to_be_visible()
    page.get_by_label("Username", exact=True).fill("operator")
    page.get_by_label("Password", exact=True).fill("incorrect-password")
    page.get_by_role("button", name="Sign in", exact=True).click()
    expect(page.get_by_role("alert")).to_contain_text("Invalid username or password")
    page.get_by_label("Password", exact=True).fill("e2e-test-password")
    page.get_by_role("button", name="Sign in", exact=True).click()
    expect(page.get_by_role("heading", name="Overview", exact=True)).to_be_visible()
    assert any(cookie["name"] == "openems_session" and cookie["httpOnly"] for cookie in page.context.cookies())
    keys = set(page.evaluate("Object.keys(localStorage)"))
    assert keys <= {"openems-theme", "openems-locale"}, "credentials must not be stored in JavaScript storage"
    assert page.evaluate("localStorage.getItem('openems-locale')") in (None, "en")
    page.get_by_role("button", name=re.compile("operator")).click()
    with page.expect_request("**/api/v1/auth/logout") as request:
        page.get_by_role("menuitem", name="Sign out").click()
    assert request.value.headers.get("x-csrf-token")
    expect(page.get_by_role("heading", name="Sign in", exact=True)).to_be_visible()


def test_real_policy_publication_preserves_other_sections_and_uses_csrf(page, server):
    service, origin, client, endpoint = server
    login(page, origin, path="/panel/policies/web")
    expect(page.get_by_role("table", name="Regras de domínio")).to_contain_text("old.example")
    page.get_by_role("button", name="Editar old.example", exact=True).click()
    dialog = page.get_by_role("dialog", name="Editar domínio")
    field = dialog.get_by_role("textbox", name="Domínio", exact=True)
    expect(field).to_have_value("old.example")
    field.fill("https://invalid.example/path")
    dialog.get_by_role("button", name="Salvar domínio", exact=True).click()
    expect(page.get_by_role("alert")).to_contain_text("domínio válido")
    field.fill("new.example")
    dialog.get_by_label("Tipo", exact=True).select_option("wildcard")
    dialog.get_by_role("button", name="Salvar domínio", exact=True).click()
    page.get_by_role("button", name="Regra avançada", exact=True).click()
    dialog = page.get_by_role("dialog", name="Regra avançada")
    dialog.get_by_label("Domínio", exact=True).fill("safe.new.example")
    dialog.get_by_label("Ação", exact=True).select_option("allow")
    dialog.get_by_role("button", name="Salvar domínio", exact=True).click()
    page.get_by_role("button", name="Mover safe.new.example para cima", exact=True).click()
    page.get_by_label("Importar CSV", exact=True).set_input_files({
        "name": "domains.csv", "mimeType": "text/csv",
        "buffer": b"domain,type,action\r\nwatch.example,simple,log\r\n",
    })
    preview = page.get_by_role("dialog", name="Prévia da importação")
    expect(preview).to_contain_text("watch.example")
    preview.get_by_role("button", name="Importar 1 domínio", exact=True).click()
    with page.expect_download() as download:
        page.get_by_role("button", name="Exportar CSV", exact=True).click()
    downloaded = Path(download.value.path()).read_text(encoding="utf-8-sig")
    assert list(csv.reader(io.StringIO(downloaded))) == [
        ["domain", "type", "action"], ["safe.new.example", "simple", "allow"],
        ["new.example", "wildcard", "block"], ["watch.example", "simple", "monitor"],
    ]
    publish = page.get_by_role("button", name="Publicar política", exact=True)
    publish.click()
    expect(page.get_by_role("alert")).to_contain_text("web-filter:dns")
    assert service.get_profile("Default").version == 1
    endpoint.host_tags = ["web-filter:actions", "web-filter:domain-rules:v1", "web-filter:monitor", "web-filter:dns"]
    service._store.upsert(endpoint)
    publish.click()
    review = page.get_by_role("dialog")
    expect(review).to_contain_text("Default")
    page.keyboard.press("Escape")
    expect(review).not_to_be_visible()
    expect(page.get_by_role("table", name="Regras de domínio")).to_contain_text("watch.example")
    publish.click()
    confirm = review.get_by_role("button", name="Confirmar publicação", exact=True)
    expect(confirm).to_be_visible()
    original = next(item for item in client.get("/api/v1/profiles").json() if item["vdom"] == "Default")
    assert original["version"] == 1
    with page.expect_request(re.compile(r"/api/v1/profiles/Default$")) as request:
        confirm.click()
    assert request.value.headers.get("x-csrf-token")
    assert request.value.headers.get("if-match") == original["digest"]
    expect(page.get_by_role("status")).to_contain_text("v2 publicado")
    profile = next(item for item in client.get("/api/v1/profiles").json() if item["vdom"] == "Default")
    assert profile["body"]["web_filter"]["domain_rules"] == [
        {"domain": "safe.new.example", "type": "simple", "action": "allow"},
        {"domain": "new.example", "type": "wildcard", "action": "block"},
        {"domain": "watch.example", "type": "simple", "action": "monitor"},
    ]
    assert profile["body"]["web_filter"]["blocked"] == []
    assert profile["body"]["app_control"] == {"blocked": ["legacy.exe"]}
    assert profile["body"]["usb_control"] == {"default_action": "allow", "rules": []}


def test_simple_site_block_survives_tab_changes_and_preserves_legacy_rules(page, server):
    _, origin, client, _ = server
    login(page, origin, path="/panel/policies/web")
    expect(page.get_by_role("tab", name="Domínios", exact=True, selected=True)).to_be_visible()
    page.get_by_role("button", name="Bloquear site", exact=True).click()
    dialog = page.get_by_role("dialog", name="Bloquear site")
    dialog.get_by_label("Domínio", exact=True).fill("www.NEW.example")
    dialog.get_by_role("button", name="Adicionar ao rascunho", exact=True).click()
    for tab in ("Categorias", "SafeSearch", "Horários", "Domínios"):
        page.get_by_role("tab", name=tab, exact=True).click()
        expect(page.get_by_role("tab", selected=True)).to_have_accessible_name(tab)
    expect(page.get_by_role("row").filter(has_text="new.example")).to_contain_text("Rascunho")
    page.get_by_role("button", name="Publicar política", exact=True).click()
    page.get_by_role("button", name="Confirmar publicação", exact=True).click()
    expect(page.get_by_role("status")).to_contain_text("v2 publicado")
    profile = next(item for item in client.get("/api/v1/profiles").json() if item["vdom"] == "Default")
    assert profile["body"]["web_filter"]["blocked"] == ["old.example", "new.example"]
    page.reload()
    expect(page.get_by_role("table", name="Regras de domínio")).to_contain_text("new.example")


def test_real_rule_editor_roundtrips_condition_types(page, server):
    _, origin, client, _ = server
    rule = {"id": "mixed-rule", "target_vdom": "Strict", "priority": 10, "enabled": True, "conditions": [
        {"field": "os", "op": "in", "value": ["win32", "linux"]},
        {"field": "hostname", "op": "contains", "value": "Browser"},
    ]}
    client.post("/api/v1/assignment_rules", json=rule).raise_for_status()
    login(page, origin, path="/panel/groups")
    page.get_by_role("button", name="Regras automáticas", exact=True).click(timeout=5000)
    page.get_by_role("button", name="Editar regra mixed-rule", exact=True).click()
    expect(page.get_by_role("textbox", name="Valor da condição 1", exact=True)).to_have_value("win32\nlinux")
    page.get_by_role("textbox", name="Valor da condição 2", exact=True).fill("Changed")
    page.get_by_role("button", name="Salvar regra", exact=True).click()
    expect(page.get_by_role("status")).to_contain_text("mixed-rule salva")
    stored = client.get("/api/v1/assignment_rules").json()[0]
    assert stored["conditions"][0]["value"] == ["win32", "linux"]
    assert stored["conditions"][1]["value"] == "Changed"


def test_endpoint_strings_are_text_and_failed_ack_is_visible(page, server):
    service, origin, _, endpoint = server
    endpoint.hostname = "<img src=x onerror=window.__injected=true>"
    service._store.upsert(endpoint)
    profile = service.get_profile("Default")
    with pytest.raises(ValueError):
        service.ack_config(endpoint.client_id, profile.version, vdom="Default", digest="bad")
    login(page, origin, path="/panel/endpoints")
    row = page.get_by_role("row").filter(has=page.get_by_role("button", name="Abrir browser-pc", exact=True))
    expect(row.get_by_text("Pendente", exact=True)).to_be_visible()
    assert row.locator("img").count() == 0
    assert page.evaluate("window.__injected === undefined")
    service.ack_config(endpoint.client_id, profile.version, vdom="Default", digest=profile.digest)
    page.reload()
    expect(row.get_by_text("Aplicada", exact=True)).to_be_visible()
    service.ack_config(endpoint.client_id, profile.version, vdom="Default", digest=profile.digest,
                       success=False, error="controlled enforcement failure")
    page.reload()
    expect(row.get_by_text("Erro", exact=True)).to_be_visible()
    page.get_by_role("button", name="Abrir browser-pc", exact=True).click()
    expect(page.get_by_role("dialog")).to_contain_text("controlled enforcement failure")


def test_viewer_has_no_policy_writes_and_mobile_navigation_retains_theme(page, server):
    _, origin, _, _ = server
    login(page, origin, "reader", "reader-test-password", "/panel/policies/web")
    expect(page.get_by_role("table", name="Regras de domínio")).to_contain_text("old.example")
    search = page.get_by_label("Buscar domínio", exact=True)
    expect(search).to_be_enabled()
    search.fill("other.example")
    expect(page.get_by_role("row").filter(has_text="old.example")).to_have_count(0)
    search.clear()
    expect(page.get_by_role("table", name="Regras de domínio")).to_contain_text("old.example")
    assert page.get_by_role("button", name="Bloquear site", exact=True).count() == 0
    assert page.get_by_role("button", name="Regra avançada", exact=True).count() == 0
    assert page.get_by_label("Importar CSV", exact=True).count() == 0
    assert page.get_by_role("button", name="Publicar política", exact=True).count() == 0
    page.set_viewport_size({"width": 390, "height": 844})
    page.get_by_role("button", name="Ativar modo escuro", exact=True).click()
    page.reload()
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    page.get_by_role("button", name="Abrir navegação", exact=True).focus()
    page.keyboard.press("Enter")
    navigation = page.get_by_role("navigation", name="Navegação móvel", exact=True)
    navigation.get_by_role("link", name="Auditoria", exact=True).click()
    expect(page.get_by_role("heading", name="Auditoria", exact=True)).to_be_visible()
    expect(page.get_by_role("dialog")).not_to_be_visible()


def test_group_block_page_preview_publication_and_restore(page, server):
    _, origin, client, _ = server
    page.set_default_timeout(7000)
    login(page, origin, path="/panel/settings")
    preview = page.get_by_role("region", name="Prévia da página de bloqueio")
    expect(preview.get_by_text("Access blocked")).to_be_visible()
    page.get_by_role("button", name="Usar modelo RSM").click()
    image = preview.get_by_role("img", name="RSM Brasil")
    expect(image).to_be_visible()
    expect(image).to_have_js_property("complete", True)
    assert image.evaluate("node => node.naturalWidth") > 0
    page.get_by_label("Título", exact=True).fill("<strong>Restricted</strong>")
    expect(preview.get_by_text("<strong>Restricted</strong>")).to_be_visible()
    assert preview.locator("strong").count() == 0
    page.get_by_label("Exibir categoria", exact=True).uncheck()
    expect(preview.get_by_text("Category: Social media")).to_have_count(0)
    page.set_viewport_size({"width": 390, "height": 844})
    page.get_by_role("combobox", name="Idioma", exact=True).select_option("en")
    expect(page.get_by_label("Organization", exact=True)).to_have_value("RSM Brasil")
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    page.get_by_role("button", name="Publish policy").click()
    dialog = page.get_by_role("dialog", name="Review publication")
    expect(dialog).to_contain_text("Default")
    expect(dialog).to_contain_text("1.0.0")
    dialog.get_by_role("button", name="Confirm publication").click()
    expect(page.get_by_text("Profile Default v2", exact=False)).to_be_visible()
    saved = client.get("/api/v1/profiles").json()[0]
    assert saved["body"]["block_page"]["title"] == "<strong>Restricted</strong>"
    assert saved["body"]["block_page"]["show_category"] is False
    assert saved["body"]["block_page"]["logo_png"].startswith("iVBORw")
    assert saved["body"]["web_filter"]["blocked"] == ["old.example"]
    assert saved["body"]["app_control"]["blocked"] == ["legacy.exe"]
    page.reload()
    expect(page.get_by_label("Organization", exact=True)).to_have_value("RSM Brasil")
    page.get_by_role("button", name="Restore OpenEMS defaults").click()
    page.get_by_role("button", name="Publish policy").click()
    page.get_by_role("button", name="Confirm publication").click()
    expect(page.get_by_text("Profile Default v3", exact=False)).to_be_visible()
    assert "block_page" not in client.get("/api/v1/profiles").json()[0]["body"]
