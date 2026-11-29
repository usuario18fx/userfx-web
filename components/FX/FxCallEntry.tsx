"use client";

export default function FxCallEntry() {
  const configured = (process.env.NEXT_PUBLIC_FX_CALL_URL || "").trim();
  let url: string | null = null;
  try { const parsed = new URL(configured); if (parsed.protocol === "https:") url = parsed.href; } catch {}
  return (
    <main className="min-h-svh grid place-items-center bg-[#050a12] px-5 text-white">
      <section className="w-full max-w-md rounded-2xl border border-cyan-800 bg-[#0d1b26] p-6 text-center">
        <img src="/assets/userfx-logo-sin.png" alt="USER FX" className="mx-auto mb-5 h-16 object-contain" />
        <p className="text-xs tracking-widest text-cyan-300">ᴜꜱᴇʀ ꜰx / ᴀᴄᴄᴇꜱꜱ ɢʀᴀɴᴛᴇᴅ</p>
        <h1 className="my-4 text-4xl font-bold">ꜰx-ᴄᴀʟʟ</h1>
        {url ? <a href={url} className="block rounded-xl bg-cyan-700 px-5 py-4 font-bold text-white">ᴏᴘᴇɴ ꜰx-ᴄᴀʟʟ</a> : <p role="status" className="text-sm text-cyan-100">FX-CALL connection is not configured yet.</p>}
        <a href="#/" className="mt-5 inline-block text-sm text-cyan-300 underline">ʙᴀᴄᴋ ᴛᴏ ᴜꜱᴇʀ ꜰx</a>
      </section>
    </main>
  );
}
