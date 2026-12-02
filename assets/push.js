/* NutFit — shared Web Push helper (walk + water reminders) */
(function(){
if(window.NFPUSH)return;
const ok='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const pwa=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const u8=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const r=atob(s);return Uint8Array.from(r,c=>c.charCodeAt(0))};
async function getSub(){if(!ok)return null;const r=await navigator.serviceWorker.getRegistration('/');return r?r.pushManager.getSubscription():null}
async function subscribe(){
  const p=await Notification.requestPermission();if(p!=='granted')throw new Error('denied');
  const reg=await navigator.serviceWorker.register('/sw.js',{scope:'/'});await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(!sub){const k=await (await fetch('/api/push')).json();if(!k.key)throw new Error('key');sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(k.key)})}
  return sub;
}
async function save(sub,extra){const r=await fetch('/api/push',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({sub:sub.toJSON(),tzo:new Date().getTimezoneOffset()},extra||{}))});if(!r.ok)throw new Error('save '+r.status);return r.json()}
async function prefs(){const sub=await getSub().catch(()=>null);if(!sub)return null;try{const r=await fetch('/api/push',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})});return r.ok?r.json():null}catch(e){return null}}
window.NFPUSH={ok,ios,pwa,getSub,subscribe,save,prefs,needInstall:ios&&!pwa};
})();
