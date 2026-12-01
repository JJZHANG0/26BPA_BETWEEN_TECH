# BETWEEN Emotional Band

An English-language product concept site with a locally bundled Three.js viewer, a modeled wearable, and studio photographs rendered from the same geometry.

## Run

From the website directory:

```sh
python3 -m http.server 4873 --bind 127.0.0.1 --directory dist
```

Open [the local experience](http://127.0.0.1:4873/). The site has no package-install or compilation step. Any static HTTP host can serve the contents of `dist/`. All fonts, runtime code, geometry and images resolve locally.

## Explore

- Drag a band to inspect it. Focus the viewer and use the arrow keys to turn it, or Home to face the selected dial. The orbit button also turns the band.
- Choose Your dial (ME) or Partner’s dial (YOU) to turn the same band 180°. Both dials independently hold one of six feelings. The partner color is simulated in the demo. The controls share state across the hero, light system, editions and paired demo.
- Inspect the skin-facing windows and charging contacts in Sensing. Use Full view and Close-up in Editions to compare materials.
- Preview a signal on the partner’s band. The second band keeps the last explicitly sent color as you explore another feeling. Delivery and sensing are conceptual. No device pairing, physiological collection or remote messaging occurs.
- The motion button pauses idle movement and light animation. The experience respects reduced-motion preferences and uses a color-adjustable studio image when WebGL is unavailable.

## Source

| Location | Purpose |
| --- | --- |
| `dist/index.html`, `dist/styles.css` | Nine editorial sections, navigation, responsive layout and motion |
| `dist/app.js` | Section interactions and the local delivery preview |
| `dist/components/` | Reusable controls, progressive viewer and Three.js studio |
| `dist/lib/product.js` | Product model URL, finishes, color mappings and shared selections |
| `dist/assets/` | BETWEEN.glb, black and white product photography, macro views and diffuser masks |
| `dist/vendor/` | Three.js r170, its glTF loader and studio utilities, with the upstream MIT license |
| `tools/build_band.py` | Editable Blender geometry, materials, camera angles, lighting and export |

## Model workflow

Open `dist/assets/BETWEEN.glb` in Blender or another glTF 2.0 editor. Its named parts include a continuous strap, two opposing conformal dial housings with separate bezels and diffusers, a skin-facing optical island, charging contacts and a clasp. The model uses meters. Its outer width is approximately 73 mm.

To rebuild the model and matching WebP studio assets with Blender 4.3 or later, run from the website directory:

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/build_band.py
```

Set `BETWEEN_MODEL_ONLY=1` to export only the GLB. For image iterations, `BETWEEN_SCALE` sets render resolution as a percentage and `BETWEEN_SAMPLES` sets the Cycles sample count.

To integrate a revised GLB, replace `dist/assets/BETWEEN.glb` or change `modelURL`. Preserve `Emitter` for the wearer’s LED and `PartnerEmitter` for the partner’s LED on the opposite face. `Strap`, `Housing`, `Bezel`, `Etching` and `InnerTexture` receive finish overrides defined in `components/studio.js`. Optical glass, gaskets and contacts retain their source materials. The studio centers the imported scene and frames its width. Use a Y-up asset with the diffuser facing +Z, or adjust the studio’s initial camera angles. Regenerate the studio images and alpha masks for a different silhouette.

## Deployment

[Open the live BETWEEN experience](https://jjzhang0.github.io/26BPA_BETWEEN_TECH/).

Changes to the site on `main` trigger the **Publish BETWEEN** workflow. It checks JavaScript syntax, relative resources, page anchors, and the binary model before uploading `dist/` to GitHub Pages. The workflow supports manual redeployment from the Actions tab. The public site contains the presentation assets. Blender sources and project documentation stay in the repository.
