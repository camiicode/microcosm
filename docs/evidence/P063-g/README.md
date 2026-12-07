# P063-g — Viewport culling: visual parity evidence

Screenshots taken with `npm run dev` (`http://127.0.0.1:5199`) after the cull
landed, on a 640×480 canvas, seed 381258, 606 creatures injected into the live
state.

| File | Zoom | LOD | Content |
| --- | --- | --- | --- |
| `culled-zoom2.5.png` | 2.5 | detail | camera at world (1200, 1200); 600 of 606 creatures off-screen |
| `culled-zoom1.0-tactical.png` | 1.0 | tactical | same camera; dots LOD |
| `culled-minzoom.png` | 0.30 | tactical | fit-the-world; whole plate, nothing culled |

## Parity method (no side-by-side baseline was needed)

Culling only removes draw calls whose pixels fall outside the viewport, so the
correct baseline is the same frame rendered with the flag off. Both frames were
captured with `ctx.getImageData` on the live canvas and compared pixel by pixel:

```
window.__setCull(true);  window.__frame(); grab A
window.__setCull(false); window.__frame(); grab B
window.__setCull(true);  window.__frame(); grab C
```

| Zoom | Differing pixels (culled vs unculled) |
| --- | --- |
| 2.5 (detail) | **0** of 900×600 |
| 1.0 (tactical) | **0** of 900×600 |
| 0.30 (minZoom) | **0** of 900×600 |

The scene included four creatures placed exactly on the viewport edges
(1200,1320), (1560,1320), (1380,1200), (1380,1440) — every one still painted.

Note: the preview document was hidden while measuring, so `requestAnimationFrame`
was paused and frames had to be forced manually; that is why the sim clock is
frozen at "Año 7" in all three shots.
