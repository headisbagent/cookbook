# Alan’s Cookbook

A static personal recipe reference built with Astro, TypeScript, and Tailwind CSS. Recipe JSON files are the database; no backend, account, API, or hosted database is required. The compact catalog supports search, sorting, cuisine/category/tag/equipment and collection filters. Recipe pages provide serving adjustment, ingredient checklists, cooking mode with timers, and printing.

The interface is informational and picture-free, with monochrome system typography and dense recipe listings. Recipe and collection descriptions, photographs, slogans, and promotional copy are not displayed. Description and photo metadata remain supported in the data model without loading images in the interface.

Personal recipes retain the supplied source attribution, including ChatGPT conversation provenance when no external citation was supplied. Imports remain drafts for review; personal notes are recorded only when explicitly supplied. Personal recipes are shown by default. The four initial recipes remain **demonstrations**, isolated from personal recipes and accessible through the Type filter. They are drafts, have no personal cooking notes, and are not part of Alan’s permanent collection or evidence of recipes he has cooked. Their retained Unsplash photographs are illustrative stock assets and are not displayed.

## Run locally

Install the latest Node.js 22 LTS or Node.js 24 LTS with npm. Node 22.19 or newer is required. From this directory:

~~~sh
npm ci
npm run dev
~~~

Open the local URL printed by Astro, normally `http://127.0.0.1:4321`. Stop the server with Ctrl+C. On this Windows checkout, `./dev.ps1` is also available; it can use the project’s ignored portable runtime if Node is not on PATH. It starts the development server without installing Node globally.

~~~sh
npm run validate  # JSON Schema, semantic checks, IDs, collections, image files
npm run check     # Astro and TypeScript diagnostics
npm test          # Serving/scaling, validation, and safe-import tests
npm run build     # Validate recipes and generate static files in dist/
npm run preview   # Serve the production build locally
npm run verify    # Run all verification steps
~~~

The browser uses JavaScript for search, filters, serving adjustment, saved checks, timers, and cooking mode. Recipe text remains readable and printable without JavaScript. Ingredient checks are stored only in this browser when local storage is available. Timers run while the recipe page is open; they do not provide background notifications after the page closes. Cooking mode requests a screen wake lock where supported.

## Add your recipes

1. Use the reusable [ChatGPT extraction prompt](docs/import-from-chatgpt.md) with the source conversation. Resolve missing recipe facts before importing.
2. Save the resulting JSON outside `data/`, for example in a temporary folder. Do not put an unvalidated candidate among canonical recipe files.
3. Use `photos: []` when no photos are needed. If preserving local photo metadata for future use, copy the files into `public/images/` first, use paths such as `/images/my-recipe.jpg`, and retain attribution where applicable. These images are validated but not displayed by the current interface.
4. Import from the project root:

   ~~~sh
   npm run import:recipe -- "path/to/my-recipe.json"
   npm run validate
   ~~~

The importer validates the candidate and current repository before publishing a complete new file to `data/recipes/personal/<id>.json`. It refuses duplicate IDs, invalid paths, missing local photos, and overwrites. It never updates an existing recipe. For edits, change the authoritative JSON directly, preserve its ID, append a revision, and validate again. A demonstration import requires both `isDemo: true` and the explicit `--demo` flag.

Collections are JSON files in `data/collections/personal/`. Their `recipeIds` reference existing recipe IDs; a recipe can belong to several collections. See [the data model](docs/data-model.md) and the [collection schema](schemas/collection.schema.json).

To remove the starter content once you have personal recipes, remove the four files under `data/recipes/demo/` together with `data/collections/demo/demo-weeknight.json`. Remove their photos if no remaining recipe references them. Run validation and rebuild. You can also select **Personal recipes** in the interface while retaining the examples.

## Project structure

~~~text
data/
  recipes/demo/          Clearly labeled starter examples
  recipes/personal/      Authoritative personal recipe JSON
  collections/demo/     Demonstration-only collections
  collections/personal/ Collections referencing personal recipe IDs
schemas/                Versioned recipe and collection JSON Schema
src/lib/                Data loading, validation, types, quantity scaling
src/pages/              Static Astro routes
src/components/         Presentation components
src/layouts/            Shared page shell
src/scripts/            Browser interactions
src/styles/             Tailwind import and presentation styles
scripts/                Validation and import commands
tests/                  Automated tests
public/images/          Local recipe photographs
docs/                   Data model and reusable import prompt
~~~

Recipe data is independent of Astro components. Validation and scaling are reusable TypeScript modules. A static build generates one page per recipe. Adding or editing JSON requires a rebuild for a production site; the development server reloads changes locally.

## Deployment and future Wix integration

Source is published in the public [headisbagent/cookbook repository](https://github.com/headisbagent/cookbook). Website hosting is a separate step: this repository has no deployment workflow or configured live cookbook URL. When ready, any host that serves static files can serve the contents of `dist/` after `npm ci` and `npm run build`. Serve directory indexes such as `recipes/my-recipe/index.html`; no SPA rewrite or server process is needed. Rebuild after every data or source change.

For a domain root, leave `BASE_PATH` unset or `/`. For a subdirectory, set a leading and trailing slash such as `/cookbook/` before building. `SITE_URL` can identify the eventual origin. These are **build-time environment variables**; setting them only on a running file server does not change an existing build.

The preferred integration with the existing Wix site is a Wix page at https://www.alanjenn.com/cookbook that embeds the separately hosted cookbook. The proposed standalone host is GitHub Pages at https://headisbagent.github.io/cookbook/; it has not been deployed or verified. The Wix page and embedded app have different hosting addresses.

PowerShell example for the proposed standalone GitHub Pages build:

~~~powershell
$env:SITE_URL = 'https://headisbagent.github.io'
$env:BASE_PATH = '/cookbook/'
npm run verify
npm run preview
~~~

Set these variables in the host's build settings or shell before building. The configuration reads process environment variables directly. BASE_PATH configures the app on its actual host; it does not create the Wix page.

The [Wix handoff](docs/website-integration.md) contains the implementation steps, embed acceptance checks, and a ready-to-copy request for the Codex session updating the personal website. It includes an Open cookbook separately link for direct recipe access and browser features restricted inside frames. This plan keeps the main website on Wix and requires no custom subdomain or DNS change. Hosting and Wix publication are still pending.

## Development conventions

Read [AGENTS.md](AGENTS.md) before changing code. The [recipe schema](schemas/recipe.schema.json) is the formal data contract, with additional cross-record and semantic checks in `src/lib/validation.ts`. Keep the schema, TypeScript types, import prompt, and tests aligned. Do not add backend infrastructure or vendor adapters for changes that can remain static.
