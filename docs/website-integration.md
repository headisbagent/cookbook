# Wix cookbook handoff

## Goal and current state

Add Cookbook as a visible project on Alan's existing Wix website and provide a page at `https://www.alanjenn.com/cookbook`.

- Main site: `https://www.alanjenn.com/`; update the existing Wix site.
- Public cookbook repository: https://github.com/headisbagent/cookbook
- Cookbook source and recipe data remain in this repository.
- The GitHub repository is published. No standalone cookbook deployment or working Wix cookbook page has been verified.
- GitHub Pages was not configured when this handoff was prepared.
- This handoff replaces the earlier subdomain-first recommendation. A custom subdomain is optional.

## Agreed integration

Create or reuse a Wix page with slug `cookbook` and embed the separately hosted cookbook using Wix's **Embed a Site** element. Add a Cookbook entry to the website's project listing or navigation, following the existing site's conventions.

This gives visitors a Wix page at `/cookbook`. Recipe navigation takes place inside the embedded application. It does not create native Wix routes such as `/cookbook/recipes/easy-fluffy-pancakes/`.

Keep a visible **Open cookbook separately** link next to the embed. This opens the confirmed standalone URL and provides direct access for sharing recipe links, printing, or using browser features restricted inside frames. Add a **Source** link to the public GitHub repository.

The cookbook remains a static Astro application. Recipe changes are made here and published to its static host; Wix keeps the page, project entry, and links. Recipe JSON is not copied into Wix CMS.

