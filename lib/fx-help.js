// FX HELP CENTER V1 — deterministic, bilingual, stateless.
// No payment, verification or access mutation takes place in this module.
const CONTACT = 'https://t.me/User18fx';
const BOT = 'https://t.me/User18Fx_bot';
const PREFIX = 'fxh1:';
const tr = (lang, en, es) => lang === 'es' ? es : en;

export function createHelpScreen(lang, key, plans) {
  lang = lang === 'es' ? 'es' : 'en';
  const t = (en, es) => tr(lang, en, es);
  const b = (text, target) => ({text, callback_data: `${PREFIX}${lang}:${target}`});
  const u = (text, url) => ({text, url});
  const home = () => b(t('Main topics','Temas principales'), 'home');
  const support = () => u(t('Contact support ↗','Contactar soporte ↗'), CONTACT);
  const site = () => u(t('Open website ↗','Abrir sitio web ↗'), 'https://user18fx.com/#/private-room-access');
  const nodes = {
    home: [t('FX · HELP CENTER\n\nWhat do you need help with? Choose one option.','FX · CENTRO DE AYUDA\n\n¿Con qué necesitas ayuda? Selecciona una opción.'), [
      [b(t('Access codes','Códigos de acceso'),'code'),b(t('Payments / Stars','Pagos / Stars'),'pay')],
      [b(t('Telegram identity','Identidad Telegram'),'identity'),b(t('FX-CALL','FX-CALL'),'call')],
      [b(t('Website / technical','Web / problemas técnicos'),'web')],
      [b(t('Compare memberships','Comparar membresías'),'plans')],
      [support(),{text:lang==='es'?'English':'Español',callback_data:`${PREFIX}${lang==='es'?'en':'es'}:home`}]
    ]],
    code: [t('ACCESS CODES\n\nWhich situation matches yours?','CÓDIGOS DE ACCESO\n\n¿Qué situación tienes?'), [
      [b(t('I need a code','Necesito un código'),'get')], [b(t('I already have a code','Ya tengo un código'),'enter')],
      [b(t('My code is rejected','Mi código es rechazado'),'invalid')], [b(t('Code expired / attempts','Caducó / intentos agotados'),'expiry')],
      [b(t('I cannot open an album','No puedo abrir un álbum'),'album')],[home()]
    ]],
    pay: [t('TELEGRAM STARS\n\nWhat happened with your payment?','TELEGRAM STARS\n\n¿Qué ocurrió con tu pago?'), [
      [b(t('How do I pay?','¿Cómo pago?'),'howpay')], [b(t('Paid, no code received','Pagué y no recibí código'),'missing')],
      [b(t('Payment failed / duplicate','Pago fallido / duplicado'),'failed')], [b(t('Compare plans','Comparar planes'),'plans')],[home()]
    ]],
    identity: [t('TELEGRAM IDENTITY\n\nSelect your issue.','IDENTIDAD TELEGRAM\n\nSelecciona el problema.'),[
      [b(t('Username not recognized','Usuario no reconocido'),'username')],[b(t('SPCL / special code','SPCL / código especial'),'spcl')],
      [b(t('I changed my username','Cambié mi nombre de usuario'),'changed')],[home()]
    ]],
    call: [t('FX-CALL\n\nWhere are you having trouble?','FX-CALL\n\n¿Dónde tienes el problema?'),[
      [b(t('How do I join?','¿Cómo entro?'),'join')],[b(t('Camera or microphone','Cámara o micrófono'),'permissions')],
      [b(t('Waiting / invitation','Espera / invitación'),'waiting')],[home()]
    ]],
    web: [t('WEBSITE\n\nWhich problem do you see?','SITIO WEB\n\n¿Qué problema aparece?'),[
      [b(t('Page does not load','La página no carga'),'load')],[b(t('Signed in but denied','Entré pero no tengo acceso'),'session')],
      [b(t('Code field does not work','El campo de código no funciona'),'enter')],[home()]
    ]],
    done: [t('Glad that worked. Need help with anything else?','El problema quedó resuelto. ¿Necesitas ayuda con algo más?'),[[home()],[site()]]],
    unresolved: [t('Still not resolved?\n\nContact support with the error message, your plan and approximate time of the issue. For payment issues, include the transaction reference if available. Never send passwords, login codes or your private access code.','¿Sigue sin resolverse?\n\nContacta a soporte con el mensaje de error, tu plan y la hora aproximada. Si es un pago, incluye la referencia de la transacción si la tienes. Nunca envíes contraseñas, códigos de inicio de sesión ni tu código privado.'),[[support()],[home()]]]
  };
  const answers = {
    get: ['code',t('Open Get Code in this bot, choose BASIC, PRO or VIP and follow the Telegram Stars payment instructions. Enter the code issued by the bot on the website.','Abre Get Code en este bot, elige BASIC, PRO o VIP y sigue las instrucciones de pago con Telegram Stars. Introduce en la web el código emitido por el bot.')],
    enter: ['code',t('1. Open PRIVATE ROOM → ALREADY GOT CODE.\n2. Choose BSIC, PRX0 or VIPX to match your code.\n3. Enter the last four characters and press ENTER. You can also paste the complete code in the existing full code form.','1. Abre PRIVATE ROOM → ALREADY GOT CODE.\n2. Selecciona BSIC, PRX0 o VIPX según tu código.\n3. Escribe los últimos cuatro caracteres y pulsa ENTER. También puedes pegar el código completo en el formulario correspondiente.')],
    invalid: ['code',t('Check the prefix, the four characters and whether you copied extra spaces. Use the exact code issued by the bot. If the code is rejected again, stop retrying and contact support. Do not share the code.','Revisa el prefijo, los cuatro caracteres y que no haya espacios adicionales. Utiliza el código exacto del bot. Si vuelve a rechazarse, no sigas intentando y contacta a soporte. No compartas el código.')],
    expiry: ['code',t('Validity starts at the first successful activation. Session time and code validity are different. If access expired or attempts are exhausted, contact support to check your status.','La vigencia comienza con la primera activación correcta. La duración de la sesión y la vigencia del código son distintas. Si caducó el acceso o agotaste los intentos, contacta a soporte para revisar tu estado.')],
    album: ['code',t('SPCL verifies identity; it does not unlock every private album. Private albums require the matching paid plan code. Check which collection your plan includes.','SPCL verifica la identidad; no desbloquea todos los álbumes privados. Los álbumes requieren el código del plan correspondiente. Revisa qué colección incluye tu plan.')],
    howpay: ['pay',t('Select your membership in Get Code and review the Telegram Stars invoice before confirming. Only pay through the official bot.','Selecciona tu membresía en Get Code y revisa la factura de Telegram Stars antes de confirmar. Paga únicamente mediante el bot oficial.')],
    missing: ['pay',t('Do not pay again. Check your Telegram Stars transaction history and the messages in this bot. If the payment completed but the code is missing, contact support with the plan, time and transaction reference.','No vuelvas a pagar. Revisa el historial de transacciones de Telegram Stars y los mensajes de este bot. Si se completó el pago pero falta el código, contacta a soporte con el plan, hora y referencia de transacción.')],
    failed: ['pay',t('Check whether the transaction is pending, failed or completed in Telegram. If Stars were deducted or charged twice, do not repeat the payment; contact support with the transaction details.','Revisa si la transacción está pendiente, fallida o completada en Telegram. Si se descontaron Stars o hubo un cargo doble, no repitas el pago; contacta a soporte con los datos de la transacción.')],
    username: ['identity',t('Open Telegram Settings and check your exact @username. Enter it in the website identity form and press VERIFY. If your account is not eligible, contact support to review your identity.','Abre Ajustes de Telegram y verifica tu @username exacto. Escríbelo en el formulario de identidad de la web y pulsa VERIFY. Si tu cuenta no es elegible, contacta a soporte.')],
    spcl: ['identity',t('SPCL is for eligible identity access. Use the same Telegram account that received the code. Complete the identity form and enter the four characters. Do not buy a second code to fix an identity error.','SPCL es para acceso de identidad elegible. Usa la misma cuenta de Telegram que recibió el código. Completa el formulario de identidad e introduce los cuatro caracteres. No compres otro código para resolver un error de identidad.')],
    changed: ['identity',t('Use your current Telegram username. If an existing code or identity was linked to the old username, ask support to review the account before trying again.','Usa tu nombre de usuario actual. Si tu identidad o código se vinculó al nombre anterior, pide a soporte que revise la cuenta antes de volver a intentar.')],
    join: ['call',t('Open Videocall in the bot and follow its instructions. If you receive a private FX-CALL invitation, use that invitation and the same account.','Abre Videocall en el bot y sigue sus instrucciones. Si recibes una invitación privada de FX-CALL, utiliza esa invitación y la misma cuenta.')],
    permissions: ['call',t('Allow camera and microphone access in your browser or device settings. Close other apps using the camera, reload the room and try again.','Permite el acceso a la cámara y el micrófono en los ajustes del navegador o dispositivo. Cierra otras apps que usen la cámara, recarga la sala e inténtalo de nuevo.')],
    waiting: ['call',t('Check the bot for the current request status and any invitation. Do not start duplicate requests. Contact support if you cannot continue.','Consulta el estado de la solicitud y las invitaciones en el bot. No inicies solicitudes duplicadas. Contacta a soporte si no puedes continuar.')],
    load: ['web',t('Check your internet connection, reload the website and try a current browser. If the problem persists, note the page and error. Do not send your password or code.','Comprueba tu conexión, recarga el sitio y prueba un navegador actualizado. Si persiste el problema, anota la página y el error. No envíes tu contraseña ni código.')],
    session: ['web',t('Check whether your code is still valid, whether the correct membership is selected and whether the browser session is active. Contact support if the issue remains.','Comprueba si tu código sigue vigente, si seleccionaste la membresía correcta y si la sesión del navegador sigue activa. Contacta a soporte si persiste el problema.')],
    plans: ['pay',t('Available memberships:','Membresías disponibles:')+'\n\n'+['basic','pro','vip'].map(id=>`${id.toUpperCase()} · ${plans.stars[id]} Stars · ${plans.days[id]} ${t('days','días')} · ${t(plans.sessions[id], ({'12-hour session':'sesión de 12 horas','24-hour session':'sesión de 24 horas','7-day session':'sesión de 7 días'})[plans.sessions[id]] || plans.sessions[id])}`).join('\n')+'\n\n'+t('Choose Get Code to review the official purchase options.','Abre Get Code para revisar las opciones oficiales de compra.')]
  };
  if (Object.hasOwn(answers,key)) {
    const [parent, answer] = answers[key];
    const rows = [];
    if (['get','howpay','plans'].includes(key)) rows.push([b(t('Open Get Code','Abrir Get Code'),'launch_get')]);
    if (['enter','username','spcl','load','session'].includes(key)) rows.push([site()]);
    if (key === 'join') rows.push([b(t('Open Videocall','Abrir Videocall'),'launch_call')]);
    rows.push([b(t('Yes, solved','Sí, resuelto'),'done'),b(t('Still need help','Necesito más ayuda'),'unresolved')],[b(t('Back','Volver'),parent),home()]);
    return {text:answer+'\n\n'+t('Did this solve the problem?','¿Esto resolvió el problema?'),reply_markup:{inline_keyboard:rows}};
  }
  const [message, rows] = Object.hasOwn(nodes,key) ? nodes[key] : nodes.home;
  return {text:message,reply_markup:{inline_keyboard:rows}};
}

