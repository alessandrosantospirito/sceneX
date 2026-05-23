# sceneX

Static Scene Graph Evaluations dashboard for GitHub Pages.

The site is served directly from the repository root:

- `index.html`
- `assets/`
- `articles/`
- `data/`

GitHub Pages deployment is handled by `.github/workflows/pages.yml`.

## Publish

After authenticating GitHub on this machine, push the prepared commit:

```sh
git push -u origin main
```

Then open the repository settings and set **Pages** to **GitHub Actions**.
The workflow will deploy the static site from the repository root.

The expected project-page URL is:

```text
https://alessandrosantospirito.github.io/sceneX/
```
