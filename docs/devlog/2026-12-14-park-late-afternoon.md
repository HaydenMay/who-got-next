# 2026-12-14 · The Park, Late Afternoon

Review from `3fb953726e96e79a03e5cd02fcbe926e7964a743`. From Home, enter Circuit → The Park, select the first flyer and press Play. The new 3D set is built once for an active Park circuit and reused. Quick Game retains its original outdoor set. The Rec, boss reveal, Night Court, 2D fallback, menus and simulation are unchanged.

## Edit and rebuild

Cloud Blender 4.3.2 and Node 24 were used. From the repository root run

```sh
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/art/park.py -- /tmp/Park-Late-Afternoon.blend
npm test
node tools/build.mjs --preset player-roles --playtest
```

Edit `tools/art/park.py` for durable geometry changes. Its optional final argument writes a linked, editable Blender scene. Keep manual edits in a separate copy. The script writes `src/render/park-data.js` from the same meshes. The court and visual configs supply the geometry. The browser batches mesh instances by finish. It bakes the exported paint islands onto the slab and adds seeded wear, fence weave and cutout foliage in `src/render/park.js`. Close inspection views show the off-court planting and path. Standard distance culling skips that landscaping at the game camera. There are no new camera options. Soft player shadows track movement and jump height along the same direction as the shadows on the asphalt.

## Evidence

The exported mesh rebuilt byte for byte at 47,652 bytes, 14,628 gzipped. Player-roles playtest HTML grew by 58,821 bytes, 19,612 gzipped. Opening gameplay in software WebGL changed from 229 to 214 draws, 29,682 to 32,330 triangles and 8 to 11 renderer textures. The extra planting and meadow textures load on close inspection. Frame rate, thermal impact and memory on real phones remain unmeasured.

The full suite passed 278 tests. Touch Chromium at 390×844 and 375×667 showed matching camera matrices, court coordinates, player and ball tracks, HUD layout, score and tap results at six points in a seeded possession. No page scroll. The live offline preview entered both games with an advancing clock. Quick Game kept its original set. Fixture wins unlocked the Rec boss, which used the same gym and follow camera as before.