export function registerFxHelp(bot, {plans, getCode, videocall}) {
  const privateChat = ctx => ctx.chat?.type === 'private';
  const show = async (ctx, lang, key='home', edit=false) => {
    if (!privateChat(ctx)) return;
    const data = createHelpScreen(lang,key,plans);
    const payload = {chat_id:ctx.chat.id,...data,__fx_faq:true};
    if (edit && ctx.callbackQuery?.message?.message_id) {
      try {
        await bot.telegram.callApi('editMessageText',{...payload,message_id:ctx.callbackQuery.message.message_id});
        return;
      } catch (error) {
        if (/message is not modified/i.test(String(error?.description || error?.message || ''))) return;
      }
    }
    await bot.telegram.callApi('sendMessage',payload);
  };
  const open = ctx => show(ctx, String(ctx.from?.language_code || '').startsWith('es')?'es':'en');
  bot.command(['help','support','faq'], open);
  bot.action(/^fxh1:(en|es):([a-z_]+)$/, async ctx => {
    await ctx.answerCbQuery().catch(()=>{});
    if (!privateChat(ctx)) return;
    const [,lang,key] = ctx.match;
    if (key === 'launch_get') return getCode(ctx);
    if (key === 'launch_call') return videocall(ctx);
    return show(ctx,lang,key,true);
  });
  return {open};
}
