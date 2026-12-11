# PLANKARTA — Free India Personal Finance Calculators & Goal Planner

PLANKARTA is a fast, static, mobile-friendly personal finance web app focused on Indian savings and investment schemes (**FD, RD, PPF, NPS, and Mutual Fund SIP**), goal-based monthly planning, inflation-adjusted ("today's money") projections, interactive charts, educational guides, and Google AdSense-ready layouts.

## Project Structure

- `index.html` — Home page with overview and calculator links
- `goal-planner.html` — Monthly SIP/savings goal calculator with inflation adjustment
- `scheme-comparison.html` — Side-by-side FD, RD, PPF, NPS, and SIP comparison + interactive charts
- `guides/` — In-depth educational guides (`ppf-guide.html`, `fd-guide.html`, `sip-guide.html`, `nps-guide.html`, `compounding-guide.html`)
- `about.html`, `contact.html`, `privacy-policy.html`, `disclaimer.html` — Trust & AdSense compliance pages
- `assets/css/styles.css` — Responsive white + blue/emerald theme and AdSense-safe slot containers
- `assets/js/finance.js` — Indian Rupee (`en-IN`) formatting and compounding/inflation formulas
- `assets/js/charts.js` — Dependency-free HiDPI Canvas line and bar charts with hover tooltips
- `assets/js/site.js` — Navigation, consent banner, and shared UI utilities
- `.cpanel.yml` — MilesWeb cPanel Git Version Control deployment script
- `.github/workflows/deploy.yml` — Optional GitHub Actions FTP deploy workflow
- `ads.txt`, `robots.txt`, `sitemap.xml` — AdSense & SEO files

---

## Connecting to GitHub & MilesWeb

### 1. Push to your real GitHub repository
Replace `YOUR-USERNAME` with your actual GitHub username:

```bash
git remote set-url origin https://github.com/YOUR-USERNAME/plankarta.git
git push -u origin main
```

### 2. Deploy via MilesWeb cPanel "Git™ Version Control" (Recommended)
1. Open **cPanel → Git™ Version Control** on MilesWeb.
2. Ensure your repo (`https://github.com/YOUR-USERNAME/plankarta.git`, branch `main`) is connected.
3. Click **Manage → Pull or Deploy**.
4. Click **Update from Remote** to pull the latest commits from GitHub.
5. Click **Deploy HEAD Commit** — `.cpanel.yml` automatically copies all site files into your `public_html` directory.

### 3. Alternative: Auto-Deploy via GitHub Actions (FTP)
If you prefer automatic deployment every time you push to `main`:
1. In GitHub: go to **Repo → Settings → Secrets and variables → Actions** and add:
   - `FTP_SERVER` (e.g., `ftp.yourdomain.com`)
   - `FTP_USERNAME` (your MilesWeb FTP username)
   - `FTP_PASSWORD` (your MilesWeb FTP password)
2. Edit `.github/workflows/deploy.yml` to enable the `push: branches: [main]` trigger.

---

## Activating Google AdSense
1. Update `yourdomain.com` in `sitemap.xml` and canonical tags once your domain is live.
2. Replace `pub-0000000000000000` in `ads.txt` with your real Google AdSense Publisher ID.
3. Add your AdSense `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-..."></script>` snippet into the `<head>` and swap the `.ad-slot` placeholders with your `<ins class="adsbygoogle">` unit tags.
