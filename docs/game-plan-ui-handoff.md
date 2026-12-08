# Pregame game plan

The picker and gameplay share one selection store through `getGamePlan()` and `setGamePlan(picks)`. On each `reset('game')`, the gameplay module latches a frozen copy into `g.plan`, which remains fixed for that game. Selections remain available through pregame navigation and later matchups in the same page session. `CFG.gamePlans` enables the controls and their gameplay together; legacy presets leave both off.

Plans: `{ offense: 'space' | 'cut', defense: 'balanced' | 'no-threes' }`. Defaults: `{ offense: 'space', defense: 'balanced' }`. No Threes stays on perimeter shooters at the cost of some rim help; it does not impose a separate rebounding penalty.
