"""Read the shared desktop version without importing or executing the application."""

from pathlib import Path
import re


def read_version(metadata: Path) -> str:
    source = metadata.read_text(encoding="utf-8")
    declarations = re.findall(r"^__version__[ \t]*=(.*)$", source, re.MULTILINE)
    if len(declarations) != 1:
        raise ValueError("Expected exactly one release version declaration")
    match = re.fullmatch(r"""(['"])((?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*))\1""",
                         declarations[0].strip())
    if not match:
        raise ValueError("Expected a literal three-part release version")
    version = match.group(2)
    major, minor, patch = map(int, version.split("."))
    if major > 255 or minor > 255 or patch >= 65535:
        raise ValueError("Release and upgrade versions must fit the MSI version fields")
    return version


if __name__ == "__main__":
    try:
        print(read_version(Path(__file__).resolve().parents[1] / "app/__init__.py"))
    except (OSError, ValueError) as error:
        raise SystemExit(f"Cannot read release version: {error}") from error
