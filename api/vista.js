// Vista que Claude muestra dentro del Diario de Surf: una cámara en directo y botones para cambiar.
module.exports = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Webcams Menorca</title>
<style>
:root{color-scheme:light dark;--ink:#e9f2f6;--line:#21405a;--surface:#12293a;--muted:#8eb0c3}
:root[data-theme=light]{--ink:#0b1d2a;--line:#c3d3dd;--surface:#fff;--muted:#48687b}
*{box-sizing:border-box}
body{margin:0;background:transparent;color:var(--ink);font:16px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif}
main{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
video{display:block;width:100%;aspect-ratio:16/9;background:#000;border-radius:12px}
#cams{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
button{min-height:44px;padding:8px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}
button[aria-pressed=true]{background:#ffc93c;border-color:#ffc93c;color:#1a1300}
:focus-visible{outline:2px solid #ffc93c;outline-offset:2px}
p{margin:0;font-size:14px;color:var(--muted)}
</style></head><body>
<main><video id="v" muted autoplay playsinline controls></video><p id="st" role="status">Conectando con la cámara…</p>
<div id="cams" role="group" aria-label="Elegir webcam"></div><p>Imágenes de IB-Red</p></main>
<script src="https://cdn.jsdelivr.net/npm/hls.js@1.6.13/dist/hls.light.min.js"></script>
<script>
{
  const CAMS = [["cala-tirant","Cala Tirant","canal_aj"],["sa-mesquida","Sa Mesquida","canal_ak"],["punta-prima","Punta Prima","canal_al"],["santo-tomas","Santo Tomás","canal_au"]];
  const $ = id => document.getElementById(id), v = $("v");
  let hls = null, cur = null, retry = 0;
  const say = t => { $("st").textContent = t; };
  function stop(){ clearTimeout(retry); if (hls){ hls.destroy(); hls = null; } v.removeAttribute("src"); v.load(); }
  function fail(){ clearTimeout(retry); say("La cámara no responde. Lo intento otra vez en unos segundos."); retry = setTimeout(() => play(cur), 8000); }
  function play(c){
    cur = c; stop(); say("Conectando con la cámara…");
    document.querySelectorAll("#cams button").forEach(b => b.setAttribute("aria-pressed", b.dataset.c === c[0]));
    const url = "https://str4.strei.es/" + c[2] + "/index.m3u8";
    if (window.Hls && Hls.isSupported()){
      hls = new Hls({ enableWorker:false });
      hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) fail(); });
      hls.loadSource(url); hls.attachMedia(v);
    } else v.src = url;
    v.play().catch(e => { if (e.name === "NotAllowedError") say("Pulsa el vídeo para empezar."); });
  }
  const pick = id => CAMS.find(c => c[0] === id);
  CAMS.forEach(c => { const b = document.createElement("button"); b.type = "button"; b.dataset.c = c[0]; b.textContent = c[1]; b.onclick = () => play(c); $("cams").append(b); });
  v.addEventListener("playing", () => say("En directo"));
  v.addEventListener("waiting", () => { if (cur && v.getAttribute("src")) say("Cargando…"); });
  v.addEventListener("error", () => { if (v.getAttribute("src") && !hls) fail(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else if (cur) play(cur); });

  /* Diálogo con Claude (MCP Apps) */
  const send = m => parent.postMessage({ jsonrpc:"2.0", ...m }, "*");
  const theme = c => { if (c && c.theme) document.documentElement.dataset.theme = c.theme; };
  const size = () => send({ method:"ui/notifications/size-changed", params:{ width:Math.ceil(document.documentElement.clientWidth), height:Math.ceil(document.querySelector("main").getBoundingClientRect().height) } });
  addEventListener("message", e => {
    if (e.source !== parent || !e.data || e.data.jsonrpc !== "2.0") return;
    const m = e.data;
    if (m.id === 1 && m.result){ theme(m.result.hostContext); send({ method:"ui/notifications/initialized" }); new ResizeObserver(size).observe(document.querySelector("main")); size(); }
    else if (m.method === "ui/notifications/tool-input"){ const c = pick(m.params?.arguments?.camara) || CAMS[0]; if (c !== cur) play(c); }
    else if (m.method === "ui/notifications/tool-result"){ if (!cur) play(pick(m.params?.structuredContent?.camara) || CAMS[0]); }
    else if (m.method === "ui/notifications/host-context-changed") theme(m.params);
    else if (m.method === "ui/resource-teardown"){ cur = null; stop(); send({ id:m.id, result:{} }); }
    else if (m.method === "ping") send({ id:m.id, result:{} });
  });
  send({ id:1, method:"ui/initialize", params:{ protocolVersion:"2026-01-26", appInfo:{ name:"Webcams Menorca", version:"1.0.0" }, appCapabilities:{ availableDisplayModes:["inline"] } } });
}
</script></body></html>`;
