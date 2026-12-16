# Optional fabric bands on D

The hybrid renderer reads three independent player booleans. Missing fields mean bare skin. An existing roster override can select any combination, for example before the game loads with `?body=hybrid`

```js
var WGN_OVERRIDES={roster:{
  0:{hasHeadband:true,hasRightArmband:true,hasLeftArmband:true},
  1:{hasRightArmband:true},
  3:{hasHeadband:true,hasLeftArmband:true},
  4:{hasHeadband:true}
}};
```

The private preview uses that mix and gives the opposing Circuit trios the same three opposing looks. The normal roster and generator have no new assignments. There is no accessory menu, save migration or random roll.

Each band takes the current team's secondary color. D faces +Z in bind space, so arm 0 (−X) is the player's right. Both upper arms reuse one contoured mesh on the shoulder above the elbow blend. The headband follows the head with separate fits for scalp, braids and taper. Loose curls, locs and the side sweep can cover portions of the fabric. No hair vertices change.

The review uses Home → Circuit → The Rec → Downtown Cutters → Play, then a matched pass, dribble and shot. Blue #5 wears all three, #3 wears the right band and #11 wears none. The trial adds seven draws and 816 triangles for the six players together. Chromium phone emulation checks placement and layout. Physical phone performance remains unmeasured.
