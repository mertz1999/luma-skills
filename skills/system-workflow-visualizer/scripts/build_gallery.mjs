#!/usr/bin/env node

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";

const [, , manifestArg, outputArg] = process.argv;
if (!manifestArg || !outputArg) {
  console.error("Usage: build_gallery.mjs <manifest.json> <output.html>");
  process.exit(2);
}

const manifestPath = resolve(manifestArg);
const base = dirname(manifestPath);
const output = resolve(outputArg);
if (!output.toLowerCase().endsWith(".html")) {
  console.error("Output path must end in .html");
  process.exit(2);
}
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const graphPath = join(base, "drawn.graph.json");
const graph = JSON.parse(await readFile(graphPath, "utf8"));

const escape = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const assetFile = async (asset) => {
  if (!asset?.path) throw new Error(`Asset ${asset?.id ?? "<unknown>"} has no path`);
  const path = resolve(base, asset.path);
  if (path !== base && !path.startsWith(base + sep)) throw new Error(`Asset path escapes manifest directory: ${asset.path}`);
  return (await readFile(path)).toString("base64");
};

const views = new Map();
const visit = (items = []) => {
  for (const item of items) {
    views.set(item.id, item);
    visit(item.children);
  }
};
visit(graph.views);

const groups = [];
const byKey = new Map();
for (const asset of manifest.assets ?? []) {
  const key = asset.view ?? `lens:${asset.lens}`;
  let group = byKey.get(key);
  if (!group) {
    const view = asset.view ? views.get(asset.view) : undefined;
    group = { key, title: view?.title ?? `${asset.lens} workflow`, summary: view?.summary ?? graph.summary ?? "", assets: [] };
    byKey.set(key, group);
    groups.push(group);
  }
  group.assets.push(asset);
}

const picture = async (assets, alt) => {
  const light = assets.find((asset) => asset.theme === "light");
  const dark = assets.find((asset) => asset.theme === "dark");
  const neutral = assets.find((asset) => asset.theme === "neutral");
  const fallback = light ?? neutral ?? dark ?? assets[0];
  if (!fallback) return "";
  const fallbackData = await assetFile(fallback);
  const darkSource = dark && dark !== fallback
    ? `<source media="(prefers-color-scheme: dark)" srcset="data:image/svg+xml;base64,${await assetFile(dark)}">`
    : "";
  return `<picture>${darkSource}<img src="data:image/svg+xml;base64,${fallbackData}" alt="${escape(alt)}"></picture>`;
};

const sections = [];
const walkthrough = manifest.walkthrough ?? [];
if (walkthrough.length) {
  sections.push(`<details open><summary>Guided walkthrough <small>${walkthrough[0]?.steps ?? ""} animated steps</small></summary><div class="diagram">${await picture(walkthrough, `Guided walkthrough of ${graph.title}`)}</div></details>`);
}
for (const group of groups) {
  sections.push(`<details${sections.length === 0 ? " open" : ""}><summary>${escape(group.title)}<small>${escape(group.summary)}</small></summary><div class="diagram">${await picture(group.assets, group.title)}</div></details>`);
}

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${escape(graph.title)}</title>
<style>
:root{--bg:#f3f6fb;--panel:#fff;--text:#172033;--muted:#5c667b;--line:#d7deea;--accent:#2457d6;--shadow:0 16px 44px rgba(22,34,58,.1)}
@media(prefers-color-scheme:dark){:root{--bg:#0b1020;--panel:#12192d;--text:#ecf2ff;--muted:#aab7d0;--line:#2c3854;--accent:#88a7ff;--shadow:0 16px 44px rgba(0,0,0,.35)}}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 10% 0%,rgba(72,112,226,.14),transparent 36rem),var(--bg);color:var(--text);font:15px/1.5 Inter,ui-sans-serif,system-ui,sans-serif}main{width:min(1480px,calc(100% - 28px));margin:auto;padding:38px 0 64px}header{margin-bottom:24px}.eyebrow{color:var(--accent);font-size:12px;font-weight:800;letter-spacing:.13em;text-transform:uppercase}h1{max-width:1050px;margin:8px 0;font-size:clamp(30px,4vw,58px);line-height:1.03;letter-spacing:-.045em}p{max-width:1000px;margin:0;color:var(--muted);font-size:18px}details{margin-top:16px;border:1px solid var(--line);border-radius:18px;background:var(--panel);box-shadow:var(--shadow);overflow:hidden}summary{display:flex;align-items:baseline;gap:12px;padding:18px 20px;cursor:pointer;font-size:18px;font-weight:800}summary small{color:var(--muted);font-size:13px;font-weight:500}.diagram{padding:0 14px 14px;overflow:auto}.diagram picture,.diagram img{display:block;width:100%}.diagram img{min-width:760px;height:auto;border-radius:12px}details:first-of-type .diagram img{min-width:0}footer{margin-top:24px;color:var(--muted);font-size:13px}@media(max-width:760px){summary{align-items:flex-start;flex-direction:column;gap:2px}main{width:min(100% - 18px,1480px);padding-top:24px}}
</style></head><body><main><header><div class="eyebrow">System workflow · animated PR Lens diagrams</div><h1>${escape(graph.title)}</h1><p>${escape(graph.summary)}</p></header>${sections.join("\n")}<footer>Self-contained offline diagram generated by System Workflow Visualizer.</footer></main></body></html>`;

await mkdir(dirname(output), { recursive: true });
await writeFile(output, html, "utf8");
console.log(`${output} (${Buffer.byteLength(html, "utf8")} bytes)`);
