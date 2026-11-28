---
name: software-design-as-diagram
description: Create or update a standalone interactive HTML architecture diagram with draggable component cards, clickable details, source links, a minimap, and request-trace highlighting. Use for browser-ready system, workflow, or request maps that can be shared as one file.
---

# Software Design as Diagram

Use the bundled viewer to turn a repository's architecture into an offline HTML diagram. Keep the editable JSON model with the project when it needs to be maintained. The viewer has no browser dependencies.

1. Identify the questions the diagram should answer. Inspect the relevant entry points, handlers, state, and integration boundaries. Each arrow should represent a verified relationship. Label planned or uncertain behavior where it appears.
2. Start with [assets/starter.json](assets/starter.json). Use [the model reference](references/model.md) for layout, edge routing, detail panels, source links, and traces. Group cards into lanes when the grouping helps readers follow the system. Keep card text short and put implementation detail, code excerpts, and exact revision links in the panel.
3. Write the model and generate the shareable artifact with Python 3.

```sh
python3 "<skill-dir>/scripts/build.py" "<diagram-model.json>" "<output.html>"
```

4. Open the output directly from disk. Check that cards fit, arrows and labels are clear, a trace highlights the expected path, and a representative card opens its details. For larger or mobile-facing diagrams, check that zoom, pan, and fit keep the diagram usable. Link the resulting HTML and editable model when both are deliverables.

All model data is embedded in the output, even when the detail panel is closed. Include source excerpts, prompts, and links only when they are relevant and appropriate for the intended audience. Use fictional examples when distributing the skill itself.
