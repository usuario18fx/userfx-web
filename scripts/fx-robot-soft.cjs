const fs = require('node:fs')
const dir = 'components/FX/'
const files = ['AccessHub.tsx','RobotInput.tsx','RobotGuide.css']
const original = files.map(f => fs.readFileSync(dir+f,'utf8'))
let [hub,bot,css] = original
const local = hub.includes('fxSpclFlight')
const check = ok => { if (!ok) throw Error('Version incompatible. Sin cambios.') }
if ((local ? hub : bot).includes('fxSoftLanding')) {
  console.log('FX ya actualizado')
  process.exit(0)
}
const flight = `    // fxSoftLanding
    const frames = Array.from({ length: 49 }, (_, i) => {
      const t = i / 48;
      const u = Math.min(1, t / .86);
      const drift = u * u * (3 - 2 * u);
      const fall = u * u * u * (10 - 15 * u + 6 * u * u);
      const lift = 10 * Math.sin(Math.PI * u) ** 2;
      const settle = t > .86 ? 1.6 * Math.sin(Math.PI * (t - .86) / .14) ** 2 : 0;
      const dx = x * (1 - drift) + 5 * Math.sin(Math.PI * drift);
      const dy = y * (1 - fall) - lift - settle;
      return { transform: "translate(" + dx + "px," + dy + "px) rotate(" + (3 * Math.sin(Math.PI * drift)) + "deg)" };
    });
    ${local ? 'el' : 'robot'}.animate(frames, { duration: 690, easing: "linear" });`
function soften(s) {
  return s.replace(/    const arc = [^;]+;\s*(?:robot|el)\.animate\(\[[\s\S]*?duration: 510[^;]*;/,flight)
}
if(local) {
  hub = soften(hub.replace(/\s+onFocus=\{\(\) => setFxDown\(false\)\}/,''))
  check(hub.includes('fxSoftLanding') && !hub.includes('setFxDown(false)'))
} else {
  check(hub.includes('jumpToCode'))
  hub = hub.replace(/\s+onFocus=\{\(\) => \{ setRobotJumpFrom\(undefined\); setRobotAtSpecialCode\(false\); \}\}/,'')
  check(hub!==original[0])
  bot = soften(bot).replace('jumpFrom && !value ? end','jumpFrom ? end')
    .replace('data-fx-robot-guide=""','data-fx-robot-guide="" data-spcl={!!jumpFrom}')
  check(bot.includes('fxSoftLanding'))
  css += '\n.rbg-robot[data-spcl="true"] .rbg-svg { animation: none; }\n'
}
bot = bot.replace(/(setTimeout\([\s\S]{0,160}?,\s*)4_?000\b/, (_, prefix) => prefix + '2000')
check(bot.includes('2000'))
css = css.replace(/steps\(10,\s*end\)/g,'linear')
  .replace('translateY(-7px) scaleX(.55)','translateY(-4px) scaleX(.8)')
  .replace('translateY(-3.5px) rotate(-3deg)','translateY(-2px) rotate(-1deg)')
  .replace('translateY(-1px) rotate(2deg)','translateY(-.6px) rotate(.5deg)')
const next = [hub,bot,css]
files.forEach((f,i)=>check(fs.readFileSync(dir+f,'utf8')===original[i]))
try {
  files.forEach((f,i)=>{if(next[i]!==original[i])fs.writeFileSync(dir+f,next[i])})
} catch(e) {
  files.forEach((f,i)=>{if(next[i]!==original[i])fs.writeFileSync(dir+f,original[i])})
  throw e
}
console.log('FX OK - 2s / SPCL')
