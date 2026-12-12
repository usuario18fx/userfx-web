const fs = require('node:fs')
const files = ['MenuUnified.css','Chrome.tsx','Landing.tsx','AccessHubHeaderControls.tsx'].map(f=>'components/FX/'+f)
const before = files.map(f=>fs.readFileSync(f,'utf8'))
const after = before.map((s,i)=>{
  if (!i) {
    if(s.includes('FX_NUMBERED_INLINE')) return s
    if(!s.includes('FX_MENU_ENGRAVED_V19')) throw Error('Menu CSS incompatible')
    return s.replace(/\/\* BEGIN FX_MENU_ENGRAVED_V19 \*\/[\s\S]*?\/\* END FX_MENU_ENGRAVED_V19 \*\//,`/* FX_NUMBERED_INLINE */
#site-menu .fx-menu-unified > nav {
  padding-block:clamp(12px,2vh,24px);
}
#site-menu .fx-menu-unified > nav > a {
  justify-content:space-between;
  padding-block:clamp(8px,1.25vh,18px);
  gap:10px;
}
#site-menu .fx-menu-unified > nav > a > .font-display {
  font-size:clamp(28px,min(12vw,11.5dvh),134px);
}
#site-menu .fx-menu-unified > nav > a > span:last-child {
  display:block;
  flex:none;
  font-size:clamp(32px,min(13vw,12dvh),140px);
  padding:3px .1em 3px 0;
}
#site-menu .fx-menu-unified-access {
  width:min(100%,680px);
  margin-inline:auto;
  padding:12px 0 max(32px,env(safe-area-inset-bottom));
}
#site-menu .fx-header-right-controls .fx-telegram-launch {
  display:grid;
  place-items:center;
  width:clamp(40px,5vw,54px)!important;
  height:40px!important;
  overflow:hidden;
}
#site-menu .fx-header-right-controls .fx-telegram-launch img {
  width:100%!important;
  height:100%!important;
  max-height:40px!important;
  object-fit:contain!important;
  transform:none!important;
}
@media(max-width:600px) {
  #site-menu .fx-menu-unified > nav > a {padding-block:18px}
  #site-menu .fx-menu-unified > nav > a > .font-display {font-size:10.6vw}
  #site-menu .fx-menu-unified > nav > a > span:last-child {font-size:12vw}
}`)
  }
  if(i===1) return s.replace('a[href],button:not([disabled])','a[href],button:not([disabled]),input:not([disabled])')
  return s.replace(/<(MenuAccessGate|MenuGate)\s+embeddedChooser\b/g,'<$1 inlineCode embeddedChooser')
})
if(!after[0].includes('FX_NUMBERED_INLINE') || !after[1].includes('0{i + 1}') || !after.slice(2).every(s=>s.includes('inlineCode embeddedChooser'))) throw Error('Menu distinto. Sin cambios.')
files.forEach((f,i)=>{if(before[i]!==after[i])fs.writeFileSync(f,after[i])})
console.log('FX MENU 01-04 + INPUT OK')