[Wix's embed guide](https://support.wix.com/en/article/wix-editor-embedding-a-site-or-a-widget) describes the existing-site embedding approach.

## URL and build configuration

The Wix page address and the embedded app's address are separate:

| Purpose | Address | State |
| --- | --- | --- |
| Wix page visitors open | `https://www.alanjenn.com/cookbook` | Requested; not verified live |
| Suggested standalone app host | `https://headisbagent.github.io/cookbook/` | Proposed GitHub Pages deployment; not live yet |
| Source repository | `https://github.com/headisbagent/cookbook` | Public |

Use the confirmed standalone URL if a different static host has already been selected in the website session.

For the proposed GitHub Pages address, set these variables **during the cookbook build**:

```text
SITE_URL=https://headisbagent.github.io
BASE_PATH=/cookbook/
```

`BASE_PATH` describes where the app files are served on their own host. It does not create the Wix page or route requests through Wix. Embedding the GitHub Pages address does not require setting `SITE_URL` to `alanjenn.com`.

If the standalone app is instead served from a host's domain root, use that actual origin for `SITE_URL` and `BASE_PATH=/`. A custom subdomain is not required for the iframe plan.

## Cookbook deployment contract

- Runtime: static HTML, CSS, and browser JavaScript.
- Framework: Astro with TypeScript and Tailwind CSS.
- Node: Node 22 LTS, at least 22.19.
- Install: `npm ci`.
- Full verification: `npm run verify`; this includes validation, type checks, tests, and the production build.
- Build alone: `npm run build`.
- Static output: `dist/`.
- Preserve directory indexes, including `recipes/easy-fluffy-pancakes/index.html`.
- Recipe JSON files are authoritative; the application has no backend, database, or API keys.
- Set build variables before verification/build. Changing server settings after the build does not rewrite the output.

GitHub Pages is the suggested initial host because the source repository is already public. Follow the [official Astro GitHub Pages guide](https://docs.astro.build/en/guides/deploy/github/) when deployment is authorized. Another static host can serve the same output.

Verify that the standalone catalog and a directly loaded recipe work over HTTPS before using the URL in Wix. Confirm that the final host permits the app to be framed by the Wix page.

## Wix implementation

1. Identify the existing Wix site connected to `www.alanjenn.com` and inspect whether a Cookbook page/project entry already exists.
2. Create or update that page and set its URL slug to `cookbook` using the current editor's page/SEO settings. Preserve the site's canonical choice of `www` and any existing redirects.
3. Add a simple heading and the **Open cookbook separately** and **Source** links.
4. In Wix Editor, choose **Add Elements → Embed Code → Embed a Site**, then enter the verified standalone HTTPS URL. Use the equivalent site-embed element if the existing site is in Studio or another Wix editor.
5. Size the embed for the available content width and give it enough height for recipe browsing. Adjust the Wix container in the desktop and mobile editors; the app's responsive CSS alone does not size the outer Wix element.
6. Add a Cookbook project entry or menu item linking to the Wix `/cookbook` page. Keep the factual Source link available even while hosting is pending.
7. Verify the Wix page and its navigation at desktop and phone sizes before publishing under the authorization already established in the website session.

Keep the cookbook interface compact, monochrome, informational, and picture-free. Preserve search, filters, collections, scaling, checklists, timers, cooking mode, and printing. The surrounding Wix page needs no slogans, recipe descriptions, or decorative images.

Wix references: [page URL settings](https://support.wix.com/en/article/customizing-your-pages-seo-settings-in-the-seo-panel), [site embeds](https://support.wix.com/en/article/wix-editor-embedding-a-site-or-a-widget), [mobile embed behavior](https://support.wix.com/en/article/wix-editor-html-code-on-mobile).

## Embed behavior to verify

- The catalog fits the frame at narrow phone widths; ingredient rows and cooking controls remain usable.
- Long recipes can be scrolled without cropped controls or an impractically small viewport.
- Recipe navigation, search/filter reset, and collections work inside the frame.
- **Open cookbook separately** leads to the working app; directly loading a recipe URL on that host also works.
- Print is tested from the embed and from a standalone recipe. If Wix/browser sandboxing blocks the embedded print dialog, use the standalone link as the supported print route.
- Checklists remain usable when browser storage is unavailable. Persistence can differ between an embedded app and a standalone page.
- Cooking mode and timers work. Screen wake lock is an optional enhancement and may be unavailable in an embedded context.
- The cookbook remains picture-free, with source attribution and personal/demo separation intact.

These are functional acceptance checks for the actual integration. Do not promise that sandboxed printing, storage, or wake lock will work before testing. See [MDN's iframe reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe) and [Screen Wake Lock API documentation](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API).

If no cookbook host is live yet, prepare the page and project entry without presenting an unverified embed as a working feature. Follow the deployment/publishing authorization already given in the website session; this document itself adds no authorization to deploy, publish Wix edits, or change DNS.

## Ready-to-copy request for the other Codex session

```text
Update my existing Wix website, https://www.alanjenn.com/, to feature my Cookbook project.

Read this handoff first:
https://github.com/headisbagent/cookbook/blob/main/docs/website-integration.md

The source repository is:
https://github.com/headisbagent/cookbook

My preferred visitor address is https://www.alanjenn.com/cookbook. Use an existing-site Wix page with slug cookbook, embedding the separately hosted app. Keep the cookbook code and recipe JSON in their own repository.

The suggested standalone host is https://headisbagent.github.io/cookbook/, but it is not deployed or verified yet. Confirm hosting status before embedding. If deployment is authorized in this session, follow the handoff's build settings and verify the standalone app first; otherwise prepare the remaining deployment work for review.

Add a visible Cookbook project/menu entry linking to the Wix page, plus Source and Open cookbook separately links. Preserve the cookbook's minimalist, picture-free interface.

Check desktop/mobile frame sizing, scrolling, search, recipe navigation, scaling, checklists, timers, cooking mode, and printing. Keep the standalone link as a fallback for browser features restricted by Wix's iframe.

Work within the publication/deployment authorization already established in this conversation. Keep the main site on its existing Wix setup; this integration uses an iframe and does not require changing DNS.

Report the final Wix page URL, standalone app URL, source URL, publication status, and any remaining blockers accurately.
```

## Completion record for the implementing session

Return the following once implementation is complete:

- Wix page URL and whether it is draft, previewed, or published.
- Verified standalone app URL and hosting provider.
- Cookbook commit/version used for deployment.
- Project/menu entry location and Source/Open separately link targets.
- Desktop/mobile checks and any embed feature limitations.
- Remaining work or access requirements.

This repository handoff prepares the integration; it does not claim that the Wix page or standalone hosting is already live.
