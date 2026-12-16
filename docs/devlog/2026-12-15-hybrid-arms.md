# 2026-12-15 • Hybrid player arm and ear review

This pass follows d0f35bc on the opt-in `?body=hybrid` path. The default player and the parallel map revision stay outside this change.

- One indexed skin runs from the deltoid across the elbow to the palm. The original shoulder and elbow drive it. A half-angle sample at the hinge reduces volume loss during tight bends without adding a joint to the animation hierarchy. Both sides and all players share the position, normal, index and weight buffers.
- Weights transition over 3.6 model units on each side of the hinge. The wrist, wider palm, curled fingers and opposing thumb follow the elbow fully. The original contact anchor stays at −10.4 along local Y from the elbow. The ball still follows the existing game offsets. There is no procedural grip or finger animation.
- Each ear is a single low-profile skin surface. Face, hair, uniform and palette sources stay intact. Matchup portraits rebind their copied skin to their own pose because Three r128 otherwise shares the live skeleton.

Regenerate with `python3 tools/art/hybrid.py`. To inspect the editable rest pose and weights, run `blender -b --factory-startup --python-exit-code 1 -P tools/art/hybrid.py -- /tmp/Arms.blend`. The game performs the deformation. Run `npm test` and check the pass, low bounce, gather and release through Circuit with the existing follow camera.
