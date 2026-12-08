# Instructions for coding agents

## Scope and authorization

- This is a local personal cookbook for Alan Jenn, built with Astro, TypeScript, and Tailwind CSS. Keep it hosting-platform agnostic and static-first.
- Do not deploy, publish, push a repository, create a remote, or change Wix/domain configuration unless the user explicitly requests it. Local builds and tests are appropriate.
- Never invent personal cooking experiences, notes, tests, favorites, source attribution, or revision history. Only the user can supply their personal history.
- Demonstrations stay clearly labeled, use `demo-` IDs and `isDemo: true`, and remain separate from personal recipes and collections. Do not silently convert them into permanent personal content.

## Architecture and data

- Public source repository: https://github.com/headisbagent/cookbook. Keep it independent from the Wix personal website; read docs/website-integration.md for the integration contract and handoff.

- Individual JSON files in `data/recipes/` are authoritative. Do not duplicate recipe facts in components or generated TypeScript lists.
- Use `data/recipes/personal/<id>.json` and `data/collections/personal/<id>.json` for personal content. Keep examples under the corresponding `demo/` directories.
- Preserve stable IDs when a recipe title changes. Collection references use IDs, not file paths or titles.
- `schemas/recipe.schema.json` and `schemas/collection.schema.json` define schema version 1. Preserve the version when making compatible content changes. Plan explicit data migration before changing the schema version.
- Keep `src/lib/types.ts`, schema definitions, validation, tests, and `docs/import-from-chatgpt.md` synchronized when changing the data contract.
- Keep quantity math and validation in `src/lib/`, reusable outside Astro. Preserve structured fractions, ranges, text quantities, optional ingredients, and `scalable: false` semantics.
- Keep presentation in components/styles and client behavior in `src/scripts/`. Do not add a database, backend API, client framework, or state-management dependency without a concrete need.
- Reuse `assetUrl()` or `import.meta.env.BASE_URL` for local links and assets. Production builds must work at a root or a configured subdirectory.
- The import command creates new files only. Preserve full-dataset validation, atomic creation, path containment, and refusal to overwrite. Never bypass these checks to make an import succeed.
- Keep `.tools/`, `node_modules/`, `.astro/`, and `dist/` ignored. Do not commit credentials or environment secrets. `package-lock.json` is tracked.

## Interface

- Treat the application as a reference database for recipes the user has cooked. Keep the interface extremely minimalist, informational, and picture-free, like a notebook or library catalog.
- Use compact recipe tables, monochrome system typography, and restrained spacing to show many recipes at once. Preserve readable text, responsive layouts, and touch-friendly cooking controls.
- Do not add slogans, mottos, promotional copy, decorative imagery, or visible recipe/collection descriptions. Preserve description and photo fields in authoritative JSON without rendering or fetching photographs in the interface.
- Keep search, sorting, cuisine/category/tag/equipment filters, and collection filtering available in the compact catalog. Recipe pages should prioritize ingredients, instructions, quantities, times, and operational controls.
- Use semantic HTML, visible focus styles, labels, accessible status messages, and reduced-motion support.
- Keep recipe text available without JavaScript. Browser storage and screen wake locks are optional enhancements; failure must not break cooking.
- Serving adjustment changes ingredient quantities, not instruction times or temperatures. Make this clear in the interface.
- Verify print formatting and cooking mode when changing recipe structure. Printing must include every instruction, including when cooking mode is active.
- Photo metadata remains supported for possible future use. Stock/demo photographs are illustrative and must never imply that they depict Alan’s own cooking or the exact prepared recipe.

## Workflow and verification

Use the scripts already in `package.json`; install with `npm ci` on a fresh checkout. Use Node.js 22.19 or newer, preferably the latest Node 22 or 24 LTS.

~~~sh
npm run validate
npm run check
npm test
npm run build
~~~

`npm run verify` runs the complete sequence. Run relevant checks after changes; the build validates recipe files before generating static output. Add meaningful tests for quantity rules, schema behavior, cross-record constraints, or import safety when those behaviors change. Do not add tests that merely mirror CSS or copy implementation details.

For UI changes, check a desktop and narrow mobile viewport, search/filter combinations, the empty state, serving controls, checkboxes, timers, cooking navigation, keyboard use, and printing when relevant. Check a subdirectory build after changing routing or asset links. If browser verification is unavailable, report that limit honestly.

Update README or the data model when commands, architecture, or authoring workflows change. Keep dependency additions small and justified.
