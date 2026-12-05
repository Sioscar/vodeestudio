# VodeeStudio

Oscar（Sioscar）在东京的一人工作室。首页是一个可玩的入口；简历、作品和说明在 `/v1/`。

The homepage is a dark, playable entrance (shader, scramble, image trail). The earlier formal draft stays at `/v1/` for comparison. No build step. The same files work on GitHub Pages under `https://sioscar.github.io/vodeestudio/` and later at the domain root (`vodee.net`).

## Preview locally

```bash
python3 -m http.server 8000
```

Open `http://127.0.0.1:8000/`. To imitate the GitHub project URL, serve the parent folder and open `/vodeestudio/`.

## Publish on GitHub Pages

The site is the repository root. `.nojekyll` is included so GitHub Pages does not run Jekyll.

1. Settings → Pages → Build and deployment → **Deploy from a branch**.
2. Branch: **`cursor/vodeestudio-draft-6aee`** while this draft is only on the pull request. `main` does not contain the site until the pull request merges. After merge, switch the branch to **`main`**. Folder: **`/ (root)`**. Save.
3. The site is `https://sioscar.github.io/vodeestudio/` after a minute or two.

Do not add a `CNAME` file while this draft should stay on `github.io`. A `CNAME` would point Pages at `vodee.net` before DNS is ready.

If a preview was published from a pull-request branch, switch the source to `main` after the merge. Deleting that branch turns the site off until the source is `main`.

## Paths

Styles, scripts, and images use relative URLs (`css/site.css`, `js/main.js`, `assets/...`), so the page works both under `/vodeestudio/` and at a domain root.

`404.html` is the exception. Pages serves that file at the missing URL, which breaks relative links. A few lines of script send the “back” link to `/vodeestudio/` when that segment is in the path, and to `/` otherwise.

## Cloudflare Pages, later

Create a Pages project from this repo:

- Framework preset: None
- Build command: empty
- Output directory: `/`

Then attach `vodee.net` as a custom domain and point DNS at Cloudflare. There is still no build.

Cloudflare currently recommends [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) for a brand-new site, and treats Pages as the place to keep an existing Pages project. This draft stays a plain folder either host can serve. When the domain moves, Pages matches the plan already chosen; a Worker in front of the same files can wait until the site needs server logic.

## Change the look

`css/tokens.css` holds color, type, and spacing. `css/site.css` is layout only and should keep using those variables.

The palette is warm paper and ink, with a vermilion seal as the only strong accent. It is a daylight studio page, not a dark theme.

## Change the words

`js/i18n.js` has `zh` and `ja`. Every `data-i18n` value in `index.html` is a key in both. Chinese is also written into the HTML, so the page still reads with JavaScript off. The 中文 / 日本語 control rewrites the strings and stores the choice in `localStorage` under `vodee-lang`.

To add English: copy the `zh` object to `en`, translate every key, and add `<button type="button" data-lang="en">English</button>` inside `.lang`. No other script change is required.

Japanese in this draft is a full first pass, including body copy, so the switcher is usable. Treat the wording as editable, not final.

## Replace placeholders

- **Logo.** The dashed `LOGO` box in the header is the slot. The note under the wordmark says the old file is not in yet. When it arrives, swap the box for `<img class="logo" src="assets/logo.svg" alt="">` (see the comment in `index.html`).
- **Project images.** Every card image is an SVG proof marked 占位图 / 仮画像. Point `src` at a real picture, remove the `.frame-tag`, and set a useful `alt`.
- **Email.** The contact row says the address is not published. There is no stand-in address. Update both `index.html` and `js/i18n.js`.
- **Missing reels and photos** are marked 待补 on the card. KINEO.jp and flymedia.co.jp are real links. KINEO is described as preparing to launch.

Names, schools, and tools that were not part of the brief are not invented here. The line about large game studios describes the kind of scene-design job that was not taken. It is not a claim about any one company’s offer.
