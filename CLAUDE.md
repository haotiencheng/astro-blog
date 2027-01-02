# Astro Blog — Ghost Migration

## Overview
Static blog migrated from Ghost CMS to Astro (now on Astro 7). Bilingual (zh-tw / en).
Deployed to Cloudflare Pages. Content authored in Markdown files.

## Architecture
- **Framework**: Astro 7 (SSG, static output + Cloudflare adapter for API routes)
- **Styling**: Tailwind CSS 3 + `@tailwindcss/typography` (`prose` class)
- **Content**: Markdown/MDX files in `src/content/posts/` with frontmatter
- **i18n**: File-based routing — `/zh-tw/[slug]/` and `/en/[slug]/`
- **Language detection**: `lang` field in frontmatter (`zh-tw` or `en`)
- **Bilingual pairs**: Auto-detected by matching slugs across languages. `pair_slug` in frontmatter as optional override.
- **Images**: Static files in `public/images/ghost/` (migrated from Ghost)
- **SEO**: OG/Twitter meta tags, `hreflang` alternates, sitemap via `@astrojs/sitemap`

## Key Files
```
src/
├── content.config.ts              # Collection schema (posts, pages)
├── content/posts/
│   ├── zh-tw/*.{md,mdx}           # Chinese posts
│   └── en/*.{md,mdx}              # English posts
├── data/pages/*.json              # Static pages (About, Projects) — still JSON
├── data/projects.ts               # Products + public revenue numbers (homepage block and projects page)
├── layouts/
│   ├── BaseLayout.astro           # HTML shell, nav, footer, SEO meta
│   └── PostLayout.astro           # Post page: feature image, prose rendering
├── components/PostCard.astro      # Post listing card
├── pages/
│   ├── index.astro                # Chinese home (lists zh-tw posts)
│   ├── about.astro                # About page
│   ├── [slug].astro               # 301 redirect: /[slug]/ → /zh-tw/[slug]/
│   ├── [lang]/[slug].astro        # Post pages (unified — handles both zh-tw and en)
│   └── en/
│       └── index.astro            # English home
```

## Adding a New Post

### Markdown post (no interactive components)

Create `src/content/posts/zh-tw/my-post-slug.md`:

```md
---
title: "文章標題"
slug: my-post-slug
lang: zh-tw
excerpt: "簡短描述"
feature_image: /images/my-cover.png
featured: false
published_at: "2025-03-01T00:00:00.000Z"
updated_at: "2025-03-01T00:00:00.000Z"
created_at: "2025-03-01T00:00:00.000Z"
tags:
  - name: AI
    slug: ai
pair_slug: null
pair_lang: null
---

Your Markdown content here.
```

### MDX post (needs custom components or web components)

Use `.mdx` extension. Same frontmatter. Import components at the top of the body or use web component scripts inline:

```mdx
---
title: "My Post"
slug: my-post-slug
lang: zh-tw
...
---

<script type="module" src="https://cdn.example.com/my-component.js"></script>

<my-component prop="value"></my-component>

Rest of post in **Markdown**.
```

**Important MDX rules:**
- Boolean HTML attributes must use bare syntax (e.g. `<my-component frame>` not `frame=true`)
- JSX attribute syntax applies: string values need quotes, expressions need `{}`

### Bilingual pairs

For the English version, create a file in `src/content/posts/en/` with the **same slug** but `lang: en`:

| Format | zh-tw file | en file |
|--------|-----------|---------|
| Markdown | `zh-tw/my-post-slug.md` | `en/my-post-slug.md` |
| MDX | `zh-tw/my-post-slug.mdx` | `en/my-post-slug.mdx` |

Both files use `slug: my-post-slug` in frontmatter → routes `/zh-tw/my-post-slug/` and `/en/my-post-slug/`.

Pairs are auto-detected at build time by matching slugs across languages.
No need to set `pair_slug` / `pair_lang` unless the slugs differ.

## WYSIWYG Editor (local dev only)

Ghost-style editor at `http://localhost:4321/admin` while `bun run dev` is running.
It writes Markdown files straight into `src/content/posts/` — you still commit and push
as usual. Nothing about it ships to production.

