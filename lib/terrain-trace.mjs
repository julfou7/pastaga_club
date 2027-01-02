// Optional on-device counters for a single tab. No game or account data.
let counts, badge;
export function recordTerrain(event) {
  if (!counts) {
    if (new URLSearchParams(location.search).get("suiviTerrain") !== "1") return;
    counts = { page: 0, terrain: 0, intro: 0, perte: 0, retour: 0 };
    try {
      const saved = JSON.parse(sessionStorage.getItem("pc-suivi-terrain"));
      for (const key in counts) if (Number.isSafeInteger(saved?.[key])) counts[key] = saved[key];
    } catch {}
    counts.page++;
    badge = document.createElement("small");
    badge.style.cssText = "position:fixed;bottom:env(safe-area-inset-bottom,0px);right:0;z-index:99999;pointer-events:none;background:#001b38;color:white;font:12px monospace;padding:2px";
    document.body.appendChild(badge);
  }
  counts[event]++;
  badge.textContent = Object.entries(counts).map(([key, n]) => key + " " + n).join(" · ");
  try {
    sessionStorage.setItem("pc-suivi-terrain", JSON.stringify(counts));
  } catch {}
}

export function traceTerrain(canvas) {
  recordTerrain("terrain");
  if (!counts) return;
  const lost = () => recordTerrain("perte"), back = () => recordTerrain("retour");
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);
  return () => {
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", back);
  };
}
