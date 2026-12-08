# Personal website integration

## Project identity

- Source repository: https://github.com/headisbagent/cookbook
- Main website: https://www.alanjenn.com/ (currently hosted on Wix).
- Proposed cookbook address: `https://cookbook.alanjenn.com/`.
- The proposed cookbook address is not a verified live deployment. Repository publication does not deploy the website.
- Stack: Astro, TypeScript, Tailwind CSS; static HTML output with browser interactions.
- Data: individual recipe JSON files in `data/recipes/`, with JSON Schema validation and collections referencing stable recipe IDs.

## Recommended arrangement

Keep the cookbook in its own repository and deploy it as its own static site. Keep the personal website's project entry and navigation in the personal website project. Link that entry to the cookbook's source repository now and to its live subdomain after hosting is configured and verified.

Use a normal project link so recipe URLs, printing, and mobile cooking controls open as a standalone page. Recipe edits stay in this repository; the website project needs only the source and live URLs.

GitHub Pages is a suitable initial hosting option for this public static repository. The same `dist/` output can also be hosted by another static host without changing the recipe model or adding a backend. Hosting remains a separate, explicitly requested step.

With Wix, a subdomain can point to an external host while the main site stays on Wix. Configure the `cookbook` DNS record at whichever provider manages the domain's DNS: Wix for a nameserver connection, or the domain's DNS host when Wix uses pointing. Use the records required by the selected cookbook host.

A `/cookbook/` path on the main Wix domain requires a serving/routing integration. The separate subdomain is the simpler arrangement for the current Wix site.

## Build contract

- Node.js: 22.19 or newer; use a current Node 22 or 24 LTS.
- Install: `npm ci`.
- Verify: `npm run verify`.
- Build: `npm run build`.
- Output directory: `dist/`.
- Runtime: static file hosting; no server, database, API keys, or host adapter.
- Preserve directory-index URLs such as `recipes/easy-fluffy-pancakes/index.html`.

For the proposed custom subdomain, set these environment variables during the future build:

```text
SITE_URL=https://cookbook.alanjenn.com
BASE_PATH=/
```

If a temporary GitHub Pages project address is used first, its build configuration is:

```text
SITE_URL=https://headisbagent.github.io
BASE_PATH=/cookbook/
```

These variables are read from the build process environment. A different URL configuration requires a fresh build. The GitHub Pages deployment workflow and custom domain have not been configured here.

## Handoff for the personal website project

Copy this request into the Codex conversation working on the website:

```text
Add Cookbook as a visible project on my personal website, following that project's existing conventions.

Read the integration contract at:
https://github.com/headisbagent/cookbook/blob/main/docs/website-integration.md

The cookbook is a separate Astro/TypeScript/Tailwind application:
https://github.com/headisbagent/cookbook

Add a Source link to that repository now. Use factual project information: a personal recipe reference with search, filters, recipe scaling, cooking mode, and JSON recipe data.

The planned live address is https://cookbook.alanjenn.com/; it is not yet deployed or verified. Add a live Cookbook link only after a working deployment is confirmed.

Keep the recipe source and application code in the cookbook repository. The website project should keep its project listing and links. Preserve the cookbook's minimalist, picture-free reference interface.

My main website currently uses Wix. Its Projects listing or menu can link to the external cookbook. Cookbook hosting and the subdomain DNS setup are a separate next step; do not change domain routing or deploy as part of the project-listing edit without my instruction.
```

## References

- [Astro: deploying to GitHub Pages](https://docs.astro.build/en/guides/deploy/github/)
- [Wix: connecting a subdomain to an external resource](https://support.wix.com/en/article/connecting-a-subdomain-to-an-external-resource)
- [Wix: adding an external link to a menu](https://support.wix.com/en/article/wix-editor-adding-a-new-item-to-your-site-menu)
