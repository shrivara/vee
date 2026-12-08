<p align="center"><img src="icons/icon-128.png" width="72" height="72" alt=""></p>
<h1 align="center">Vee</h1>
<p align="center">Paste is unlocked. No setup or clipboard permissions.</p>
<p align="center"><a href="#install-locally">Install</a> · <a href="#how-it-works">How it works</a> · <a href="PRIVACY.md">Privacy</a></p>

<p align="center"><img src="docs/popup.png" width="344" alt="Vee’s yellow popup with a folded-paper courier and the message Paste is unlocked"></p>

Named for the V in Ctrl+V and ⌘V, Vee lets you paste into standard text fields even when a website tries to block it. It’s a Manifest V3 extension for Chromium 121 and newer.

## Install locally

1. Open `chrome://extensions` (or your Chromium browser’s extensions page).
2. Turn on **Developer mode**, click **Load unpacked**, and select this project directory.
3. After an update, click **Reload** for the extension and refresh any web pages you already had open.

To use it on `file://` pages, enable **Allow access to file URLs** in the extension’s details.

## How it works

Vee runs before page scripts and stops paste-related events from reaching page handlers on visible, editable native controls. The browser still performs the paste; Vee never reads the clipboard. It leaves custom editors and their hidden inputs alone. It does not enable paste in read-only fields, on protected browser pages, or on sites where extension access is disabled.

## Test and package

Run from the project directory:

```sh
node --test test/content.test.cjs
python3 scripts/package.py
```

The tests require Node.js 20 or later and have no dependencies. The packaging script writes `dist/vee-<version>.zip` with `manifest.json` at its root. The ZIP includes only the extension’s runtime files and licenses.

For a browser smoke test, run `python3 -m http.server 8000 --bind 127.0.0.1` and open <http://127.0.0.1:8000/test/blocked-paste.html>. Verify the native field blocks paste with the extension disabled, then enable the extension and refresh. The native field should accept shortcut and context-menu paste, and the custom editor should still handle paste itself. Open the toolbar popup to check that its bundled illustration and fonts load.

## Privacy and design

See the [privacy policy](PRIVACY.md) for the reason the extension runs on all pages and what data it accesses.

The popup uses [Sidecut](https://github.com/shrivara/sidecut-theme), a theme inspired by [Panic](https://panic.com/). See the [bundled version](theme/VERSION). The yellow banner stars Vee, the original folded-paper courier. [Bricolage Grotesque](theme/fonts/Bricolage-Grotesque-OFL.txt) and [Source Sans 3](theme/fonts/Source-Sans-3-OFL.txt) are bundled locally under the SIL Open Font License.
