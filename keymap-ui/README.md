# Sofle Keymap Editor (Static / GitHub Pages Ready)

Visual ZMK keymap and macro editor for the Sofle keyboard. Runs 100% in the browser (using the GitHub REST API) so you can host it for free on **GitHub Pages** or **Cloudflare Pages**, with zero local server required.

## Host for free on GitHub Pages

1. Create a new GitHub repository (e.g. `sofle-keymap-ui`).
2. Push the contents of this `keymap-ui/` folder to `main` (without `.workspace/` or `.repo-config.json`):
   ```bash
   cd /Users/mayureshgramopadhye/personal/sofle/keymap-ui
   git init -b main
   git add index.html styles.css app.js keymap-parser.js data/ .gitignore README.md
   git commit -m "Initial Sofle keymap editor"
   gh repo create sofle-keymap-ui --public --source=. --push
   ```
3. Enable GitHub Pages (or run `gh api`):
   - In GitHub: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)` → Save**.
4. Open `https://<your-username>.github.io/sofle-keymap-ui/`.

## Linking your Sofle repo & pushing commits

1. In the **Link Sofle Git Repository** popup:
   - **GitHub Repository**: `GramopadhyeMayuresh/sofle` (or full URL)
   - **Branch**: leave blank for the default branch (`main`)
   - **Keymap path**: `config/sofle.keymap`
   - **GitHub Fine-grained PAT**: create one at GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens**, scoped **only** to your `sofle` repository with **Contents: Read and write** permission. The token is stored only in your browser's `localStorage`.
2. Edit keys or macros visually, click **Commit & Push**, review the diff, enter a commit message, and push straight to GitHub to trigger your ZMK firmware build.

## Optional local server mode

If you prefer local `git` CLI instead of a PAT, run `node server.js` and open `http://127.0.0.1:4173` — the app auto-detects `server.js` when running locally.
