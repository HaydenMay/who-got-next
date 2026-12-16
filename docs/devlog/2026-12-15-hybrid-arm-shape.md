# Hybrid arm shape review • D

In C (0da0a66), several level rings caught the overhead light together. They read as rectangular patches on the outside of the shoulder and biceps during a pass and at shot release.

The revised shoulder has an offset crown. The deltoid slopes down farther on the outside, the biceps is fuller toward the front and the forearm ridge turns toward the thumb as it narrows. The same 63 triangles from C carry the elbow through its existing narrow bend. The 348 hand triangles, wrist, hand anchors and ears are unchanged.

The renderer averages normals along broad lengthwise planes, softens the shoulder more than the elbow and preserves the hand finish. Duplicate lighting vertices receive identical bone weights. Geometry and weights are shared across all players. This saves one draw per arm compared with C. There are 148 additional triangles per player. The default player remains unchanged. Use `?body=hybrid` on the local build to review D.

Use `python3 tools/art/hybrid.py` to regenerate the browser mesh. For an editable rest model with weight groups use `blender -b --factory-startup --python-exit-code 1 -P tools/art/hybrid.py -- /tmp/Arm-D.blend`. Browser code supplies the selective normals and live deformation.

The inspection harness reuses C’s camera, lights and poses. The matched Circuit recording checks both hand transforms for all six players and the ball and camera at 60 Hz. A separate 191-pose sweep checks the deformed arm through −1.90 radians. This sampled geometry check excludes the fingers and whole-body contacts. Browser measurements use software rendering and do not establish phone GPU performance.
