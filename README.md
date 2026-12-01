# zealsprince.com

My portfolio website, built with SvelteKit and Vite. Using Threlte for scenes and sketches.

## Functional Motivations

- Svelte-based frontend because it's fast and doesn't have a large footprint
- No UI framework because most content is going to be centered around full screen visuals
- Threlte because it's a Svelte wrapper around Three.js and I need more control than p5.js
- Markdown content support because creating a new page should be as easy as writing a markdown file
- SCSS because media breakpoints as variables are nice
- ESLint only because it can do everything Prettier can and more

## Getting Started

### Prerequisites

- Node.js
- npm or yarn

### Development

The usual steps.

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Project Structure

```text
content/         # Markdown content files
src/             # Source code
  components/    # The shell and the shared content components
  kits/          # One directory per page that owns a stage or components
  lib/           # Shared libraries and utilities
    client/      # Browser-only helpers: actions, motion, theme state
    data/        # Content for the shared embeds
  routes/        # SvelteKit routes
  scenes/        # Scene components
  shaders/       # GLSL
  types/         # TypeScript types
static/          # Static assets (favicon, robots.txt, social cards, CNAME)
```

## Content

Content pages are written in Markdown and stored in the `content/` directory. Each file begins with a frontmatter block that defines metadata and configuration for the page.

### Layout and sub-pages

The directory layout is the URL layout. A page is either a file or a directory with an `index.md`, and a directory's other files become its sub-pages:

```text
content/
  index.md                    ->  /
  me.md                       ->  /me/
  rox/
    index.md                  ->  /rox/
    nekorox.md                ->  /rox/nekorox/
  lethal-company/
    index.md                  ->  /lethal-company/
    locker.md                 ->  /lethal-company/locker/
    malfunctions.md           ->  /lethal-company/malfunctions/
```

Sub-pages appear in the menu indented under their parent, and get a breadcrumb trail plus `BreadcrumbList` structured data. Nesting is one level deep in the menu; deeper directories still build and still get full breadcrumbs.

### Frontmatter

A page names itself three times, and the three fields are separate on purpose:

- `title` (string, optional): The document title, used verbatim for the browser tab, search results and social embeds. Spend the whole slot on words worth ranking for. Falls back to `heading` plus the site name.
- `heading` (string): The hero type on the page itself. Keep it short, it renders large.
- `navigation` (string): The menu label. Shorter still. Falls back to `heading`.

The rest:

- `date` (string): Date for the page (YYYY-MM-DD).
- `scene` (string): Svelte scene component to use, or `none` for a page that draws its own backdrop.
- `style` (string): Optional palette key for the page, defined in `src/lib/palettes.ts`.
- `order` (number): Used for sorting navigation.
- `category` (string, optional): `About`, `Projects` or `Blog`. Groups the page in the menu and defaults to `About`. `Blog` also switches the page to article metadata.
- `description` (string, optional): Meta description used for SEO and social embeds.
- `image` (string, optional): Social card, root-relative or absolute. Falls back to `/og/default.jpg`. Should be 1200x630. `npm run og` renders one for each page listed in `scripts/og.mjs` into `static/og/`, from the page's assets, palette and heading.
- `hidden` (boolean, optional): Keeps the page out of the menu, the sitemap and search results. The page is still built and reachable by URL.
- `draft` (boolean, optional): Work in progress. The page is live under `npm run dev` and left out of a production build entirely, so the file can be committed and pushed without ever reaching the deployed site. Links to a draft from a published page render as plain text rather than dead links.
- `links` (array of objects): List of external links. Each link has:
  - `name` (string): Link label
  - `icon` (string, optional): Icon name (e.g., "github", "linkedin")
  - `url` (string): Link URL
- `gallery` (array of objects, optional): List of gallery sections. Each section has:
  - `name` (string, optional): Section heading. Omit it for an untitled section.
  - `items` (array of objects): The images, each with:
    - `image` (string): Image path
    - `name` (string, optional): Image label, also used as alt text
    - `url` (string, optional): Where clicking the image goes. Defaults to the image itself.

```yaml
gallery:
  - name: Artwork
    items:
      - name: Some Piece
        image: https://example.com/piece.png
```

Write your content below the frontmatter using Markdown. All content files are automatically loaded and rendered by the site.

The `index.md` file is the main entry point for the site and serves as the homepage.

### Components

A page body is a list of blocks: runs of Markdown, and Svelte components written in as directives. Both are rendered on the server, so a component is in the prerendered HTML like any paragraph.

```markdown
::stats{items: [{value: '2013', label: 'Founded'}]}::

::feature{title: 'rox', href: '/rox/', accent: 'rox', image: '/img/rox/default-light-1024.webp', imageDark: '/img/rox/default-dark-1024.webp'}
The body is Markdown, rendered and handed to the component as `html`.
::
```

