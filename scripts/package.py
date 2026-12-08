"""Create the ZIP to upload to the Chrome Web Store."""

import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]


def main():
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    action = manifest["action"]
    files = {
        "manifest.json",
        "LICENSE",
        "popup.css",
        "icons/paste-flow.svg",
        "theme/paper-garden.css",
        "theme/VERSION",
        "theme/LICENSE",
        action["default_popup"],
        *action["default_icon"].values(),
        *manifest["icons"].values(),
    }
    files.update(path.relative_to(ROOT).as_posix() for path in (ROOT / "theme").rglob("*")
                 if path.is_file() and not path.name.startswith("."))
    for script in manifest["content_scripts"]:
        files.update(script["js"])

    missing = sorted(path for path in files if not (ROOT / path).is_file())
    if missing:
        raise SystemExit(f"Missing release files: {', '.join(missing)}")

    output = ROOT / "dist" / f"vee-{manifest['version']}.zip"
    output.parent.mkdir(exist_ok=True)
    with ZipFile(output, "w", compression=ZIP_DEFLATED) as archive:
        for path in sorted(files):
            archive.write(ROOT / path, arcname=path)
    print(output.relative_to(ROOT))


if __name__ == "__main__":
    main()
