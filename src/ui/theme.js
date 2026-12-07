'use strict';
// Feeds COLORS.ui to CSS as custom properties: COLORS.ui.shootOn -> var(--shootOn) in src/styles.css.
function applyTheme(){const r=document.documentElement;if(!r||!r.style)return;for(const [k,v] of Object.entries(COLORS.ui))r.style.setProperty('--'+k,v);}
