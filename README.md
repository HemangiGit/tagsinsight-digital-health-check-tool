# TagsInsight Digital Health Check

A React + Vite + Tailwind landing page that runs an instant mock "digital health"
analysis on a business (website, branding, SEO, social, performance, trust) and
displays an animated results dashboard with charts and recommendations.

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Build for production

```bash
npm run build
npm run preview
```

## Deploy

The easiest path is Vercel or Netlify, both of which auto-detect Vite projects:

1. Push this folder to a GitHub repo (see below).
2. Go to vercel.com (or netlify.com) → New Project → Import your GitHub repo.
3. Framework preset: Vite. Build command: `npm run build`. Output directory: `dist`.
4. Deploy — you'll get a live URL.

## Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: TagsInsight Digital Health Check"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```
