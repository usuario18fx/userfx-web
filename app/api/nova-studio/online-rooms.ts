export const ONLINE_ROOMS = `
<style>
#nova-online {margin:auto;box-sizing:border-box;width:min(92vw,420px);max-height:92dvh;overflow:auto;border:1px solid rgba(var(--accent-rgb),.45);border-radius:18px;padding:20px;background:#14161c;color:#f8f9fb;font:14px/1.45 system-ui;color-scheme:dark}
#nova-online::backdrop{background:#040609cc;backdrop-filter:blur(6px)}
#nova-online h2{font:700 23px system-ui;letter-spacing:-.02em;margin:0 42px 18px 0}
#nova-online label,#nova-online p{display:block;margin:12px 0;color:#c4c6cd}
#nova-online :is(button,input:not([type=checkbox]),select,textarea){box-sizing:border-box;display:block;margin:6px 0;width:100%;border:1px solid #ffffff25;border-radius:9px;padding:10px;background:#21232b;color:white;font:14px system-ui;min-height:43px}
#nova-online button:hover{border-color:var(--accent)}
#nova-online button[type=submit]{font-weight:800;color:#101115;background:var(--accent)}
#nova-online button.nova-close{position:absolute;top:14px;right:14px;display:grid;place-items:center;width:36px;height:36px;min-height:36px;margin:0;padding:0;background:transparent;border:1px solid transparent;font:22px/1 system-ui;color:#cbd5e1}
#nova-online button.nova-close:hover{background:#ffffff10;color:white}
#nova-online :focus-visible{outline:2px solid #84caff;outline-offset:2px}
#nova-online [role=alert]:empty{display:none}
#nova-online form{margin:0}
#nova-online form button[type=submit]{margin:14px 0 0}
#nova-online input[aria-invalid=true]{border-color:#ff9588}
#nova-online .legacy button{background:transparent;border:0;font-size:12px;color:#a9bfd6;min-height:36px;margin:6px 0 0}
#nova-online [role=alert]{color:#ffb7ab}
#nova-online .nova-entry{display:grid;grid-template-columns:minmax(0,1fr) 78px;gap:6px}
#nova-online .nova-entry button{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#nova-online input[type=checkbox]{accent-color:var(--accent)}
#nova-online [hidden]{display:none!important}
#nova-online img{width:100%;max-height:145px;object-fit:cover;border-radius:10px}
#nova-online:has(.fx-join){padding:26px 26px 20px;background:#191b21;border-radius:16px}
#nova-online:has(.fx-join) h2{font-size:21px;text-align:center;margin:0 18px 25px}
#nova-online .fx-join input:not([type=checkbox]){background:#101218;font-size:16px;padding:10px 12px;margin:8px 0 15px}
#nova-online .fx-join .actions{display:flex;align-items:center;gap:10px;margin-top:18px}
#nova-online .fx-join .actions button{display:grid;place-items:center;width:46px;height:46px;margin:0;padding:0;border-radius:14px;color:#ced6e2;cursor:pointer}
#nova-online .fx-join .actions svg{width:23px;height:23px;pointer-events:none}
#nova-online .fx-join .actions button[aria-pressed=true]{background:#18395b;color:#8ecaff;border-color:#408cd8}
#nova-online .fx-join .actions [aria-pressed=true] .slash{display:none}
#nova-online .fx-join .actions button[type=submit]{margin-left:auto;width:66px;background:#1866db!important;color:white!important}
#nova-online .fx-join .actions button:disabled{opacity:.42;cursor:not-allowed}
#nova-online .fx-join .actions button:enabled:hover{filter:brightness(1.22);border-color:#81baff}
@media(max-width:420px){#nova-online:has(.fx-join){padding:22px 16px}}
#nova-online #inviteLink{cursor:copy;text-overflow:ellipsis}
#nova-online #inviteLink:hover{border-color:#84caff}
#nova-online #copyStatus{color:#94cfff;font-size:13px}
#nova-online .fx-cover{position:relative;display:grid;place-items:center;aspect-ratio:16/9;background:#090e17;border:1px dashed #527397;border-radius:14px;overflow:hidden;touch-action:none}
#nova-online .fx-cover canvas{width:100%;height:100%;display:block;touch-action:none;cursor:grab}
#nova-online .fx-cover .gridlines{position:absolute;inset:0;pointer-events:none;background:linear-gradient(to right,transparent 33%,#ffffff70 33%,#ffffff70 33.5%,transparent 33.5%,transparent 66%,#ffffff70 66%,#ffffff70 66.5%,transparent 66.5%),linear-gradient(to bottom,transparent 33%,#ffffff70 33%,#ffffff70 33.5%,transparent 33.5%,transparent 66%,#ffffff70 66%,#ffffff70 66.5%,transparent 66.5%)}
#nova-online .fx-cover button{position:absolute;width:48px;height:48px;font-size:30px;padding:0;right:10px;bottom:10px;background:#18395b}
#nova-online .fx-copy{display:grid;gap:4px;text-align:left;background:#0b111b;border-color:#334a65;padding:13px}
#nova-online .fx-copy small{color:#91a9c5;letter-spacing:.12em;font-size:10px}
#nova-online .fx-copy strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}
#nova-online button.fx-host{background:linear-gradient(120deg,#15365d,#236de0);color:white;border:1px solid #76b7ff;box-shadow:0 0 24px #246cde44;min-height:58px;letter-spacing:.04em;transition:transform .2s,filter .2s}
#nova-online button.fx-host:hover{transform:translateY(-2px);filter:brightness(1.2)}

#nova-online:has(.fx-create){width:min(94vw,850px);max-height:calc(100dvh - 24px);padding:24px;border-color:#49627e;box-shadow:0 24px 100px #000a}
@media(min-width:700px){#nova-online .fx-create:has(.fx-cover){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 24px;align-items:start}#nova-online .fx-create:has(.fx-cover)>*{grid-column:1;margin:0}#nova-online .fx-create:has(.fx-cover)>label:has(+input[type=file]){grid-column:2;grid-row:1}#nova-online .fx-create .fx-cover{grid-column:2;grid-row:2 / span 3}#nova-online .fx-create #fx-crop{grid-column:2}#nova-online .fx-create button[type=submit]{grid-column:1/-1;margin-top:8px}}
#nova-online .fx-create .fx-cover{max-height:220px}#nova-online .fx-create textarea{resize:vertical;min-height:64px}#nova-online .fx-copy{border-radius:12px}#nova-online .fx-host{min-height:48px!important}
/* The studio occupies the iframe. Keep the two navigation targets outside the preview. */
#app:has(#screen-studio.fx-studio.active){
 --dock:calc(clamp(58px,9dvh,86px) + env(safe-area-inset-bottom));
 --side:clamp(316px,23vw,430px);
}
#app#app #screen-studio.fx-studio.active:not(.fx-expanded){
 display:grid;grid-template-columns:minmax(0,1fr) var(--side);grid-template-rows:minmax(0,1fr);
 gap:clamp(10px,1.2vw,24px);padding:4px 5px 6px;background:#080b10;
}
#app#app #screen-studio.fx-studio.active{bottom:var(--dock)!important}
#app:has(#screen-studio.fx-studio.active) #fxBottomNav{
 height:var(--dock);background:#0c1017;grid-template-columns:1fr 1fr;
 padding:6px max(12px,calc(var(--side) + 14px)) calc(6px + env(safe-area-inset-bottom)) 14px;
}
#app:has(#screen-studio.fx-studio.active) #fxBottomNav [data-fx-tab=account]{display:none}
#app:has(#screen-studio.fx-studio.active) #fxBottomNav button{border-radius:14px!important;font-size:clamp(11px,1vw,15px)}
#app:has(#screen-studio.fx-studio.active) #fxBottomNav .ico{width:24px;height:24px}
#app#app #screen-studio.fx-studio .camera-view{border:none;border-radius:6px!important;box-shadow:none}
#app #screen-studio.fx-studio .nova-preview{background:linear-gradient(155deg,#131e2a,#101722)}
#screen-studio.fx-studio :is(.nova-panel,.nova-preview)::before,
#screen-studio.fx-studio .nova-preview::after,
#screen-studio.fx-studio :is(.cam-fallback,.camera-off-overlay){display:none!important}
#app.camera-off #screen-studio.fx-studio .camera-video{visibility:hidden}
#screen-studio.fx-studio .camera-screen{background:linear-gradient(#09121e44,transparent 32%,transparent 76%,#050a1126)}
#screen-studio.fx-studio .camera-top{padding:clamp(14px,3.5dvh,32px) 3%;gap:12px;background:linear-gradient(105deg,#070c16e8,transparent 55%);justify-content:space-between}
.fx-heading{display:flex;align-items:center;gap:clamp(9px,1vw,18px);color:#f5f8fe;font:700 clamp(15px,1.24vw,23px)/1.2 'Arial Narrow',system-ui;letter-spacing:.045em;white-space:nowrap}
.fx-heading svg{height:2em;stroke:#74caff;stroke-width:2.6;stroke-linecap:round}
.fx-heading span{display:flex;align-items:center;gap:8px;font-size:.76em;letter-spacing:.08em;padding:.8em 1em;border-radius:1em;background:#183b5a;color:#90d5ff}
.fx-heading span::before{content:"";width:.55em;height:.55em;border-radius:50%;background:#80cdff;box-shadow:0 0 12px #67c5ff}
.fx-heading time{font-weight:400;letter-spacing:0;color:#c5d4e6;font-variant-numeric:tabular-nums}
#screen-studio.fx-studio .camera-top .camera-bottom-caption{font-size:clamp(12px,.9vw,16px);padding:.6em .9em;gap:8px;background:#090e16d9;margin:0;border-radius:30px!important}
#app#app #screen-studio.fx-studio .camera-top .camera-bottom-caption .dot{background:#99afc6!important}
#app#app #screen-studio.fx-studio .camera-top .camera-bottom-caption.ready .dot{background:#68dfc3!important}
#screen-studio.fx-studio .focus-corners{inset:16% 6% 10%}
#app#app #screen-studio.fx-studio .camera-view .focus-corners .corner{
 width:clamp(42px,5.7vw,112px);height:clamp(34px,11dvh,106px);border-color:#b1cce373!important;filter:none;
 --line:clamp(3px,.32vw,6px);--bend:clamp(12px,2vw,36px);
}
#screen-studio.fx-studio .corner.tl{border-width:var(--line) 0 0 var(--line);border-top-left-radius:var(--bend)}
#screen-studio.fx-studio .corner.tr{border-width:var(--line) var(--line) 0 0;border-top-right-radius:var(--bend)}
#screen-studio.fx-studio .corner.bl{border-width:0 0 var(--line) var(--line);border-bottom-left-radius:var(--bend)}
#screen-studio.fx-studio .corner.br{border-width:0 var(--line) var(--line) 0;border-bottom-right-radius:var(--bend)}
#app#app #screen-studio.fx-studio .camera-view .control-rail{
 opacity:1;pointer-events:auto;background:#090e16eb;border:1px solid #394458;bottom:12px;gap:clamp(4px,.65vw,12px);padding:8px;
 border-radius:10px!important;box-shadow:0 10px 22px #03070c33;
}
#app#app #screen-studio.fx-studio .control-rail .rail-btn{width:clamp(44px,3.5vw,66px);height:clamp(44px,6.6dvh,62px)}
#app#app #screen-studio.fx-studio .control-rail [hidden]{display:none!important}
#screen-studio.fx-studio .fx-split{background:#151b26;border-radius:14px}
#screen-studio.fx-studio .fx-split-arrow{background:none;border:none;width:32px;color:#b2cde4;font-size:21px;padding:5px 0 0}
#screen-studio.fx-studio .control-rail .ico{width:clamp(24px,1.85vw,34px);height:clamp(24px,1.85vw,34px)}
#app#app #screen-studio.fx-studio .camera-view .rail-btn.fx-quality{width:clamp(62px,5vw,96px);border:1px solid #46576a!important;border-radius:16px!important;color:#c1dfff!important}
#app#app #screen-studio.fx-studio .camera-view .rail-btn.fx-cc{font-size:0}
#app#app #screen-studio.fx-studio .camera-view .rail-btn.fx-cc::before{content:'CC';font:700 14px/1 system-ui;letter-spacing:.08em;border:2px solid currentColor;padding:3px 5px;border-radius:6px!important;position:static;background:none}
#app#app #screen-studio.fx-studio .rail-btn.off{color:#f5a7b4!important}
#app#app #screen-studio.fx-studio .rail-btn.off::after{background:#f5a7b4!important}

/* Private setup lives in the panel. Other modes retain their original forms. */
#app #screen-studio.fx-studio .nova-panel:not(.editing){
 --space:clamp(10px,1.85dvh,22px);--field:clamp(43px,7.4dvh,68px);
 gap:var(--space);padding:clamp(14px,1.4vw,28px);border-radius:24px 8px 8px 8px;
 background:linear-gradient(150deg,#1d202a,#101218 85%);border-color:#394251;color:#f6f7fa;color-scheme:dark;
 font:400 clamp(13px,.95vw,17px)/1.4 system-ui;
}
#screen-studio.fx-studio .nova-panel>*,#fxPrivate form>*{flex:none;min-width:0}
#screen-studio.fx-studio .nova-panel>[hidden]{display:none!important}
.fx-panel-top{display:flex;align-items:center;justify-content:space-between}
.fx-panel-top button{display:flex;align-items:center;gap:8px;min-height:42px;border:0;padding:0;background:none;color:#9fb1c5}
.fx-options span{font-size:clamp(23px,1.7vw,32px);letter-spacing:-.04em;font-weight:750;color:white}
.fx-account{font:700 12px ui-monospace,monospace;letter-spacing:.08em}
.fx-account .ico{width:24px;height:24px}
#fxPrivate form,#fxChoices{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space)}
#fxPrivate label{color:#c9ced9;display:flex;align-items:center;gap:9px}
#fxPrivate label:has(:is(input[name=title],select)){display:grid;grid-template-columns:100%;gap:7px}
#fxPrivate :is(input[name=title],select){width:100%;min-width:0;box-sizing:border-box;background:#10141c;border:1px solid #313745;border-radius:14px;color:white;padding:0 12px;height:var(--field);font-size:max(16px,1em)}
#fxPrivate input[type=checkbox]{width:1.2em;height:1.2em;accent-color:#29567f;cursor:pointer;margin:0}
#fxPrivate .fx-transcript{border:1px solid #455266;border-radius:12px;min-height:calc(var(--field) - 6px);padding:0 10px;cursor:pointer}
#fxPrivate p{font-size:.88em;line-height:1.35;color:#acb6c6}
#fxPrivate button[type=submit]{background:linear-gradient(110deg,#17487b,#246cdc);border:1px solid #578bc8;border-radius:11px;min-height:var(--field);font-weight:740;color:#fff}
#fxPrivate button:disabled{opacity:.65;cursor:wait}
#fxPrivate [role=alert]{color:#ffb2b6;overflow-wrap:anywhere}
#screen-studio.fx-studio .fx-exit{margin:auto auto 0;display:flex;align-items:center;justify-content:center;gap:12px;min-height:clamp(42px,6.6dvh,64px);width:80%;color:#efcdd2;background:#11161d;border:1px solid #2d3540;border-radius:13px;font-weight:600}
#screen-studio.fx-studio .fx-exit svg{color:#ef8898;width:22px;height:22px}
#app #screen-studio.fx-studio :is(.fx-exit,.fx-panel-top button,#fxPrivate button):hover{filter:brightness(1.24)}
#app #screen-studio.fx-studio :focus-visible{outline:2px solid #84caff;outline-offset:-2px}
#fxChoices .nova-profile{display:flex;align-items:center;gap:12px;position:static}
#fxChoices .nova-tools{display:grid;grid-template-columns:1fr 1fr}
#app #screen-studio #fxChoices .nova-tools button{font-size:12px;justify-content:center;gap:4px;padding:5px}
#screen-studio #fxChoices .nova-tools button::after{display:none}
#app #screen-studio .nova-panel.editing #screen-command{flex:1}
#nova-online:has(.fx-host){
 position:fixed;inset:var(--fx-y) auto auto var(--fx-x);transform:translate(-50%,-50%);margin:0;
 width:min(560px,var(--fx-w));max-height:var(--fx-h);padding:clamp(18px,1.4vw,27px);
 border-radius:19px;border-color:#293342;background:#15171d;box-shadow:0 12px 35px #02050a42;
}
#nova-online:has(.fx-host)::backdrop{background:#03050912;backdrop-filter:none}
#nova-online:has(.fx-host) h2{font-size:clamp(21px,1.4vw,26px)}
#nova-online:has(.fx-host) button.fx-copy{background:#22232c;padding:12px 14px;border-radius:8px;cursor:copy}
#nova-online:has(.fx-host) .fx-copy strong,#nova-online #copyStatus{white-space:normal;overflow-wrap:anywhere;font-size:15px}
#nova-online:has(.fx-host) .fx-copy small{font-size:12px;color:#b1bfd2}
#nova-online #copyStatus{color:#c4d6e8;font-size:14px}
#nova-online button.fx-host{background:linear-gradient(110deg,#194679,#2a80ff);font-size:16px;letter-spacing:0;margin-bottom:0}
#nova-online button.fx-host:hover{transform:none}
@media(max-height:730px),(max-width:1050px){
 #app #screen-studio.fx-studio .nova-panel:not(.editing){--space:clamp(7px,1.3dvh,11px);--field:44px;padding:13px;font-size:13px}
 .fx-panel-top button{min-height:36px}
 #app #screen-studio.fx-studio .fx-exit{min-height:40px}
 #screen-studio.fx-studio .camera-top{flex-wrap:wrap;gap:6px}
}
@media(max-width:1050px){
 #app:has(#screen-studio.fx-studio.active){--side:287px}
 .fx-heading{font-size:14px;gap:8px}
 #screen-studio.fx-studio .camera-top .camera-bottom-caption{font-size:11px;padding:5px 9px}
 #app#app #screen-studio.fx-studio .camera-view .control-rail{padding:4px;gap:3px}
 #app#app #screen-studio.fx-studio .camera-view .rail-btn{width:38px}
 #app#app #screen-studio.fx-studio .camera-view .rail-btn.fx-quality{width:55px}
 #screen-studio.fx-studio .fx-split-arrow{width:25px}
 #screen-studio.fx-studio .fx-quick-menu{width:min(265px,65vw);max-height:40dvh}
 #fx-studio-quick-cam{left:-54px}
}
@media(max-width:760px) and (orientation:portrait){
 #app:has(#screen-studio.fx-studio.active){--side:0px;--dock:calc(54px + env(safe-area-inset-bottom))}
 #app#app #screen-studio.fx-studio.active:not(.fx-expanded){grid-template-columns:100%;grid-template-rows:minmax(0,1fr) auto;padding:4px;gap:5px}
 #app #screen-studio.fx-studio .nova-panel:not(.editing){--space:7px;--field:42px;max-height:56dvh;padding:10px 12px;border-radius:16px;font-size:13px}
 #fxPrivate form{grid-template-columns:1fr 1fr;column-gap:8px}
 #fxPrivate form>*{grid-column:1/-1}
 #fxPrivate form label:nth-child(-n+2){grid-column:auto;gap:5px}
 #fxPrivate :is(input[name=title],select){padding:0 6px;border-radius:9px}
 #fxPrivate .fx-transcript{min-height:34px;padding:0 6px}
 #fxPrivate p{font-size:11px}
 #screen-studio.fx-studio .fx-exit{width:100%;background:transparent;border:none;min-height:32px}
 #screen-studio.fx-studio .camera-top{padding:10px;align-items:flex-start;flex-direction:column}
 #screen-studio.fx-studio .camera-top .camera-bottom-caption{max-width:100%}
 #screen-studio.fx-studio .focus-corners{inset:74px 6% 64px}
 #app #screen-studio.fx-studio #fxPanelFold{bottom:61px}
 #screen-studio.fx-studio .fx-quick-menu{max-height:calc(36dvh - 64px)}
 #screen-studio.fx-studio.fx-expanded .fx-quick-menu{max-height:65dvh}
 #screen-studio.fx-studio .nova-panel.editing{height:53dvh}
 .fx-heading{font-size:clamp(12px,3.6vw,16px)}
 .fx-heading span{padding:6px}
}
@media(max-width:760px),(max-height:560px){
 #nova-online:has(.fx-host){inset:50% auto auto 50%;width:min(92vw,480px);max-height:94dvh;padding:16px}
 #nova-online:has(.fx-host) .fx-copy strong{font-size:14px}
}
@media(max-height:560px) and (orientation:landscape){
 #app:has(#screen-studio.fx-studio.active){--side:248px;--dock:48px}
 #app #screen-studio.fx-studio .nova-panel:not(.editing){padding:8px}
 #screen-studio.fx-studio .fx-quick-menu{max-height:54dvh}
 #app #screen-studio.fx-studio #fxPanelFold{top:32%}
}
@media(max-width:610px) and (orientation:landscape){
 #app:has(#screen-studio.fx-studio.active){--side:214px}
 .fx-heading{font-size:11px;gap:4px}
 .fx-account{font-size:10px}
 #app#app #screen-studio.fx-studio .camera-view .rail-btn{width:32px}
}
#app #screen-studio.fx-studio .fx-split-arrow[aria-expanded=true] svg,.fx-options[aria-expanded=true] svg{transform:rotate(180deg)}
#app #screen-studio.fx-studio :is(.fx-heading,.nova-panel:not(.editing),.camera-bottom-caption),
#nova-online:has(.fx-host),#nova-online:has(.fx-host) button{font-family:'Segoe UI',Arial,sans-serif}
#nova-online #copyStatus{min-height:2.9em}
#app #screen-studio.fx-studio .fx-heading b{font-weight:800}
#app #screen-studio.fx-studio .fx-heading time{font-family:ui-monospace,monospace;font-size:.9em}
@media(max-width:760px) and (orientation:portrait){
 #app #screen-studio.fx-studio #fxPanelFold{top:auto;bottom:86px}
 #fxPrivate form{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)}
 #screen-studio.fx-studio .focus-corners{bottom:86px}
 #app#app #screen-studio.fx-studio .camera-view .rail-btn{height:44px}
}
#app#app #screen-studio.fx-studio .camera-view .fx-quality svg{display:none}
#app#app #screen-studio.fx-studio .camera-view .fx-quality .fx-resolution{
 font:700 clamp(13px,1.04vw,20px)/1 'Segoe UI',Arial,sans-serif;
}
#app#app #screen-studio.fx-studio .camera-view .control-rail{box-shadow:0 8px 22px #0004!important;border-color:#3c4856!important}
#app#app #screen-studio.fx-studio .camera-view .control-rail .fx-cc[aria-pressed=true]{background:#29567f!important}
#app #screen-studio.fx-studio .nova-tools button:last-child{grid-column:1/-1;margin-top:0}
@media(max-width:760px) and (orientation:portrait) and (max-height:740px){
 #app #screen-studio.fx-studio .nova-panel:not(.editing){--space:5px;--field:38px;padding:6px 10px;max-height:62dvh}
 #app #screen-studio.fx-studio .fx-exit{min-height:33px}
 #fxPrivate .fx-transcript{min-height:31px}
 #fxPrivate p{line-height:1.2}
}
@media(max-height:540px) and (orientation:landscape){
 #app #screen-studio.fx-studio .nova-panel:not(.editing){--space:5px;--field:37px;font-size:12px}
 #fxPrivate form{gap:6px}
 #fxPrivate :is(input[name=title],select){font-size:14px}
 #fxPrivate label:has(:is(input[name=title],select)){gap:2px}
}
#nova-online #copyStatus input[readonly]{font-size:16px;user-select:text}
@media(max-height:460px) and (orientation:landscape) and (min-width:720px){
 #app:has(#screen-studio.fx-studio.active){--side:300px}
 #app #screen-studio.fx-studio .nova-panel:not(.editing){--field:34px;font-size:12px;--space:4px}
 #fxPrivate form{grid-template-columns:1.2fr 1fr;gap:5px}
 #fxPrivate form>*{grid-column:1/-1}
 #fxPrivate form label:nth-child(-n+2){grid-column:auto}
 #fxPrivate p{line-height:1.14}
 #app #screen-studio.fx-studio .fx-exit{min-height:32px}
}

</style>
<script>
(()=>{
const studio=document.getElementById('screen-studio');
const panel=studio.querySelector('.nova-panel');
const modal=document.createElement('dialog');
modal.id='nova-online';
modal.setAttribute('aria-labelledby','nova-online-title');
studio.append(modal);
const $=s=>modal.querySelector(s);
const modes={live:'En vivo',private:'Privado',general:'General'};
const path=id=>'/room/'+id;
const visit=id=>{
 const tool=document.getElementById('screen-studio')?.dataset.startTool||'';
 try{sessionStorage.setItem('fx-start:'+id,JSON.stringify({tool,expires:Date.now()+120000}))}catch{}
 window.top.location.assign(path(id));
};
let revision=0;
modal.onclose=()=>{revision++};
function show(title,body){
 revision++;
 modal.innerHTML='<button type="button" class="nova-close" aria-label="Cerrar">×</button><h2 id="nova-online-title"></h2>'+body+'<p id="room-error" role="alert"></p><div class="legacy"></div>';
 $('h2').textContent=title;
 $('.nova-close').onclick=()=>modal.close();
 if(!modal.open)modal.showModal();
}
function error(e){$('[role=alert]').textContent=e.message||'No se pudo conectar.'}
function legacy(label,fn){
 const button=document.createElement('button');
 button.textContent=label;
 button.onclick=()=>{modal.close();fn()};
 $('.legacy').append(button);
}
async function request(action,data={}){
 const response=await fetch('/api/nova-studio/rooms',{signal:AbortSignal.timeout(20000),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})});
 const result=await response.json();
 if(!response.ok)throw Error(result.error||'Servicio no disponible');
 return result;
}
function ownerName(){return studio.querySelector('.nova-profile strong').textContent.trim()||'Anfitrión'}
function preferences(mode){
 return 'nova:room:'+ (currentUser()?.id||'guest')+':'+mode;
}
const launch=document.getElementById('coreLaunch');
const localLaunch=launch.onclick;
launch.onclick=()=>createForm();
function createForm(slot){
 const mode=studio.querySelector('.mode-node.selected').dataset.mode;
 const priv=mode==='private',live=mode==='live';
 const html='<form class="fx-create"><label>Nombre de la sala<input name="title" required maxlength="70"></label>'+
 (priv?'<label>Tipo de llamada<select name="capacity"><option value="2">C2C · 1 a 1</option><option value="5">Grupo · hasta 5 personas</option></select></label><p>Enlace privado con aprobación. El límite incluye al anfitrión.</p>':
 '<label>Descripción<textarea maxlength="180" name="description" rows="2"></textarea></label><label>Portada pública</label><input hidden type="file" accept="image/jpeg,image/png,image/webp"><div class="fx-cover"><canvas hidden width="640" height="360" aria-label="Recorte de portada"></canvas><div hidden class="gridlines"></div><button type="button" id="fx-pick" aria-label="Elegir portada">+</button></div><div id="fx-crop" hidden><label>Zoom<input type="range" min="1" max="3" step="0.01" value="1" id="fx-zoom"></label><label>Horizontal<input type="range" min="-1" max="1" step="0.01" value="0" id="fx-x"></label><label>Vertical<input type="range" min="-1" max="1" step="0.01" value="0" id="fx-y"></label><button type="button" id="fx-fix">Fijar portada</button></div>'+
 (live?'<p>Solo tú transmites. Los demás entran como espectadores.</p>':'<label>Capacidad<select name="capacity"><option>5</option><option selected>10</option><option>25</option><option>50</option></select></label><p>Quien tenga el enlace puede ver la portada sin entrar.</p>')+
 '<label><input type="checkbox" name="waiting"> Aprobar cada solicitud</label>')+
 '<label><input type="checkbox" name="chat"> Chat y reacciones según el plan</label><p>El enlace dura 24 horas. La cámara y el micro empiezan apagados.</p><button type="submit">Crear sala y ver enlace</button></form>';
 if(slot){
   slot.innerHTML=html+'<div role="alert"></div>';
   slot.querySelector('[name="chat"]').parentNode.insertAdjacentHTML('afterend','<label class="fx-transcript"><input type="checkbox" name="captions"> Transcripción al entrar</label><p>Solo comienza si la autorizas dentro de la sala.</p>');
 }else show(modes[mode],html);
 const root=slot||modal;
 const find=selector=>root.querySelector(selector);

 const form=find('form'),fields=form.elements,save=find('[type=submit]'),version=revision;
 let key=preferences(mode);
 let cover='',prefs={};
 try{prefs=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 fields.namedItem('title').value=prefs.title||modes[mode]+' · '+ownerName();
 if(fields.capacity&&prefs.capacity)fields.capacity.value=String(prefs.capacity);
 if(fields.waiting)fields.waiting.checked=!!prefs.waiting;
 fields.chat.checked=prefs.chat!==false;
 if(fields.description)fields.description.value=prefs.description||'';
 if(slot){
   let previous=ownerName();
   new MutationObserver(()=>{
     const name=ownerName(),next=preferences(mode);
     if(next!==key){
       key=next;
       try{prefs=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{prefs={}}
       fields.namedItem('title').value=prefs.title||'Privado · '+name;
       fields.capacity.value=String(prefs.capacity||2);
       fields.chat.checked=prefs.chat!==false;
     }else if(fields.namedItem('title').value==='Privado · '+previous)fields.namedItem('title').value='Privado · '+name;
     previous=name;
   }).observe(studio.querySelector('.nova-profile strong'),{childList:true});
 }
 const picker=find('[type=file]');
 if(picker){
 const canvas=$('canvas'),ctx=canvas.getContext('2d'),grid=$('.gridlines'),tools=$('#fx-crop'),zoom=$('#fx-zoom'),x=$('#fx-x'),y=$('#fx-y');
 let image=null,drag=null;
 function draw(){if(!image)return;const scale=Math.max(640/image.width,360/image.height)*Number(zoom.value),w=image.width*scale,h=image.height*scale;ctx.drawImage(image,(640-w)*(1+Number(x.value))/2,(360-h)*(1+Number(y.value))/2,w,h)}
 function edit(){if(!image)return;cover='';save.disabled=true;tools.hidden=false;grid.hidden=false;draw()}
 $('#fx-pick').onclick=()=>picker.click();
 for(const slider of [zoom,x,y])slider.oninput=draw;
 canvas.onpointerdown=e=>{if(!image)return;edit();drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;const scale=Math.max(640/image.width,360/image.height)*Number(zoom.value);const dx=(image.width*scale-640)*canvas.clientWidth/640,dy=(image.height*scale-360)*canvas.clientHeight/360;if(dx>0)x.value=String(Math.max(-1,Math.min(1,Number(x.value)-2*(e.clientX-drag.x)/dx)));if(dy>0)y.value=String(Math.max(-1,Math.min(1,Number(y.value)-2*(e.clientY-drag.y)/dy)));drag={x:e.clientX,y:e.clientY};draw()};
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null};
 $('#fx-fix').onclick=()=>{if(!image)return;draw();let jpeg=canvas.toDataURL('image/jpeg',.72);if(jpeg.length>200000)jpeg=canvas.toDataURL('image/jpeg',.45);if(jpeg.length>200000){error(Error('Prueba otra imagen.'));return}cover=jpeg;grid.hidden=true;tools.hidden=true;save.disabled=false;$('[role=alert]').textContent=''};
 picker.onchange=async()=>{const file=picker.files[0];if(!file)return;save.disabled=true;picker.disabled=true;try{if(file.size>8000000)throw Error('Usa una imagen menor de 8 MB.');const next=await createImageBitmap(file);if(version!==revision){next.close();return}image?.close();image=next;zoom.value='1';x.value=y.value='0';canvas.hidden=false;edit();$('[role=alert]').textContent=''}catch(e){if(version===revision){error(e);save.disabled=!!image&&!cover}}finally{picker.disabled=false;picker.value=''}};
 modal.addEventListener('close',()=>image?.close(),{once:true});
 }
 form.onsubmit=async e=>{
 e.preventDefault();e.stopPropagation();if(save.disabled)return;
 const token=revision,owner=key,alert=find('[role=alert]');
 alert.textContent='';
 const data={title:fields.namedItem('title').value.trim(),description:fields.description?.value||'',capacity:Number(fields.capacity?.value||0),waiting:priv||!!fields.waiting?.checked,chat:fields.chat.checked};
 if(!data.title){alert.textContent='Escribe el nombre de la sala.';return}
 try{localStorage.setItem(key,JSON.stringify(data))}catch{}
 save.disabled=true;save.textContent='Creando enlace…';
 try{
 const {id,meetingId}=await request('create',{...data,name:ownerName(),mode,cover});
 if(revision!==token||owner!==preferences(mode)||!studio.classList.contains('active'))return;
 show('Sala creada','<button type="button" class="fx-copy" id="meetingNumber"><small>ID DE REUNIÓN · COPIAR</small><strong></strong></button><button type="button" class="fx-copy" id="inviteLink"><small>ENLACE DE INVITACIÓN · COPIAR</small><strong></strong></button><p id="copyStatus" role="status"></p><button type="button" class="fx-host">Entrar como anfitrión →</button>');
 const link=location.origin+path(id),status=$('#copyStatus');
 status.textContent=['localhost','127.0.0.1','[::1]'].includes(location.hostname)?'Enlace local. Para otros dispositivos usa el ID en el mismo servidor.':'Comparte el enlace o el ID con tus invitados.';

 for(const [button,value] of [[$('#meetingNumber'),String(meetingId)],[$('#inviteLink'),link]]){button.querySelector('strong').textContent=value;button.title=value;button.onclick=async()=>{try{await navigator.clipboard.writeText(value);status.textContent='✓ Copiado'}catch{status.textContent='Copia manualmente el texto seleccionado.';
 const manual=document.createElement('input');
 manual.readOnly=true;manual.value=value;manual.setAttribute('aria-label','Texto para copiar');
 status.append(manual);manual.focus();manual.select();manual.setSelectionRange(0,value.length)}}}
 $('.fx-host').onclick=()=>{try{sessionStorage.setItem('fx-host-entry:'+id,String(Date.now()+60000))}catch{}visit(id)};
 }catch(e){if(token===revision&&owner===key)alert.textContent=e.message||'No se pudo crear la sala.'}finally{save.disabled=false;save.textContent='Crear sala y ver enlace'}
 };
 if(!slot)legacy('Abrir configuración local anterior',()=>localLaunch.call(launch));
};
const join=document.getElementById('fxJoinOpen');
join.onclick=()=>{
 show('Unirse a una reunión','<form class="fx-join">'+
 '<input aria-label="ID de reunión o enlace" autofocus required autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="ID de reunión o enlace" aria-describedby="room-error">'+
 '<input aria-label="Tu nombre" required maxlength="32" autocomplete="name" placeholder="Tu nombre">'+
 '<div class="actions">'+
 '<button type="button" aria-label="Micrófono" aria-pressed="false">'+icon('<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/>',true)+'</button>'+
 '<button type="button" aria-label="Cámara" aria-pressed="false">'+icon('<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4Z"/>',true)+'</button>'+
 '<button type="submit" aria-label="Unirse" title="Unirse" disabled>'+icon('<path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5M3 12h13m-5-5 5 5-5 5"/>')+'</button></div></form>');
 function icon(shape,slash=false){
   return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+shape+(slash?'<g class="slash"><path stroke="#21232b" stroke-width="5" d="M2 2l20 20"/><path d="M2 2l20 20"/></g>':'')+'</svg>';
 }
 const form=$('form'),[input,name,mic,cam,submit]=form.elements,version=revision;
 name.value=ownerName().slice(0,32);
 const enabled=button=>button.getAttribute('aria-pressed')==='true';
 for(const button of [mic,cam]){
   const sync=()=>{button.title=(enabled(button)?'Apagar ':'Activar ')+button.getAttribute('aria-label').toLowerCase()};
   button.onclick=()=>{button.setAttribute('aria-pressed',String(!enabled(button)));sync()};
   sync();
 }
 input.focus();
 let busy=false;
 function update(){
   submit.disabled=busy||!input.value.trim()||!name.value.trim();
 }
 form.oninput=()=>{input.removeAttribute('aria-invalid');$('[role=alert]').textContent='';update()};
 form.onsubmit=async e=>{
   e.preventDefault();
   if(submit.disabled)return;
   busy=true;update();input.readOnly=true;
   try{
     const value=input.value.trim(),number=value.replace(/[ -]/g,'');
     let id;
     if(/^[0-9]{11}$/.test(number)){
       ({id}=await request('resolve',{meetingId:number}));
     }else{
       const url=new URL(value,location.origin);
       const parts=url.pathname.split('/');
       if(url.origin!==location.origin||url.username||url.password||parts[1]!=='room'||parts.length>4||(parts.length===4&&parts[3]!==''))throw Error('Usa un ID de 11 dígitos o un enlace de '+location.host+'.');
       id=parts[2];
     }
     if(version!==revision||!modal.open)return;
     if(!/^[a-f0-9]{40}$/.test(id))throw Error('Revisa el enlace de la reunión.');
     sessionStorage.setItem('fx-join:'+id,JSON.stringify({expires:Date.now()+60000,name:name.value.trim(),mic:enabled(mic),cam:enabled(cam)}));
     visit(id);
   }catch(e){
     if(version!==revision||!modal.open)return;
     input.setAttribute('aria-invalid','true');error(e);input.focus();
   }finally{busy=false;input.readOnly=false;update()}
 };
};
panel.querySelector('[onclick="openHost()"]').onclick=async()=>{
 show('Mis salas','<div id="nova-list">Consultando salas…</div>');
 const version=revision;
 legacy('Salas locales anteriores',()=>openHost());
 const list=$('#nova-list');
 try{
 const {rooms}=await request('list');
 if(version!==revision)return;
 list.textContent=rooms.length?'':'Sin salas activas.';
 for(const r of rooms){
 const row=document.createElement('div');row.className='nova-entry';
 const open=document.createElement('button');open.textContent=(r.meetingId?r.meetingId+' · ':'')+r.title;open.title=open.textContent;open.onclick=()=>visit(r.id);
 const copy=document.createElement('button');copy.textContent='Copiar';
 copy.onclick=()=>navigator.clipboard.writeText(location.origin+path(r.id)).then(()=>copy.textContent='Copiado').catch(error);
 row.append(open,copy);list.append(row);
 }
 }catch(e){if(version===revision){list.textContent='';error(e)}}
};
const summary=panel.querySelector('.nova-summary');
const refresh=()=>{if(panel.querySelector('[data-mode="private"].selected'))summary.textContent='C2C · 1 a 1 o grupo de hasta 5 personas.'};
new MutationObserver(refresh).observe(panel.querySelector('[data-mode="private"]'),{attributes:true,attributeFilter:['class']});
refresh();
// Mount after the existing device, account and entry controls have initialized.
function setupStudio(){
 const camera=studio.querySelector('.camera-view');
 const rail=camera.querySelector('.control-rail');
 const cc=rail.querySelector('.fx-cc');
 const top=camera.querySelector('.camera-top');
 const profile=top.querySelector('.nova-profile');
 const nav=document.getElementById('fxBottomNav');
 const tools=panel.querySelector('.nova-tools');
 const head=document.createElement('div');
 head.className='fx-panel-top';
 head.innerHTML='<button type="button" class="fx-options" aria-expanded="false" aria-controls="fxChoices" aria-label="Cambiar modo y ver opciones"><span>Privado</span><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button><button type="button" class="fx-account"><svg class="ico" aria-hidden="true"><use href="#i-lock"/></svg> ACCOUNT</button>';
 const toggle=head.firstElementChild;
 head.lastElementChild.onclick=()=>nav.querySelector('[data-fx-tab="account"]').click();
 const choices=document.createElement('section');
 choices.id='fxChoices';
 const slot=document.createElement('section');
 slot.id='fxPrivate';
 const exit=tools.querySelector('.nova-signout')||tools.lastElementChild;
 exit.classList.add('fx-exit');
 choices.append(profile,panel.querySelector('.mode-dial'),tools,panel.querySelector('.fx-start'));
 panel.querySelector('h2.micro')?.remove();
 panel.prepend(head,slot,choices);
 panel.append(exit);
 const local=document.createElement('button');
 local.type='button';local.textContent='Configuración local';local.onclick=()=>localLaunch.call(launch);
 tools.append(local);
 function options(show){
   choices.hidden=!show;slot.hidden=show;
   toggle.setAttribute('aria-expanded',String(show));
   toggle.firstElementChild.textContent=show?'Opciones':'Privado';
   if(!show)selectMode('private');
   panel.scrollTop=0;
 }
 toggle.onclick=()=>options(choices.hidden);
 choices.querySelector('[data-mode="private"]').addEventListener('click',()=>{options(false);toggle.focus()});
 launch.onclick=()=>{
   if(studio.querySelector('.mode-node.selected').dataset.mode==='private')options(false);
   else createForm();
 };
 options(false);
 createForm(slot);
 const checkbox=slot.querySelector('[name="captions"]');
 const sync=()=>{checkbox.checked=cc.getAttribute('aria-pressed')==='true'};
 checkbox.onchange=()=>{cc.click();sync()};
 new MutationObserver(sync).observe(cc,{attributes:true,attributeFilter:['aria-pressed']});
 sync();
 for(const arrow of rail.querySelectorAll('.fx-split-arrow')){
   arrow.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m2 11 6-6 6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
 }
 // If the panel is collapsed, restore it before camera preferences open there.
 studio.addEventListener('click',e=>{
   if(studio.classList.contains('fx-expanded')&&e.target.closest('.fx-quality,.fx-quick-menu button'))document.getElementById('fxPanelFold')?.click();
 },true);
 const quality=rail.querySelector('.fx-quality');
 const value=quality.querySelector('text');
 const resolution=document.createElement('span');
 resolution.className='fx-resolution';resolution.setAttribute('aria-hidden','true');
 quality.append(resolution);
 const syncQuality=()=>{resolution.textContent=value.textContent};
 new MutationObserver(syncQuality).observe(value,{childList:true,characterData:true,subtree:true});
 syncQuality();
 const mark=document.createElement('div');
 mark.className='fx-heading';
 mark.innerHTML='<svg viewBox="0 0 36 40" aria-hidden="true"><path d="M2 16v8m6-15v22m7-29v36m7-26v16m6-21v26m6-17v8"/></svg><b>FX-ROOMCALL</b><span>PREVIA</span><time aria-label="Tiempo en la vista previa"></time>';
 top.prepend(mark);
 const badge=mark.querySelector('span'),clock=mark.querySelector('time');
 let started=Date.now();
 function tick(){
   if(!studio.classList.contains('active'))return;
   const elapsed=Math.floor((Date.now()-started)/1000);
   clock.textContent=[Math.floor(elapsed/3600),Math.floor(elapsed/60)%60,elapsed%60].map(n=>String(n).padStart(2,'0')).join(':');
 }
 tick();setInterval(tick,1000);
 new MutationObserver(()=>{
   if(studio.classList.contains('active')&&!document.getElementById('onboarding').classList.contains('open')){
     started=Date.now();tick();
   }
 }).observe(document.getElementById('onboarding'),{attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>{badge.textContent=modal.open&&modal.querySelector('.fx-host')?'SALA CREADA':'PREVIA'}).observe(modal,{attributes:true,attributeFilter:['open'],childList:true});
 const video=camera.querySelector('video'),caption=top.querySelector('.camera-bottom-caption');
 function cameraState(){
   const active=video.srcObject?.getVideoTracks().some(t=>t.enabled&&t.readyState==='live')&&!studio.closest('#app').classList.contains('camera-off');
   caption.lastChild.textContent=active?'Cámara lista · sin grabación':'Cámara apagada';
   caption.classList.toggle('ready',!!active);
 }
 for(const event of ['playing','emptied','pause','loadedmetadata'])video.addEventListener(event,cameraState);
 new MutationObserver(cameraState).observe(document.getElementById('app'),{attributes:true,attributeFilter:['class']});
 cameraState();
 // The camera chooser already lives under the Video chevron.
 if(document.getElementById('fx-studio-quick-cam'))rail.querySelector('[data-action="flip"]')?.remove();
 function fit(){
   const rect=camera.getBoundingClientRect();
   modal.style.setProperty('--fx-x',rect.left+rect.width/2+'px');
   modal.style.setProperty('--fx-y',rect.top+rect.height/2+'px');
   modal.style.setProperty('--fx-w',Math.max(0,rect.width-32)+'px');
   modal.style.setProperty('--fx-h',Math.max(0,rect.height-24)+'px');
 }
 new ResizeObserver(fit).observe(camera);
 window.addEventListener('resize',fit);fit();
 studio.classList.add('fx-studio');
}
document.addEventListener('DOMContentLoaded',setupStudio,{once:true});

})();
</script>
`;
