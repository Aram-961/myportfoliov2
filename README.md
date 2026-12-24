# Aram Istamboulian — Portfolio

Personal portfolio built with Next.js 16, Three.js, Tailwind CSS and Framer Motion, with a dashboard for editing everything on it.

## Develop

```bash
npm install
npm run dev
```

The site runs at `http://localhost:3000`, the dashboard at `http://localhost:3000/admin`.

## Editing the site

Open `/admin` on the site and sign in. You can change the intro, about text, projects, experience, process, contact details, search texts and 3D effects, with a live preview beside the form.

- Changes stay in your browser as a draft until you press **Publish**. Publishing updates the site right away; no redeploy is needed.
- The last 40 published versions are kept under **Versions**.
- Words between `*asterisks*` in a heading are set in the italic serif.
- When you add a project, start with its link. The screenshot and the tools it's built with fill in from the website. For a project that's already there, press **Fill in from website**.

`data/index.ts` holds the starting content. The site shows it until the first publish.

## Settings

| Variable | What it does |
| --- | --- |
| `ADMIN_PASSWORD` | Password for `/admin`, at least 12 characters. The dashboard stays locked without it. Changing it signs every device out. |
| `BLOB_STORE_ID` or `BLOB_READ_WRITE_TOKEN` | Set by Vercel when a Blob store is connected to the project. |
| `CONTENT_STORE=blob` | Optional. Uses the Blob store on your own computer too. |

### On Vercel

1. In the project's **Storage** tab, create a **private** Blob store and connect it to the project.
2. In **Settings → Environment Variables**, add `ADMIN_PASSWORD`.
3. Redeploy.

Preview deployments read the live content but publish to a separate folder, so they can't change the live site.

### On your computer

Copy `.env.example` to `.env.local` and choose a password. Content is saved in `.data/`, which Git ignores. Screenshots of websites need Chrome or Edge.

## How it fits together

- `lib/content/schema.ts` describes everything that can be edited and checks it, in the form and again on the server.
- `lib/content/store/` saves versions and images: Vercel Blob when deployed, files on your computer.
- `lib/website/` opens a project's website in a browser without a window, takes the screenshot and recognises the tools. `tools.ts` lists what it knows.
- `components/Site.tsx` is the whole public page. The live site and the dashboard's preview both use it.
- `components/three/` holds the 3D scenes. They load when they come near the screen and pause when they leave it. Visitors who ask for less motion get still versions, and without WebGL the page works without them. The designs the page goes through in the intro are in `components/three/scenes/designs/`, one file each; add one to the list in `index.ts` and it joins the round. A worker draws them, so the page never waits.
