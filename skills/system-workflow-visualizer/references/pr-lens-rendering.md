# How PR Lens renders animated SVGs

This describes the verified renderer architecture in `@coldtea/pr-lens-renderer` 0.6.3. Reinspect the installed package when exact implementation details matter because versions can change.

## Pipeline

1. `@coldtea/pr-lens-schema` parses the strict graph document and checks references, limits, ids, lenses, views, flow steps, and walkthrough targets.
2. The renderer applies optional repository corrections and resolves the selected view into a scoped graph.
3. A lens-specific layout computes geometry:
   - Architecture ranks nodes deterministically, seats them in fixed-width lanes, measures text from bundled tables, routes edges around occupied cards, expands congested corridors, and places label pills.
   - Data flow lays out participant columns, lifelines, activation bars, ordered message rows, repeats, returns, and self-messages.
   - Data model lays out stores, tables, columns, and routed relations.
4. Lens-specific painters turn that geometry into escaped XML strings: `<rect>`, `<path>`, `<text>`, `<marker>`, `<mask>`, `<filter>`, and grouped `<g>` elements.
5. The document wrapper adds a deterministic `viewBox`, accessible title/description, embedded theme CSS, arrow-marker definitions, and a background when required.
6. Animation is embedded in the SVG itself:
   - Architecture edges use an SVG `<animateMotion>` pulse along the routed path.
   - Data-flow messages share a deterministic cycle and animate one ordered message crossing at a time, including repeated steps.
   - The walkthrough uses CSS `@keyframes` to move a camera group, resize a focus mask and rim, fade captions, and fill progress pips.
7. The walkthrough renderer nests only the visited diagram bodies into one 870-pixel-wide SVG. A deterministic atlas maps node, edge, table, and message ids to boxes so each walkthrough focus can frame the exact region without DOM measurement.
8. `renderAll` creates light/dark SVGs for every view, hashes the SVG bytes, names each asset with its content hash, and writes a manifest. Identical input produces identical bytes.

## Why the output works in GitHub

Each SVG is self-contained: no JavaScript, external CSS, images, web fonts, browser layout measurement, clock, random value, or network request. Basic SVG animation and embedded CSS survive image-proxy delivery. Light and dark themes are separate files selected with a `<picture>` element because an SVG loaded as an image cannot read the parent page theme.

## What makes it visually distinctive

- Fixed lane bands and consistent cards create a stable mental map.
- Deltas control outline color, badges, removed-state ghosting, and edge tone.
- One hero edge gets stronger emphasis.
- Rounded routed edges and label pills keep dense graphs legible.
- Moving pulses explain direction without JavaScript.
- The walkthrough combines camera motion, a soft focus mask, a rim, captions, and progress bars in one portable SVG.

## Extension boundary

Do not fork the renderer merely to add workflow completeness. Completeness belongs in graph authoring: explicit guard nodes, labeled alternate edges, focused views, ordered flows, and walkthrough steps. Extend the renderer only when a genuinely new visual primitive or lens is required.
