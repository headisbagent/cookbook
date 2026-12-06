# Recipe data model

The authoritative files are `data/recipes/{personal,demo}/<id>.json`. The app imports them at build time; the CLI reads the same files directly. Both paths use shared validation. [Recipe JSON Schema](../schemas/recipe.schema.json) defines the full shape, and [TypeScript types](../src/lib/types.ts) describe it for code.

## Identity and metadata

Every recipe has `schemaVersion: 1` and a unique, stable lowercase hyphenated `id`, up to 100 characters. IDs also determine URLs. Titles and descriptions are plain text. `cuisines`, `categories`, `tags`, and `equipment` are unique string arrays; use consistent labels because filters use their exact spelling. Empty arrays are allowed.

`status` is `draft`, `tested`, `favorite`, or `archived`. Archived recipes retain their direct pages but are omitted from the main recipe library. Only mark recipes tested or favorite on the user’s evidence. `isDemo` separates illustrative records from personal content. Demo recipes require a `demo-` ID, a demonstration source, draft status, and no personal notes.

## Servings and timing

`servings` records the original yield as an integer from 1 to 1000. `timing` contains `prepMinutes`, `cookMinutes`, `restMinutes`, and `totalMinutes`, all nonnegative minute counts. Total time must equal the sum of the three phases. Assign overlapping work to one phase rather than counting it twice. Do not invent missing timing facts during extraction.

Serving controls scale ingredient quantities from the original servings without modifying stored JSON. They do not change timing, temperature, or numbers embedded in prose. A doubled batch can still require different equipment or judgment.

## Ingredients

Each entry belongs to an `ingredientGroups` item with `title` and `ingredients`. An ingredient has its own ID, unique within the entire recipe, and a `name`. Optional fields are `quantity`, `unit`, `preparation`, `optional`, and `scalable`. If no amount was provided, omit `quantity`; do not substitute zero. Units remain as supplied rather than being automatically converted.

| Quantity | JSON representation | Example behavior at 2× |
| --- | --- | --- |
| Number | `2` | `4` |
| Fraction | `{"numerator":1,"denominator":4}` | `½` |
| Range | `{"min":1,"max":2}` | `2–4` |
| Fractional range | `{"min":{"numerator":1,"denominator":2},"max":1}` | `1–2` |
| Nonnumeric | `{"text":"to taste"}` | `to taste` |
| Unspecified | Omit `quantity` | No quantity displayed |

Numbers must be positive. Fractions use positive integer numerators and denominators; ranges require minimum ≤ maximum. `scalable: false` preserves the original amount even for numeric quantities. `optional: true` identifies an optional ingredient independently of its quantity. These flags default to scalable and required when omitted.

Quantities are not rounded in the authoritative data. Display uses familiar fractions where exact and useful decimal precision otherwise. Ingredient checkboxes are a browser convenience and do not alter recipes.

## Instructions

Each `instructionGroups` item has a `title` and nonempty `steps`. Steps have IDs unique across the recipe and plain `text`. An optional `timer` contains a positive integer `seconds` (at most 604800) and a `label`. An optional `temperature` contains numeric `value`, `unit` (`C` or `F`), and `target` (`oven`, `food`, or `pan`). Only extract a timer or temperature when supported by the source. Doneness and food safety remain cooking decisions; timers are reminders.

## Supporting content, provenance, and photos

Required supporting fields can be empty arrays:

- `notes`: personal observations supplied by the user.
- `techniques`: objects with `title` and `text`.
- `substitutions`: objects with `ingredient` and `substitute`.
- `makeAhead` and `storage`: plain-text instruction arrays.

`source` contains required `name` and `type` (`original`, `adapted`, `conversation`, or `demonstration`). `url` and `author` are optional. Attribute the actual source; do not invent a URL or imply authorship that the conversation does not establish.

`photos` can be empty. Each photo has `src` and `alt`, with optional `credit` and `sourceUrl`. Local source paths begin with `/` and refer to files under `public/`; for example `/images/pasta.jpg` maps to `public/images/pasta.jpg`. Use `https://` image URLs only when external fetching is acceptable. Local files keep the cookbook self-contained. Image credits describe images, independently of recipe sources.

`revisions` contains at least one `{ "date": "YYYY-MM-DD", "summary": "…" }` entry, ordered oldest to newest. Record the actual import or edit date and what changed. Do not reconstruct fictional cooking history.

## Collections and validation

Collections live in `data/collections/{personal,demo}/<id>.json` and follow [their own schema](../schemas/collection.schema.json):

~~~json
{
  "schemaVersion": 1,
  "id": "weeknight-dinners",
  "title": "Weeknight dinners",
  "description": "Recipes for an ordinary evening.",
  "isDemo": false,
  "recipeIds": ["an-existing-personal-recipe-id"]
}
~~~

The example ID above must be replaced with a recipe already in the collection’s dataset. Collections cannot reference unknown recipes or mix demonstration and personal recipes. A recipe may appear in multiple collections; IDs are unique within each collection.

`npm run validate` checks JSON shape, semantic rules, canonical file placement, duplicate recipe/collection/ingredient/step IDs, collection references, dates, timing totals, ranges, demonstration separation, and existence of local photo files. Invalid data fails the build. Validation checks the data contract, not the accuracy or safety of a cooking method.
