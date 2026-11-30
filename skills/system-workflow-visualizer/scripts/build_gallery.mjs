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

const interactiveDiagram = async (assets, alt) => {
  const escapedAlt = escape(alt);
  return `<div class="diagram" data-diagram><div class="toolbar" role="toolbar" aria-label="View controls for ${escapedAlt}"><span class="hint">Drag to pan · wheel to zoom · double-click to reset</span><div class="actions"><button type="button" data-action="zoom-out" aria-label="Zoom out">−</button><output data-zoom aria-label="Current zoom">100%</output><button type="button" data-action="zoom-in" aria-label="Zoom in">+</button><button type="button" data-action="reset">Fit</button><button type="button" data-action="fullscreen">Full screen</button></div></div><div class="viewport" tabindex="0" aria-label="${escapedAlt}. Drag to pan, use the mouse wheel to zoom, or use the toolbar controls."><div class="stage">${await picture(assets, alt)}</div></div></div>`;
};

const sections = [];
const walkthrough = manifest.walkthrough ?? [];
if (walkthrough.length) {
  sections.push(`<details open><summary>Guided walkthrough <small>${walkthrough[0]?.steps ?? ""} animated steps</small></summary>${await interactiveDiagram(walkthrough, `Guided walkthrough of ${graph.title}`)}</details>`);
}
for (const group of groups) {
  sections.push(`<details${sections.length === 0 ? " open" : ""}><summary>${escape(group.title)}<small>${escape(group.summary)}</small></summary>${await interactiveDiagram(group.assets, group.title)}</details>`);
}

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${escape(graph.title)}</title>
<style>
:root{--bg:#f3f6fb;--panel:#fff;--text:#172033;--muted:#5c667b;--line:#d7deea;--accent:#2457d6;--shadow:0 16px 44px rgba(22,34,58,.1)}
@media(prefers-color-scheme:dark){:root{--bg:#0b1020;--panel:#12192d;--text:#ecf2ff;--muted:#aab7d0;--line:#2c3854;--accent:#88a7ff;--shadow:0 16px 44px rgba(0,0,0,.35)}}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 10% 0%,rgba(72,112,226,.14),transparent 36rem),var(--bg);color:var(--text);font:15px/1.5 Inter,ui-sans-serif,system-ui,sans-serif}body.lock-scroll{overflow:hidden}main{width:min(1480px,calc(100% - 28px));margin:auto;padding:38px 0 64px}header{margin-bottom:24px}.eyebrow{color:var(--accent);font-size:12px;font-weight:800;letter-spacing:.13em;text-transform:uppercase}h1{max-width:1050px;margin:8px 0;font-size:clamp(30px,4vw,58px);line-height:1.03;letter-spacing:-.045em}p{max-width:1000px;margin:0;color:var(--muted);font-size:18px}details{margin-top:16px;border:1px solid var(--line);border-radius:18px;background:var(--panel);box-shadow:var(--shadow);overflow:hidden}summary{display:flex;align-items:baseline;gap:12px;padding:18px 20px;cursor:pointer;font-size:18px;font-weight:800}summary small{color:var(--muted);font-size:13px;font-weight:500}.diagram{padding:0 14px 14px;background:var(--panel)}.toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0}.hint{color:var(--muted);font-size:12px}.actions{display:flex;align-items:center;gap:6px}.actions button{min-height:34px;border:1px solid var(--line);border-radius:9px;background:var(--panel);color:var(--text);padding:6px 11px;font:inherit;font-weight:700;cursor:pointer}.actions button:hover{border-color:var(--accent);color:var(--accent)}.actions button:focus-visible,.viewport:focus-visible{outline:3px solid color-mix(in srgb,var(--accent),transparent 55%);outline-offset:2px}.actions output{min-width:48px;color:var(--muted);font-variant-numeric:tabular-nums;text-align:center}.viewport{position:relative;height:clamp(420px,68vh,900px);overflow:hidden;border:1px solid var(--line);border-radius:12px;background:color-mix(in srgb,var(--bg),var(--panel) 35%);cursor:grab;touch-action:none}.viewport.dragging{cursor:grabbing}.stage{width:100%;transform-origin:0 0;will-change:transform}.stage picture,.stage img{display:block;width:100%;height:auto}.stage img{pointer-events:none;user-select:none;-webkit-user-drag:none}.diagram:fullscreen,.diagram.is-maximized{display:flex;position:fixed;inset:0;z-index:9999;flex-direction:column;height:100vh;padding:0 14px 14px;background:var(--bg)}.diagram:fullscreen .toolbar,.diagram.is-maximized .toolbar{flex:0 0 auto}.diagram:fullscreen .viewport,.diagram.is-maximized .viewport{flex:1;height:auto;border-radius:12px}.diagram:fullscreen .actions button,.diagram.is-maximized .actions button{background:var(--bg)}footer{margin-top:24px;color:var(--muted);font-size:13px}@media(max-width:760px){summary{align-items:flex-start;flex-direction:column;gap:2px}main{width:min(100% - 18px,1480px);padding-top:24px}.toolbar{align-items:flex-start;flex-direction:column}.actions{width:100%;flex-wrap:wrap}.actions button{flex:1}.hint{display:none}.viewport{height:65vh}}
</style></head><body><main><header><div class="eyebrow">System workflow · animated PR Lens diagrams</div><h1>${escape(graph.title)}</h1><p>${escape(graph.summary)}</p></header>${sections.join("\n")}<footer>Self-contained offline diagram generated by System Workflow Visualizer.</footer></main>
<script>
document.querySelectorAll("[data-diagram]").forEach(function(diagram){
  var viewport=diagram.querySelector(".viewport");
  var stage=diagram.querySelector(".stage");
  var zoomOutput=diagram.querySelector("[data-zoom]");
  var fullscreenButton=diagram.querySelector("[data-action='fullscreen']");
  var state={scale:1,x:0,y:0,dragging:false,pointerId:null,startX:0,startY:0,originX:0,originY:0};
  var minScale=.35;
  var maxScale=5;

  function clamp(value,min,max){return Math.min(max,Math.max(min,value));}
  function apply(){
    stage.style.transform="translate3d("+state.x+"px,"+state.y+"px,0) scale("+state.scale+")";
    zoomOutput.value=Math.round(state.scale*100)+"%";
    zoomOutput.textContent=zoomOutput.value;
  }
  function zoomAt(nextScale,clientX,clientY){
    var rect=viewport.getBoundingClientRect();
    var pointX=clientX-rect.left;
    var pointY=clientY-rect.top;
    var scale=clamp(nextScale,minScale,maxScale);
    var ratio=scale/state.scale;
    state.x=pointX-(pointX-state.x)*ratio;
    state.y=pointY-(pointY-state.y)*ratio;
    state.scale=scale;
    apply();
  }
  function zoomFromCenter(factor){
    var rect=viewport.getBoundingClientRect();
    zoomAt(state.scale*factor,rect.left+rect.width/2,rect.top+rect.height/2);
  }
  function reset(){state.scale=1;state.x=0;state.y=0;apply();}
  function isExpanded(){return document.fullscreenElement===diagram||diagram.classList.contains("is-maximized");}
  function updateFullscreenLabel(){fullscreenButton.textContent=isExpanded()?"Exit full screen":"Full screen";}
  function toggleFullscreen(){
    if(document.fullscreenElement===diagram){document.exitFullscreen();return;}
    if(diagram.classList.contains("is-maximized")){
      diagram.classList.remove("is-maximized");
      document.body.classList.remove("lock-scroll");
      updateFullscreenLabel();
      return;
    }
    if(diagram.requestFullscreen){
      diagram.requestFullscreen().catch(function(){
        diagram.classList.add("is-maximized");
        document.body.classList.add("lock-scroll");
        updateFullscreenLabel();
      });
    }else{
      diagram.classList.add("is-maximized");
      document.body.classList.add("lock-scroll");
      updateFullscreenLabel();
    }
  }

  diagram.querySelectorAll("[data-action]").forEach(function(button){
    button.addEventListener("click",function(){
      var action=button.getAttribute("data-action");
      if(action==="zoom-in")zoomFromCenter(1.2);
      if(action==="zoom-out")zoomFromCenter(1/1.2);
      if(action==="reset")reset();
      if(action==="fullscreen")toggleFullscreen();
    });
  });
  viewport.addEventListener("wheel",function(event){
    event.preventDefault();
    zoomAt(state.scale*(event.deltaY<0?1.12:1/1.12),event.clientX,event.clientY);
  },{passive:false});
  viewport.addEventListener("pointerdown",function(event){
    if(event.button!==0)return;
    state.dragging=true;state.pointerId=event.pointerId;state.startX=event.clientX;state.startY=event.clientY;state.originX=state.x;state.originY=state.y;
    viewport.classList.add("dragging");viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener("pointermove",function(event){
    if(!state.dragging||event.pointerId!==state.pointerId)return;
    state.x=state.originX+event.clientX-state.startX;state.y=state.originY+event.clientY-state.startY;apply();
  });
  function stopDrag(event){
    if(event.pointerId!==state.pointerId)return;
    state.dragging=false;state.pointerId=null;viewport.classList.remove("dragging");
  }
  viewport.addEventListener("pointerup",stopDrag);
  viewport.addEventListener("pointercancel",stopDrag);
  viewport.addEventListener("dblclick",reset);
  viewport.addEventListener("keydown",function(event){
    if(event.key==="+"||event.key==="="){event.preventDefault();zoomFromCenter(1.2);}
    if(event.key==="-"){event.preventDefault();zoomFromCenter(1/1.2);}
    if(event.key==="0"){event.preventDefault();reset();}
    if(event.key.toLowerCase()==="f"){event.preventDefault();toggleFullscreen();}
    if(event.key==="Escape"&&diagram.classList.contains("is-maximized")){toggleFullscreen();}
  });
  document.addEventListener("fullscreenchange",updateFullscreenLabel);
  apply();
});
</script></body></html>`;

await mkdir(dirname(output), { recursive: true });
await writeFile(output, html, "utf8");
console.log(`${output} (${Buffer.byteLength(html, "utf8")} bytes)`);
