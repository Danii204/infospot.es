// Pure part of the Spanish imagery copy (decision 0015/0016), a classic script loaded by sw.js with
// importScripts and by src/escopy.test.ts: maps an IGN tile request to its copy at mapas.infospot.es.
const ES_HALF = 20037508.342789244;
const ES_WMTS = { "/wmts/pnoa-ma": "orto", "/wmts/ign-base": "ign", "/wmts/mapa-raster": "mtn" };

/** {source, z, x, y} of an IGN tile request held by the copy ([cfg] = es_copy.json), or null. */
function esTile(href, cfg) {
  let u;
  try { u = new URL(href); } catch { return null; }
  if (u.hostname !== "www.ign.es" || !cfg || !cfg.boxes || !cfg.boxes.length) return null;
  const q = u.searchParams;
  let source, z, x, y;
  if (ES_WMTS[u.pathname]) {
    source = ES_WMTS[u.pathname];
    [z, x, y] = [q.get("TileMatrix"), q.get("TileCol"), q.get("TileRow")].map(Number);
  } else if (u.pathname === "/wms/pnoa-historico") {
    source = (cfg.layers || {})[q.get("LAYERS")];
    const b = (q.get("BBOX") || "").split(",").map(Number);
    if (!source || b.length !== 4 || q.get("WIDTH") !== "256" || q.get("HEIGHT") !== "256") return null;
    const size = b[2] - b[0];
    z = Math.round(Math.log2((2 * ES_HALF) / size));
    const s = (2 * ES_HALF) / 2 ** z;
    x = (b[0] + ES_HALF) / s;
    y = (ES_HALF - b[3]) / s;
    // Only a request that is exactly one tile of the grid.
    const tol = 1e-3;
    if (Math.abs(size - s) > tol * s || Math.abs(x - Math.round(x)) > tol || Math.abs(y - Math.round(y)) > tol || Math.abs((b[3] - b[1]) - s) > tol * s) return null;
    x = Math.round(x); y = Math.round(y);
  } else return null;
  if (!cfg.sources.includes(source) || ![z, x, y].every(Number.isInteger) || z < 0) return null;
  // The tile's own lon/lat extent against the reservoirs' boxes.
  const n = 2 ** z, w = (x / n) * 360 - 180, e = ((x + 1) / n) * 360 - 180;
  const lat = (t) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * t) / n))) * 180) / Math.PI;
  const north = lat(y), south = lat(y + 1);
  return cfg.boxes.some(([bw, bs, be, bn]) => w <= be && e >= bw && south <= bn && north >= bs) ? { source, z, x, y } : null;
}