Props are a YAML flow mapping, the same dialect as the frontmatter, so keys go unquoted and lists and nested mappings work. Quote a value that contains a comma or a colon. A directive starts at the beginning of a line, and a body runs to the next line holding only `::`.

The components any page may use are listed in `src/lib/blocks.ts` and mapped to their Svelte files in `src/components/Content.svelte`. Adding one means an entry in both. Each component's `Props` interface is its documentation:

- `feature`: a panel with media on one side and text on the other, carrying a project's accent colour
- `stats`: a row of numbers with labels
- `cta`: a button and any quieter links beside it, for the one thing a page wants you to do next
- `spinner`: the loading spinner
- `languages` and `skills`: the proficiency readouts, whose data lives in `src/lib/data/`

Accent colours per project live in `src/lib/accents.ts` as light/dark pairs. A `feature`, `stats` or `cta` takes `accent: 'rox'` to use one, or a colour directly.

### Kits

A kit is what one page owns: the stage in its hero and the components only that page uses. It lives in `src/kits/<name>/index.ts` and a page opts in with `kit: <name>` in its frontmatter. Kits are loaded on demand in the universal page load, so a page prerenders with its kit and ships no other.

```ts
const kit: Kit = {
  stage: Stage,
  blocks: { 'rox-race': Race },
}
```

- `stage` fills the middle of the hero. The shell renders the title bottom left and the links bottom right on every page, so a stage carries neither, and no `<h1>`. It is one showpiece with text kept behind interaction. Size it against `--stage-height`, the free height between the bar and the title.
- `blocks` are written in content like any other directive. Their names start with the kit's name, which is how the loader lets them through.
- `ownsGallery` leaves the shared gallery grid out when the kit presents the frontmatter gallery itself.
- `kit.scss` holds the page's global styles and tokens. Every rule sits under `main[data-kit='<name>']`, because a kit's stylesheet stays loaded after navigating away.

A kit's files stay in its directory, its data included, and a kit never imports from another kit. Anything two pages share lives in `src/lib` or `src/components`:

- `src/lib/client/reveal.ts`: the `use:reveal` action that fades a block up as it scrolls in
- `src/lib/client/roving.ts`: arrow keys, Home and End for a row of `role=tab` buttons
- `src/lib/client/motion.ts`: `prefersReducedMotion()`
- `src/lib/client/math.ts`: `clamp`, `lerp`, `randomBetween`
- `.sr-only` in `src/app.scss` for text only a screen reader gets
- `.light-only` and `.dark-only` in `src/app.scss` for an image shipped once per theme

Components follow the theme through `:global(:root.light)` and `:global(:root.dark)`, never `prefers-color-scheme`, so the manual toggle reaches them.

A block picks its width with `data-width` on its root element: unset for the reading measure, `wide` for the page container, `full` for edge to edge.

The chrome bar, hero title, hero links and footer belong to the shell and are pinned to `--font-shell`. The site has one typeface, `--font-family`, and `--font-mono` for code and literal terminal output. A kit brings its own fonts only when the page is dressed as something else, the way Lethal Company is a terminal. Kits set the `--heading-*` hooks and the `--content-*` surface hooks for everything in between.

## Theming

Palettes live in `src/lib/palettes.ts` as light/dark pairs keyed by the `style` frontmatter field. A page emits both themes inline in its head, scoped to `:root.light` and `:root.dark`, and an inline script in `src/app.html` picks one before first paint from `?theme=`, a stored choice, or the OS setting. Switching is a class swap, so scenes and chrome change without a reload.

Adding a palette means adding a key to that map and pointing a content file's `style` at it. Scene mesh colour comes from the palette's `scene` value and is passed down through `SceneProps`.

The `--level-*` ramp in `src/app.scss` is mixed from the active palette and drives the proficiency bars in both embeds, so it follows the theme and the page style.

## Metadata

Canonical URLs, Open Graph, Twitter cards and the `theme-color` pair are built in `src/components/Head.svelte` from the frontmatter. JSON-LD lives in `src/lib/schema.ts`, which emits a `Person` and a `WebSite` node on the homepage, links every other page to them by id, and adds a `BreadcrumbList` on any page that has ancestors.

`src/lib/server/content.ts` is the single walk of the content directory. Navigation, the sitemap and the prerender entry list all read from it, so they cannot disagree about what exists, what is hidden, or what is still a draft.

`SITE_PROFILES` in `src/lib/site.ts` is the profile list for the `sameAs` field. It is a list rather than something derived from page links, because the Person entity has to stay the same on every page and project pages link to repos and store pages that are not Andrew.

## License

[MIT](LICENSE)
