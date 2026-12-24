"""The Windows shell, installer and session component share the Relay icon."""

import ctypes
import os
import struct
import xml.etree.ElementTree as ET
from pathlib import Path

import pytest

AGENT = Path(__file__).resolve().parents[1] / "agent-rs"
PRODUCT = "OpenEMS Endpoint Agent"


def test_windows_product_identity():
    package = ET.parse(AGENT / "installer/openems-agent.wxs").find("{*}Package")  # noqa: S314 - fixed, checked-in WiX source
    assert package.get("Name") == PRODUCT
    assert package.get("UpgradeCode") == "0C684B18-7540-4865-9516-567A9E81AA61"
    service = package.find(".//{*}ServiceInstall")
    assert service.get("Name") == "openems-agent"
    assert service.get("DisplayName") == PRODUCT
    icon_id = package.find("{*}Property[@Id='ARPPRODUCTICON']").get("Value")
    assert package.find(f"{{*}}Icon[@Id='{icon_id}']").get("SourceFile").endswith("relay.ico")


def test_shell_icon_follows_the_installed_agent_and_product_lifetime():
    root = ET.parse(AGENT / "installer/openems-agent.wxs")  # noqa: S314 - fixed, checked-in WiX source
    component = root.find(".//{*}Component[@Id='AgentExecutable']")
    assert component.get("Permanent", "no") == "no"
    assert component.find("{*}File[@Id='AgentExe']").get("KeyPath") == "yes"
    icon = component.find("{*}RegistryValue[@Name='DisplayIcon']")
    assert icon is not None, "Installed apps needs a DisplayIcon even if MSI publishes ARPPRODUCTICON"
    assert icon.get("Root") == "HKLM"
    assert icon.get("Key") == r"Software\Microsoft\Windows\CurrentVersion\Uninstall\[ProductCode]"
    assert icon.get("Type") == "string"
    assert icon.get("Value") == '"[#AgentExe]",0'


def test_relay_icon_covers_small_and_high_dpi_views():
    icon = (AGENT / "assets/relay.ico").read_bytes()
    reserved, kind, count = struct.unpack_from("<HHH", icon)
    assert (reserved, kind) == (0, 1)
    sizes = set()
    for i in range(count):
        width, height, _, _, _, depth, length, offset = struct.unpack_from("<4B2H2I", icon, 6 + i * 16)
        assert width == height and depth == 32
        assert offset + length <= len(icon)
        sizes.add(width or 256)
    assert {16, 20, 24, 32, 48, 64, 128, 256} <= sizes


@pytest.mark.windows_only
@pytest.mark.skipif(os.name != "nt", reason="Requires Windows resource loader")
@pytest.mark.parametrize("filename", ["openems-agent.exe", "openems-session.exe"])
def test_branded_windows_binaries(filename):
    binary = AGENT / "target/release" / filename
    if not binary.is_file() and not os.getenv("OPENEMS_REQUIRE_NATIVE_AGENT"):
        pytest.skip("Build the release binaries first")
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel.LoadLibraryExW.restype = ctypes.c_void_p
    # LOAD_LIBRARY_AS_DATAFILE only reads resources and never runs code.
    module = ctypes.c_void_p(kernel.LoadLibraryExW(str(binary), None, 2))
    assert module.value, ctypes.get_last_error()
    try:
        kernel.FindResourceW.restype = ctypes.c_void_p
        assert kernel.FindResourceW(module, 101, 14), f"Missing Relay RT_GROUP_ICON in {filename}"
    finally:
        assert kernel.FreeLibrary(module)