- `/admin` — post list (filter, new zh-tw / new en)
- `/admin/edit?lang=&slug=` — editor; `/admin/edit?lang=zh-tw` starts a new post
- Feature image and title sit on the canvas (Ghost style): click or drop onto the hero
  area, `Enter` in the title jumps to the body. The drawer holds the rest of the frontmatter
- In dev the site nav shows an `Edit` button that deep-links to the current post
- Bubble toolbar on selection, `/` slash menu for blocks, drag/paste image upload,
  `⌘S` to save, settings drawer for all frontmatter fields
- Images land in `public/images/uploads/YYYY/MM/` and are inserted by path

### Pasting from Obsidian (or any Markdown source)
Raw Markdown on the clipboard arrives as plain text, which TipTap would drop in as literal
`## heading` paragraphs. `handlePaste` detects Markdown block markers and parses it, so
headings, lists, tables, code fences, quotes and rules all come through. Obsidian's own
`---` frontmatter is stripped and `[[wikilinks]]` collapse to their text (`[[a|b]]` → `b`).
`![[embeds]]` cannot be resolved — upload those images by drag and drop instead.

### Editing modes
- **WYSIWYG** — plain `.md` posts. Body is `marked()` → TipTap → Turndown on save.
  Round-trip is verified against every existing Markdown post: output matches the source
  apart from whitespace. Turndown needs four fixes for that: unwrap the `<p>` TipTap puts
  in list items and table cells, 2-space list indents, `hr: "---"`, and unescaping
  intra-word underscores. Tables also need their `<colgroup>` stripped before Turndown —
  the GFM plugin only emits a pipe table when `<tbody>` is the table's first child.
- **Source** — `.mdx` posts and migrated Ghost HTML bodies (body starts with `<`) open in a
  raw textarea so the markup is never rewritten. Same detection rule as `[lang]/[slug].astro`.

### How it is wired
- `src/integrations/admin-editor.ts` — dev-only Astro integration. It injects the `/admin`
  routes (only when `command === "dev"`, so the ~400KB TipTap chunk stays out of `dist/`)
  and serves `/api/admin/*` from Vite's Node middleware. **The file writes must live here:**
  Astro API routes run inside workerd, where `node:fs` does nothing.
- `src/admin/*.astro` — editor UI (outside `src/pages/` on purpose)
- `src/scripts/admin/editor.ts` — TipTap setup, slash menu, Turndown rules
- `src/lib/admin/posts.ts` — frontmatter parse/serialize, shared with the UI
- `src/layouts/BaseLayout.astro` — dev-only `Edit` nav link

Saving rewrites a watched content file, so Vite would answer with a full page reload and
wipe the editor; `suppressFullReload()` redirects that reload at a dummy path. Refresh by
hand if you edit the editor's own source.

Frontmatter is written with the repo's field order. Ghost-migrated posts wrap long
`excerpt` values across unindented lines, which strict YAML rejects; `splitFile()` repairs
that before parsing, and rewrites it as a single line on save.

## Slug Convention (New Posts)
- Use the **same slug** for both languages (e.g., `the-mom-test`)
- Files: `zh-tw/the-mom-test.md` and `en/the-mom-test.md` (or `.mdx`)
- Routes: `/zh-tw/the-mom-test/` and `/en/the-mom-test/`

## Slug Convention (Legacy / Migrated Posts)
- English slugs carry a `-en` suffix (e.g. `the-mom-test-en`) — this is preserved in the frontmatter slug and the filename inside `en/`
- Do NOT change old slugs — they are indexed by search engines

## Old URL Redirects
Old Ghost URLs at `/[slug]/` are redirected to `/zh-tw/[slug]/` via meta refresh.
Old English URLs at `/en/[slug]-en/` map to the same new path — no redirect needed.

## Commands
- `bun run dev` — Start dev server (localhost:4321)
- `bun run build` — Build static site to `dist/`
- `bun run preview` — Preview built site
- `node scripts/migrate-ghost.mjs <export.json>` — Re-run Ghost migration

## Migration Script
`scripts/migrate-ghost.mjs` reads a Ghost export JSON and generates:
- Markdown files per post in `src/content/posts/`
- JSON files per page in `src/data/pages/`
- Downloads images to `public/images/ghost/`
Replaces `__GHOST_URL__` with local image paths. Detects bilingual pairs by `-en` slug suffix.

## Content Rendering — IMPORTANT

