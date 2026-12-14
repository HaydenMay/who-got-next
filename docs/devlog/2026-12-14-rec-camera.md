# The Rec: low follow camera and Camera Studio

The Rec now uses its Blender-authored gym and a low perspective camera by default. The height remains 46 court units. Its pitch is 30 degrees upward from the original floor preview, with fixed yaw and an off-center lens to keep the court in frame. The rig eases toward the controlled player rather than turning with them. Park and Quick Game keep the original view. Use `?recCam=normal` for the legacy Rec camera or `?recCam=low` for the 47-degree comparison.

The separate `/camera/` route runs the same build, with an in-memory Rec unlock for testing and sliders for tilt, height, field of view, framing and follow. Studio settings stay local to the studio; regular play uses the default settings. The existing Circuit, recruiting and scoring remain unchanged.

## Player-pivot revision

The first preview moved partway toward a player and clamped at the back of the room, so the camera still felt detached. The follow rig now centers on the controlled player in both court axes, keeps the hoop-end heading fixed, and uses a small shoulder offset to reduce rim overlap. The lens shifts and widens when needed to keep passing options visible. The rear entrance panel is a camera cutaway only; the same venue and gameplay geometry remain in use.

## Fixed-lens revision

Phone playtesting caught lean and stretching from the pitched, off-center, widening lens. This pass removes projection shifts and automatic FOV changes. The camera moves sideways, back, and slightly up to frame play through a centered perspective lens; the simulation, player scale and court geometry are unchanged. Camera Studio retains manual tilt, height, lens and following-distance controls.

## iPhone playtest preset

Hayden liked the fixed-lens view at −18° tilt, 129 height, 45° field of view and 258 follow distance. The new defaults round these to −20°, 130, 45° and 260, with Follow on. Camera Studio keeps saved adjustments and offers the new preset through Reset follow view.
