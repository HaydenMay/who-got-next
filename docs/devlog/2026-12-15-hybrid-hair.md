# Hybrid D • Twelve additional hair sockets

The two approved sheets map to these explicit roster values in order.

| Sheet | Hair ID | Style | Hair ID | Style |
| --- | --- | --- | --- | --- |
| 01–06 | 9 | Waves | 10 | Curtains |
| | 11 | Brushback | 12 | Modern Mullet |
| | 13 | Textured Spikes | 14 | Layered Shag |
| 07–12 | 15 | Rounded Afro | 16 | High Puff |
| | 17 | Sponge Twists | 18 | Two-Strand Twists |
| | 19 | Box Braid Bob | 20 | Tied-Back Locs |

IDs 0–7, the explicit bald look and the old indexed demo are unchanged. ID 8 remains reserved because existing Underpass players Moss and Bolt carry it and rely on the crop fallback. Choose a new ID in the existing roster override, e.g. `{roster:{0:{hair:12,look:'brown',hasHeadband:true}}}`. No player receives an automatic haircut. Twenty styles × two hair colors plus bald × two skin tones gives 82 selectable looks, before bands.

The generator uses the existing socket axes, Int16 geometry and uniform scale. One hair mesh per player combines the requested crown with the taper, cached on first use. Only the original loose locs get a separate cached tuck while wearing a headband. Longer locks and fringes can naturally obscure the strip at the sides. These are static sockets without hair physics.

## Local review

Run these commands from the repo root. The review builder takes a local copy of the existing Three.js r128 browser library.

```sh
python3 tools/art/hair_collection.py
blender -b --factory-startup --python-exit-code 1 -P tools/art/hair_collection.py -- /tmp/Hair.blend
npm test
node tools/build.mjs --preset player-roles --playtest
python3 tools/art/hair_review.py /path/to/three.min.js /tmp/Hair-Review.html
```

Open the resulting HTML and choose Circuit → The Rec → Downtown Cutters. Use the arrows to change the first player’s hairstyle and advance the other five in order. Toggle the band, then press Play to inspect the same choices in motion. Only this fixture includes the toolbar, temporary in-memory unlocks, a rotating set of looks and a reusable offscreen portrait renderer. The latter prevents context loss while repeatedly cycling portraits. The game build keeps the existing defaults, camera and controls.

Compare the same roster against the bands baseline before comparing intentionally different looks. Appearance counts use the selectable pool. The old `?body=v2&looks=N` demonstration still cycles its original 34 rather than assigning new IDs.
