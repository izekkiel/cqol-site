# Codex QoL website

![Codex QoL](website/readme.png)

Try the floating widgets for Windows with sample chats in your browser. Drag a panel, use the keyboard controls or choose **Try the widget playground** to explore all four Mission Control layouts. This repository contains only the website. Windows downloads are unavailable during this preview.

This static site contains a local simulation. No production script reads desktop sessions, sends requests for visitor data or uses analytics. GitHub Pages logs visitor IP addresses for security as described in [its hosting documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

## Local preview

From the repository root use `node website/tools/preview.cjs` with Node 22 or 24. Open [the local preview](http://127.0.0.1:8173/cqol/) in a browser. Pass a port as the last argument to change it. The server binds to loopback. The public files also use relative paths for a repository subdirectory. The unconfigured preview directs the GitHub and download controls to the local availability notice.

## Editing and testing

- `public/index.html` holds the page, FAQ and playground dialog.
- `public/samples.js` contains the fictional chats, project names, meter values and icons. The starting times are in seconds. `board.js` handles pointer, keyboard and panel behavior. `site.js` drives the tour, mobile menu, dialogs and theme controls.
- `site.css` and `widgets.css` are the styles. Keep the 64% context sample independent of the 42% hero sample.
- The full name, compact CQoL logo, favicon and social preview use the approved v1.1 brand assets. The lettering is outlined Space Grotesk SemiBold. The custom alpine scene was generated for this site. The self-hosted [Montserrat](https://github.com/google/fonts/tree/main/ofl/montserrat) typeface and [GitHub mark](https://github.com/primer/octicons) ship with their licenses in `public/assets`. The project license is included there too. No third-party code runs in a visitor's browser.
- Run `node website/tests/publish.cjs` to check the allowlist, origin guard, release options and relative URLs using disposable fixtures. Run `node website/tests/render.cjs` and `node website/tests/interactions.cjs` with Playwright available to Node. Set `CQOL_BROWSER` to a Chromium executable if the Playwright browser is unavailable. The tests open a temporary profile and write screenshots under `artifacts/Website`. The static site itself has no npm dependencies.

## GitHub Pages

1. Confirm the intended public repository, default branch, access and any existing site or custom domain. Preserve existing Pages settings. Stop for review if another deployment serves that URL.
2. Keep `website/` separate from desktop source and distribution artifacts. The workflow belongs at `.github/workflows/cqol-pages.yml`. Change the push branch to the verified default if needed. Select GitHub Actions in Settings → Pages following [GitHub's Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
3. The workflow builds a new `website/_site` from an explicit file list. It uses the repository identity and the Pages URL to set canonical metadata, social image URLs and GitHub links. It refuses unexpected domains. Only the generated directory is uploaded. Local checks can supply `PAGES_URL` and `GITHUB_REPOSITORY` to `node website/tools/build.cjs` in a clean checkout.
4. The default download state points to the availability section. Only set `HAS_WINDOWS_RELEASE` to `true` after checking that this same repository has a public stable Windows release, its checksums and the correct assets. Review both development preview labels and the FAQ against the release. Never publish an application build as a side effect of deploying this site.
5. After deployment check the returned HTTPS URL, the hero, asset paths, demo, GitHub and both download controls. For rollback, revert only the site change in a reviewed commit and run the workflow again. Keep the previous working configuration if Pages already existed.

For the `izekkiel/cqol-site` preview, set `CQOL_TEST_PAGES=1` after building to run the browser tests against the generated project subdirectory. This checks production metadata and repository links without leaving the local test browser.
