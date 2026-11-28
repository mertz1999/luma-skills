# Diagram model

Use [the starter model](../assets/starter.json) as a complete example. Coordinates are in canvas pixels, measured from the top left.

| Field | Shape and purpose |
| --- | --- |
| `title`, `project` | Diagram title and optional project label. |
| `revision` | Optional object with a short `label` and an absolute HTTP(S) `url` for the source snapshot. |
| `canvas` | Object with numeric `width` and `height`. Size it for the card layout. |
| `lanes` | Optional array of `[y, label]` pairs. Each lane is a horizontal heading. |
| `nodes` | Array of cards with unique `id`, `x`, `y`, `h`, optional `w` (defaults to 282), `type`, `icon`, `tag`, and `title`. |
| `edges` | Array of connections with unique `id`, node IDs in `from` and `to`, ports in `sideFrom` and `sideTo`, and `type`. |
| `traces` | Optional array of `{id, label, edges, text}` objects. Select edge IDs for one real request path and describe the result in `text`. |

## Card content

- `copy` is the card summary. `small` is a short monospace label. `tools` is an optional array of short code-style labels.
- `intro` is the detail panel summary. `sections` is an array of `[heading, [bullet, ...]]` rows.
- `code` is an array of `[label, plainText, initiallyOpen?]` rows. Use it for examples, typed interfaces, or reviewed excerpts.
- `sources` is an array of `[label, absoluteHttpUrl]` rows. Point to the source at the inspected revision when it is available to the audience.
- Card types are `app`, `browser`, `external`, `store`, and `write`. Built-in icons are `network`, `chat`, `shield`, `filter`, `code`, `mic`, `wave`, `split`, `spark`, `layers`, `db`, `tools`, `note`, `cycle`, and `check`.

## Connections and layout

Use ports `t` (top center), `tl` (top offset left), `b` (bottom), `l` (left), and `r` (right). Edge types are `main` for application flow, `external` for external exchanges, `feedback` for return paths, and `write` for confirmed writes. Add a `label` when the endpoints alone do not explain the relationship.

Leave room between cards for arrowheads and labels. Use `via: [[x, y], ...]` to route around intervening cards and `labelAt: [x, y]` to place a detached label. The renderer follows moved card endpoints. Waypoint heights and explicit label positions stay anchored to the layout.
