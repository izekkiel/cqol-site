# Codex QoL website

![Codex QoL](website/readme.png)

[Codex QoL — Codex desktop widgets for Windows 11](https://izekiel.dev/cqol/) lets you track your context window, usage limits and subagents in floating widgets. Try the interactive demo with sample chats before downloading.

[Windows installer](https://github.com/izekkiel/cqol-site/releases/download/v0.2.9/CodexQoL-Setup-x64.exe) · [Portable ZIP](https://github.com/izekkiel/cqol-site/releases/download/v0.2.9/CodexQoL-win-x64.zip) · [Release notes](https://github.com/izekkiel/cqol-site/releases/tag/v0.2.9) · [SHA-256 checksums](https://github.com/izekkiel/cqol-site/releases/download/v0.2.9/Windows-SHA256SUMS.txt)

**Version 0.2.9 for Windows 11 x64** is an unsigned preview. Compare the download with its published checksum. Open **CodexQoL-Setup-x64.exe**, choose **Install**, then **Finish**. Setup adds the app to your Start menu. You can opt into a desktop shortcut. Remove the app through **Windows Settings → Apps → Installed apps**.

**New in 0.2.9** — Enable **Snipping tool** under Widgets. Click Snip and drag to select a region. Enhanced Mode can attach it to a verified local chat draft. Otherwise, paste with Ctrl+V. Closing the dashboard now keeps CQoL running until you choose **Exit** from the tray.

**Updating from an earlier version?** From 0.2.5 or later, open **Settings → Updates → Check for updates**. On older versions, save your work, quit Codex QoL from the system tray and run the latest installer once. In **Overview** or **Settings → Updates**, choose daily checks for GitHub releases, including previews. You can also check manually. GitHub receives standard request information such as your IP address. Update checks send no chat or usage data. You choose when to download the installer. Codex QoL checks it against GitHub’s SHA-256 digest and asks before starting Setup.

For the portable version, extract the whole ZIP and open **CodexQoL.exe**. Running Setup from the portable app installs a separate copy and leaves your ZIP folder untouched. Both downloads include .NET. The repository and GitHub’s automatic source archives contain the website code. The Windows downloads are separate release attachments.

This static site contains a local simulation. No production script reads desktop sessions, sends requests for visitor data or uses analytics. GitHub Pages logs visitor IP addresses for security as described in [its hosting documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

## Local preview

From the repository root use `node website/tools/preview.cjs` with Node 22 or 24. Open [the local preview](http://127.0.0.1:8173/cqol/) in a browser. Pass a port as the last argument to change it. The server binds to loopback. The source uses root-relative /cqol/ assets. The Pages build and portfolio proxy adapt them to their respective mount points. The unconfigured preview directs the GitHub and download controls to the local availability notice.

## Editing and testing

- `public/index.html` holds the page, FAQ and playground dialog.
- `public/samples.js` contains the fictional chats, project names, meter values and icons. The starting times are in seconds. `board.js` handles pointer, keyboard and panel behavior. `site.js` drives the tour, mobile menu, dialogs and theme controls.
- `site.css` and `widgets.css` are the styles. Keep the 64% context sample independent of the 42% hero sample.
- The full name, compact CQoL logo, favicon and social preview use the approved v1.1 brand assets. The lettering is outlined Space Grotesk SemiBold. The custom alpine scene was generated for this site. The self-hosted [Montserrat](https://github.com/google/fonts/tree/main/ofl/montserrat) typeface and [GitHub mark](https://github.com/primer/octicons) ship with their licenses in `public/assets`. The project license is included there too. No third-party code runs in a visitor's browser.
- Run `node website/tests/publish.cjs` to check the allowlist, origin guard, release options and root-relative URLs using disposable fixtures. Run `node website/tests/render.cjs` and `node website/tests/interactions.cjs` with Playwright available to Node. Set `CQOL_BROWSER` to a Chromium executable if the Playwright browser is unavailable. The tests open a temporary profile and write screenshots under `artifacts/Website`. The static site itself has no npm dependencies.

## GitHub Pages

1. Confirm the intended public repository, default branch, access and any existing site or custom domain. Preserve existing Pages settings. Stop for review if another deployment serves that URL.
2. Keep `website/` separate from desktop source and distribution artifacts. The workflow belongs at `.github/workflows/cqol-pages.yml`. Change the push branch to the verified default if needed. Select GitHub Actions in Settings → Pages following [GitHub's Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
3. The workflow builds a new `website/_site` from an explicit file list. It uses the repository identity and the Pages URL to set canonical metadata, social image URLs and GitHub links. It refuses unexpected domains. Only the generated directory is uploaded. Local checks can supply `PAGES_URL` and `GITHUB_REPOSITORY` to `node website/tools/build.cjs` in a clean checkout.
4. Publish approved Windows preview files separately on GitHub Releases. Verify both the installer and ZIP against `Windows-SHA256SUMS.txt` before updating the version in the build script, README and tests. Set `HAS_WINDOWS_RELEASE` to `true` only after verifying the tag and all three files in this repository. Keep preview and signing notices up to date. To disable downloads set it to `false`, remove the direct release links from this README and run the workflow again.
5. After deployment check the returned HTTPS URL, the hero, asset paths, demo, GitHub and both download controls. For rollback, revert only the site change in a reviewed commit and run the workflow again. Keep the previous working configuration if Pages already existed.

For the `izekkiel/cqol-site` preview, set `CQOL_TEST_PAGES=1` and use the same `HAS_WINDOWS_RELEASE` value as the site build. The browser tests check production metadata and download destinations without leaving the local test browser.
