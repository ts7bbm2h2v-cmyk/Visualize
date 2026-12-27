# Cuba military theatre

An interactive 3D briefing on the reported position of USS Hershel "Woody" Williams off Cuba, using public reporting to 27 December 2026. It is not an official intelligence product.

Serve this folder over HTTP and open `index.html` (browsers block module and texture loading from `file://`):

```sh
npx http-server examples/studio/cuba-theatre
node --test examples/studio/cuba-theatre/data.test.mjs
```

This is a custom scene. It follows Visualize's evidence rules (every statement has a kind and sources, unknowns stay marked) and opens in an interactive mode, but it does not use `studioPage()` or Engine A, whose palette and stage are built for objects rather than terrain. It has no `build.mjs`, so the bulk lesson commands skip it, and it has not been through the independent review gate.

| File | Holds |
| --- | --- |
| `data.js` | Claims, sources, markers, layers, camera views |
| `geometry.json` | 12 nm limit, 12 km arc, equidistance line and distances, computed by `tools/geometry.py` |
| `earth.js` | Projection, terrain, ocean, atmosphere |
| `ship.js` | Illustrative vessel model |
| `theatre.js` | Camera, overlays, labels, panels |
| `tex/` | Textures baked by `tools/bake.py` |

Data: ESA WorldCover Sentinel-2 composite 2021 (contains modified Copernicus Sentinel data, CC BY 4.0), AWS Terrain Tiles (SRTM, ETOPO1 and others), GSHHG coastline (LGPL), NASA Blue Marble. Three.js is MIT licensed.
