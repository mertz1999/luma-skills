#!/usr/bin/env python3
"""Build the standalone architecture viewer from a diagram model."""

import argparse
import json
import math
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import urlsplit

TEMPLATE = Path(__file__).resolve().parents[1] / "assets" / "viewer.html"
MARKER = '"__DIAGRAM_MODEL__"'
NODE_TYPES = {"app", "browser", "external", "store", "write"}
EDGE_TYPES = {"main", "external", "feedback", "write"}
SIDES = {"t", "tl", "b", "l", "r"}
ICONS = {
    "network", "chat", "shield", "filter", "code", "mic", "wave", "split",
    "spark", "layers", "db", "tools", "note", "cycle", "check",
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def is_text(value):
    return isinstance(value, str) and bool(value.strip())


def is_number(value):
    return type(value) in (int, float) and math.isfinite(value)


def is_point(value):
    return isinstance(value, list) and len(value) == 2 and all(map(is_number, value))


def is_link(value):
    if not is_text(value) or any(char.isspace() for char in value):
        return False
    url = urlsplit(value)
    return url.scheme in {"http", "https"} and bool(url.hostname)


def rows(value, label, min_columns, max_columns):
    require(isinstance(value, list), f"{label} must be an array")
    require(
        all(isinstance(row, list) and min_columns <= len(row) <= max_columns for row in value),
        f"{label} rows must contain {min_columns} to {max_columns} fields",
    )
    return value


def indexed(items, label):
    require(isinstance(items, list), f"{label} must be an array")
    lookup = {}
    for item in items:
        require(isinstance(item, dict) and is_text(item.get("id")), f"Each {label} entry needs an ID")
        identifier = item["id"]
        require(identifier not in lookup, f"Duplicate {label} ID: {identifier}")
        lookup[identifier] = item
    return lookup


def validate(model):
    require(isinstance(model, dict) and is_text(model.get("title")), "Set a diagram title")
    require("project" not in model or is_text(model["project"]), "Project must be text")
    if "revision" in model:
        revision = model["revision"]
        require(
            isinstance(revision, dict) and is_text(revision.get("label")) and is_link(revision.get("url")),
            "Revision needs a label and an HTTP(S) URL",
        )

    canvas = model.get("canvas")
    require(isinstance(canvas, dict), "Set canvas width and height")
    width, height = canvas.get("width"), canvas.get("height")
    require(all(is_number(size) and size > 60 for size in (width, height)), "Invalid canvas dimensions")
    for y, label in rows(model.get("lanes", []), "Lanes", 2, 2):
        require(is_number(y) and 0 <= y < height and is_text(label), "Invalid lane")

    nodes = indexed(model.get("nodes"), "node")
    require(nodes, "Add at least one node")
    for identifier, node in nodes.items():
        x, y, w, h = node.get("x"), node.get("y"), node.get("w", 282), node.get("h")
        require(all(map(is_number, (x, y, w, h))), f"{identifier}: set numeric card bounds")
        require(
            min(x, y) >= 0 and min(w, h) > 0 and x + w <= width and y + h <= height,
            f"{identifier}: card extends outside the canvas",
        )
        require(all(is_text(node.get(key)) for key in ("tag", "title")), f"{identifier}: set a title and tag")
        require(node.get("type") in NODE_TYPES and node.get("icon") in ICONS, f"{identifier}: invalid type or icon")
        for key in ("copy", "small", "intro"):
            require(key not in node or is_text(node[key]), f"{identifier}: {key} must be text")
        tools = node.get("tools", [])
        require(isinstance(tools, list) and all(map(is_text, tools)), f"{identifier}: invalid tool list")
        for heading, items in rows(node.get("sections", []), f"{identifier} sections", 2, 2):
            require(is_text(heading) and isinstance(items, list) and all(map(is_text, items)), f"{identifier}: invalid section")
        for block in rows(node.get("code", []), f"{identifier} code", 2, 3):
            require(
                is_text(block[0]) and is_text(block[1]) and (len(block) == 2 or isinstance(block[2], bool)),
                f"{identifier}: invalid code block",
            )
        for label, url in rows(node.get("sources", []), f"{identifier} sources", 2, 2):
            require(is_text(label) and is_link(url), f"{identifier}: source needs a label and an HTTP(S) URL")

    edges = indexed(model.get("edges"), "edge")
    for identifier, edge in edges.items():
        for key in ("from", "to"):
            require(is_text(edge.get(key)) and edge[key] in nodes, f"{identifier}: unknown {key} node")
        require(edge.get("sideFrom") in SIDES and edge.get("sideTo") in SIDES, f"{identifier}: invalid edge sides")
        require(edge.get("type") in EDGE_TYPES, f"{identifier}: invalid edge type")
        require("label" not in edge or is_text(edge["label"]), f"{identifier}: label must be text")
        via = edge.get("via", [])
        require(isinstance(via, list) and all(map(is_point, via)), f"{identifier}: invalid waypoints")
        require("labelAt" not in edge or is_point(edge["labelAt"]), f"{identifier}: invalid label position")

    for identifier, trace in indexed(model.get("traces", []), "trace").items():
        require(identifier != "all" and is_text(trace.get("label")), f"{identifier}: invalid trace ID or label")
        path = trace.get("edges")
        require(
            isinstance(path, list) and path and all(is_text(edge) and edge in edges for edge in path),
            f"{identifier}: trace needs known edge IDs",
        )
        require(is_text(trace.get("text")), f"{identifier}: trace needs a description")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path, help="Diagram model JSON")
    parser.add_argument("output", type=Path, help="Standalone output HTML file")
    args = parser.parse_args()

    temporary = None
    try:
        require(args.output.suffix.lower() == ".html", "Output must have an .html extension")
        require(args.output.resolve() != TEMPLATE, "Output must differ from the viewer template")
        require(args.output.resolve() != args.model.resolve(), "Output must differ from the model")
        model = json.loads(args.model.read_text(encoding="utf-8"))
        validate(model)

        template = TEMPLATE.read_text(encoding="utf-8")
        require(template.count(MARKER) == 1, "Expected one model marker in the viewer template")
        # Prevent model text from closing the HTML script data block.
        payload = json.dumps(model, ensure_ascii=False, allow_nan=False).replace("<", "\\u003c")
        html = template.replace(MARKER, payload)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        with NamedTemporaryFile(
            mode="w", encoding="utf-8", dir=args.output.parent, prefix=".diagram-", delete=False
        ) as stream:
            temporary = Path(stream.name)
            stream.write(html)
        temporary.replace(args.output)
    except (OSError, ValueError, TypeError, OverflowError) as error:
        parser.exit(1, f"Could not build diagram: {error}\n")
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)

    print(args.output.resolve())


if __name__ == "__main__":
    main()