### The Problem (Ghost HTML + Markdown Pipeline)
Migrated posts contain raw Ghost HTML in the body (bookmark cards, code blocks, etc.).
Astro's remark/rehype Markdown pipeline corrupts this HTML when `<pre><code>` blocks contain
Markdown-like syntax such as `# heading` or ` ``` ` fenced code blocks. The parser treats
them as real Markdown and eats everything after the code block.

**Example**: `llms-txt-user-manual-for-content-in-the-ai-era` showed only 6 of 17 headings
because the Markdown renderer interpreted `# daisyUI 5` inside a `<pre><code>` as a heading.

There was also a secondary bug: `feature_image` paths like `/images/ghost/2025/04/---3-1.webp`
contain `---` mid-path, which tricked a naive frontmatter-stripping regex into stopping early,
leaking frontmatter YAML into the rendered page.

### The Solution (Three Rendering Paths)

`src/pages/[lang]/[slug].astro` (unified page for both languages) picks a rendering path at build time:

**Path 1 — MDX** (new posts needing components):
- Detected by `existsSync(`src/content/posts/${lang}/${slug}.mdx`)`
- Uses Astro's `render(post)` → `<Content />` (full MDX pipeline, JSX components work)

**Path 2 — Markdown** (new plain text posts):
- `.md` file body does NOT start with `<`
- Processed through `marked` for standard Markdown → HTML conversion

**Path 3 — Legacy Ghost HTML** (all 23 migrated posts):
- `.md` file body starts with `<`
- Read raw via `readFileSync`, bypasses Astro's remark/rehype pipeline entirely
- Passed to `<Fragment set:html={htmlContent} />`

Frontmatter is stripped with a line-aware regex `/^---\n[\s\S]*?\n---\n?/` (requires `---` on its own line, avoiding false matches in paths like `/images/ghost/2025/04/---3-1.webp`).

### Collection ID Collision (Critical)

Even with posts in separate `zh-tw/` and `en/` subdirectories, Astro's glob loader does **not** include the subdirectory in the generated ID — only the filename stem. So `zh-tw/foo.mdx` and `en/foo.mdx` would both get ID `foo`, causing one to silently overwrite the other.

**Fix in `content.config.ts`:** use `generateId` to derive the ID from frontmatter instead:
```ts
loader: glob({
  pattern: "**/*.{md,mdx}",
  base: "src/content/posts",
  generateId: ({ data }) => `${data.lang}-${data.slug}`,
}),
```
This guarantees uniqueness: `zh-tw-my-post-slug` vs `en-my-post-slug`. **Do not remove `generateId`.**

### Writing New Posts
Write the body in **pure Markdown** (`.md`) or **MDX** (`.mdx`). The page route auto-detects:
- `.mdx` file exists for the slug → MDX path (components, scripts, JSX)
- Body starts with `<` → raw Ghost HTML path
- Anything else → `marked()` Markdown path

No frontmatter flag needed. Just write Markdown naturally:

```md
---
title: "My New Post"
slug: my-new-post
lang: zh-tw
...
---

## Introduction

Write in **Markdown** as normal. Images, links, code blocks all work.
```

## Planned Features (Not Yet Built)

### Claps + Comments (Cloudflare Pages Functions + D1)
Designed but not implemented. When ready to build:

**Claps**
- Medium-style, up to 50 claps per visitor per post
- Visitor clap count tracked in `localStorage` (keyed by slug)
- Total clap count stored in Cloudflare D1

**Comments**
- Name + email required, no login
- Auto-publish (no moderation queue)
- Stored in Cloudflare D1

**Backend**
- Cloudflare Pages Functions (edge Workers) inside the same project — no separate server
- Add a `/functions/api/` directory; Cloudflare deploys it alongside static assets automatically
- D1 tables: `claps(slug, count)` and `comments(id, slug, name, email, body, created_at)`
- Add D1 binding to `wrangler.jsonc`, run one SQL migration, done

**Setup steps when ready**
1. Create D1 database in Cloudflare dashboard
2. Add binding to `wrangler.jsonc`
3. Create `/functions/api/claps/[slug].ts` and `/functions/api/comments/[slug].ts`
4. Add clap button + comments section as client-side components in `PostLayout.astro`

## Domain
- Production: https://reallyniceday.com
- Original platform: Ghost (no longer used as frontend)
