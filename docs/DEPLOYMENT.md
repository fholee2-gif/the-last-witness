# Deployment – free hosting with GitHub Pages

The game is a static Progressive Web App. It needs no server, database or paid service. The chosen host is **GitHub Pages**, which is free for public repositories.

## Verified limits (GitHub's own documentation, checked before deployment)

From [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits):

- Published sites may be up to **1 GB** – this game is about 1.2 MB.
- **100 GB per month** soft bandwidth limit.
- Deployment timeout of 10 minutes – this build takes seconds.
- The 10-builds-per-hour limit does **not** apply when deploying with a GitHub Actions workflow, which is what this project uses.
- GitHub Pages is not intended for commercial transactions or paid SaaS. A free game site is fine.

There is no automatic paid upgrade. If GitHub ever asks for payment or a plan change, **stop** – nothing in this project needs it. If the free limits are ever reached, GitHub may rate-limit the site; the answer is to reduce traffic or use another free host, never to pay silently.

---

## One-time setup (about 15 minutes, done by the owner)

You need a free GitHub account. I cannot create accounts or enter your details for you.

1. **Create the account** at [github.com/signup](https://github.com/signup). Use the free plan. No payment details are needed for GitHub Pages on a public repository.
2. **Create a repository** (a project folder on GitHub):
   - Click **+ → New repository**.
   - Name it, for example, `the-last-witness`.
   - Choose **Public**.
   - Do not add a README (the project already has one). Click **Create repository**.
3. **Upload the project.** The easiest non-programmer route is [GitHub Desktop](https://desktop.github.com) (free):
   - Install it and sign in.
   - **File → Add local repository** → choose the `the-last-witness` folder.
   - Click **Publish repository**, keep it public, and publish.
   - If the folder is not yet a git repository, choose **Create new repository**, point it at the folder, and publish.
4. **Turn on the website:**
   - On your repository page, open **Settings → Pages**.
   - Under **Build and deployment → Source**, choose **GitHub Actions**.
5. **Wait for the first deployment:**
   - Open the **Actions** tab. A workflow called *Deploy The Last Witness* runs.
   - When it turns green, your address appears under Settings → Pages, usually:
     `https://YOUR-USERNAME.github.io/the-last-witness/`

That address is the game link you share on Facebook.

> The workflow automatically uses the correct folder path. If your repository is named `YOUR-USERNAME.github.io`, it uses the root address instead. No code editing is required.

---

## Publishing a new episode (after setup)

1. In Creator tools, validate the episode and download the episode file and `catalogue.json`.
2. On GitHub, open **public → episodes**.
3. **Add file → Upload files**. Upload the new episode file and the new `catalogue.json` (GitHub asks before replacing the existing one – allow it).
4. **Commit changes**.
5. Wait about two minutes for the Actions workflow to rebuild the site.
6. Open the game, go to Episodes, tap refresh.
7. Post the announcement on Facebook.

You never need to reinstall anything, and you never need to run a build command.

---

## Testing locally (optional)

On a computer with Node.js 20.19+ or 22.12+:

```bash
npm install
npm run build
npm run preview
```

Then open the printed local address. This is useful for reviewing the game before it goes online, but it is not required for publishing episodes.

---

## Alternative free hosts

If you ever leave GitHub Pages, the built website is the `dist/` folder after `npm run build`, and it can be uploaded to:

- **Cloudflare Pages** (free tier) – drag-and-drop or GitHub connection.
- **Netlify** (free tier) – drag the `dist` folder onto Netlify Drop.

Both are free options, but both need an account. No paid plan is required for this project.

---

## What has not been verified

The deployment itself cannot be completed from the development computer because it needs the owner's GitHub account and sign-in. The workflow, build and app have been tested locally; the first live deployment should be checked by opening the shared link on a phone.
