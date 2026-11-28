# Software Design as Diagram

Turn a software architecture or workflow into a single interactive HTML file that opens directly in a browser. The viewer supports draggable cards, zoom and pan, a minimap, and request traces that highlight a path through the system. Click a card to inspect its details, connected components, source links, and copyable examples.

## How it works

1. The agent reads the relevant repository entry points, handlers, storage code, and integrations. It uses that evidence to describe what each component does and the direction of each connection.
2. The agent writes a JSON model for the cards, lanes, edges, and request traces. The model also holds card details and optional links to the inspected source revision. Edit this model to revise the design and adjust card positions.
3. The Python builder validates the model and embeds it into the bundled HTML viewer. The diagram runs offline in the browser. Opening a source link still requires access to its destination.

The [skill instructions](SKILL.md) describe the agent workflow. The [starter model](assets/starter.json) shows a fictional document library. The [model reference](references/model.md) explains the data format and layout.

## Try the example

Run from the root of `luma-skills` with Python 3.8 or later.

```sh
python3 skills/software-design-as-diagram/scripts/build.py \
  skills/software-design-as-diagram/assets/starter.json \
  document-library.html
```

Open `document-library.html` from disk. Choose **Publish a draft** in the trace selector, then click **Publish a document** to inspect that component.

To create your own diagram, copy and edit the starter model or invoke the installed skill in a project. Keep the JSON if you plan to update the diagram. Share the generated HTML with readers who need to explore it.
