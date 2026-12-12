const fs=require('fs')
const files=['components/FX/AccessHub.tsx','components/PrivateRoom/PR-DirectGate.tsx','components/FX/HorizontalJourney.css']
const orig=files.map(f=>fs.readFileSync(f,'utf8'))
let [a,g,c]=orig
function sub(src,re,val){
  const out=src.replace(re,()=>val)
  if(src===out)throw Error('No coincide: '+re+'; sin cambios')
  return out
}
if(!a.includes('fxInlineUser')){
  a=sub(a,/const \[prefix, setPrefix\] = useState<PaidPrefix>\("BSIC"\);/,`const [prefix, setPrefix] = useState<PaidPrefix | "SPCL">("BSIC");
  const [fxInlineUser, setFxInlineUser] = useState<string | null>(null);`)
  a=a.replace(/\(BSIC\|PRX0\|VIPX\)-\?/g,'(BSIC|PRX0|VIPX|SPCL)-?')
  a=sub(a,/if \(plan === "SPCL"\) \{[\s\S]*?if \(plan !== prefix\)/,'if (plan !== prefix)')
  a=a.replace('plan === "SPCL" ? identityBusy : codeBusy','codeBusy').replace('setPrefix(plan);','setPrefix(plan);')
  a=sub(a,/aria-label=\{"*.*?\} data-plan=\{prefix\}>\s*\{prefix\}/,`aria-label={\`Access code: \${prefix}\`} data-plan={prefix}>
                    {prefix}
                    {prefix === "SPCL" && <svg viewBox="0 0 36 24" width="15" height="10" fill="currentColor" aria-hidden="true"><path d="m18 0 8 12 10-8-4 20H4L0 4l10 8 8-12z" /></svg>}`)
  a=a.replace('.fx-ah-paid-form .fx-code-up button[data-plan="SPCL"]', '.fx-code-up summary[data-plan="SPCL"], .fx-ah-paid-form .fx-code-up button[data-plan="SPCL"]')
  a=sub(a,/<form className="fx-ah-paid-form" onSubmit=\{submitPaidCode\}>/,`<form className="fx-ah-paid-form" onSubmit={submitPaidCode}>
              {prefix === "SPCL" && (
                <label style={{display:"grid", gap:6}}>
                  TELEGRAM USERNAME
                  <input type="text" autoComplete="username" autoCapitalize="none" spellCheck={false}
                    placeholder="@username" value={fxInlineUser ?? username} disabled={codeBusy}
                    onChange={event => { setFxInlineUser(event.target.value.replace(/^@+/, "")); setCodeError(""); }}
                    style={{width:"100%",minWidth:0,height:44,padding:"0 12px",fontSize:16,color:"white",background:"#040a12",border:"1px solid #428996",borderRadius:6}} required />
                </label>
              )}`)
  a=a.replace('>\nPAID ACCESS CODE\n</strong>', '>\n{prefix === "SPCL" ? "SPECIAL ACCESS" : "PAID ACCESS CODE"}\n</strong>').replace('YOUR CODE FROM A TELEGRAM STARS PAYMENT','{prefix === "SPCL" ? "TELEGRAM IDENTITY · SPCL" : "YOUR CODE FROM A TELEGRAM STARS PAYMENT"}')
  a=sub(a,/const res = await fetch\("\/api\/verify", \{/,`if (prefix === "SPCL") {
        const clean = (fxInlineUser ?? username).trim().replace(/^@+/, "");
        if (!USERNAME_PATTERN.test(clean)) {
          setCodeError("ENTER YOUR TELEGRAM USERNAME");
          return;
        }
        const code = "SPCL-" + part;
        const auth = await fetch("/api/identity", {
          method: "POST", credentials: "same-origin", cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: "@" + clean, code }),
        });
        const result = await auth.json().catch(() => ({}));
        if (!auth.ok || result.verified !== true) throw new Error(result.error || "SPCL VERIFICATION FAILED");
        const session = await fetch("/api/access-session", {
          method: "POST", credentials: "same-origin", cache: "no-store",
          headers: { Accept: "application/json" },
        });
        const data = await session.json().catch(() => ({}));
        if (!session.ok || data.authenticated !== true) throw new Error(data.error || "SESSION NOT CONFIRMED");
        openRoom(code, "vip");
        return;
      }
      const res = await fetch("/api/verify", {`)
}
if(!g.includes('fx-spcl-user')){
  g=sub(g,/<div className="pvr-direct-code-line">/,`{prefix === "SPCL" && (
        <label className="fx-spcl-user" style={{display:"grid",gap:6,width:"100%",marginBottom:10}}>
          TELEGRAM USERNAME
          <input type="text" placeholder="@username" autoComplete="username" autoCapitalize="none"
            value={telegramUsername} disabled={loading} required spellCheck={false}
            onChange={event => { setTelegramUsername(event.target.value); setError(""); }}
            style={{width:"100%",minWidth:0,height:44,fontSize:16,padding:"0 12px",color:"white",background:"#040a12",border:"1px solid #428996",borderRadius:6}} />
        </label>
      )}
      <div className="pvr-direct-code-line">`)
  g=sub(g,/let rememberedUsername = normalizeTelegramUsername\(telegramUsername\);[\s\S]*?setError\("REMEMBER YOUR TELEGRAM USERNAME BEFORE USING SPCL"\);/,`const rememberedUsername = normalizeTelegramUsername(telegramUsername);
        if (!rememberedUsername) {
          setError("ENTER YOUR TELEGRAM USERNAME");`)
}
if(!c.includes('FX_DUO_ROWS')){
 c+=`
/* FX_DUO_ROWS */
.fx-journey .fx-photo-duo {
  display:flex;
  flex-direction:column;
  justify-content:center;
  gap:clamp(12px,3svh,32px);
  padding:3svh 0;
  box-sizing:border-box;
  container-type:size;
}
.fx-photo-duo .fx-photo-duo-title {
  position:static;
  flex:none;
  font-size:min(17vw,16svh);
  font-size:min(17vw,18cqh);
  line-height:1.1;
}
.fx-photo-duo .fx-photo-duo-pair { margin:0; flex:none; }
.fx-photo-duo .fx-photo-duo-pair figure {
  width:min(43%,48svh,510px);
  width:min(43%,54cqh,510px);
}
`
}
const next=[a,g,c]
files.forEach((f,i)=>{if(next[i]!==orig[i])fs.writeFileSync(f,next[i])})
console.log('SPCL + INSIDE OK')
