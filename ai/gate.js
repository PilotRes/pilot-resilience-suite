// Opens the AI Contingency page only for people signed in to the Suite whose company has the module (code "aic").
// While config.js has no Publishable key the page opens for everyone, like the hub.
// This page is static: the gate hides the screen, but the files themselves can still be read by anyone who asks for them.
(()=>{
const T={
 en:['Checking your sign-in…','The sign-in service did not load. Reload the page; if it happens again, write to contact@pilotresilience.com.'],
 pt:['Verificando seu acesso…','O serviço de login não carregou. Recarregue a página; se continuar, escreva para contact@pilotresilience.com.'],
 es:['Verificando su acceso…','El servicio de inicio de sesión no se cargó. Recargue la página; si continúa, escriba a contact@pilotresilience.com.']};
const root=document.documentElement,pk=String((window.PR_CONFIG||{}).clerkPublishableKey||'').trim();
const open=()=>root.classList.remove('shut');
if(!pk)return open();
const stored=(()=>{try{return localStorage.getItem('pr-suite-lang')}catch(e){return null}})();
const lang=()=>[new URLSearchParams(location.search).get('lang'),stored,...(navigator.languages||[navigator.language])].map(x=>String(x||'').slice(0,2).toLowerCase()).find(x=>T[x])||'en';
const box=document.getElementById('gate'),say=i=>{box.textContent=T[lang()][i]};say(0);
const u=new URL(location.href);if(u.searchParams.has('signed-in')){u.searchParams.delete('signed-in');history.replaceState(null,'',u.href)}
const hub=()=>{const h=new URL('../',location.href);h.searchParams.set('lang',lang());return h.href};
const login=()=>{const l=new URL('../login.html',location.href);l.searchParams.set('next',location.href);l.searchParams.set('lang',lang());return l.href};
const claims=j=>{try{return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(j.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))}catch(e){return {}}};
const add=(src,attrs)=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.async=true;e.crossOrigin='anonymous';for(const k in attrs||{})e.setAttribute(k,attrs[k]);e.onload=ok;e.onerror=()=>no(new Error('script'));document.head.append(e)});
const slow=setTimeout(()=>say(1),20000);
(async()=>{
  if(!/^pk_(test|live)_/.test(pk))throw new Error('Publishable key expected');
  const host=atob(pk.split('_')[2]).replace(/\$$/,'');if(!/^[a-z0-9.-]+$/i.test(host))throw new Error('Publishable key expected');
  await Promise.all([add('https://'+host+'/npm/@clerk/ui@1/dist/ui.browser.js'),add('https://'+host+'/npm/@clerk/clerk-js@6/dist/clerk.browser.js',{'data-clerk-publishable-key':pk})]);
  const clerk=window.Clerk;await clerk.load({ui:{ClerkUI:window.__internal_ClerkUICtor}});clearTimeout(slow);
  const ses=clerk.session;
  if(!ses||ses.status!=='active'||ses.currentTask)return location.replace(login());
  // Display only, like the locked cards of the hub, which explains what is missing.
  const c=claims(await ses.getToken()),day=String(c.plan_until||'');
  if(!(Array.isArray(c.modules)&&c.modules.includes('aic')&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&day>=new Date().toISOString().slice(0,10)))return location.replace(hub());
  open();
  import('../idle.js').then(m=>m.startIdle({clerk:()=>clerk,lang,loginUrl:login})).catch(e=>console.error('Idle:',e&&e.message));
  clerk.addListener(({session})=>{if(!session){root.classList.add('shut');location.replace(login())}});
})().catch(e=>{clearTimeout(slow);console.error('Sign-in:',e&&e.message);say(1)});
})();
