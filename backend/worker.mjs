import {makeCore} from './core.mjs';
const ORIGIN='https://mokri.ge';
const PREFIX='/api/checkout/';
const COOKIE='__Host-mokri_checkout';
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
const enc=new TextEncoder();
const secureEqual=(a,b)=>{
  if(typeof a!=='string'||typeof b!=='string'||a.length!==64||b.length!==64)return false;
  let d=0;for(let i=0;i<64;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;
};
function output(status,body,cookie){
  const headers=new Headers({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"});
  if(cookie)headers.set('Set-Cookie',COOKIE+'='+(cookie==='clear'?'':cookie)+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+(cookie==='clear'?0:900));
  return new Response(JSON.stringify(body),{status,headers});
}
function smsConfigured(e){
  return e.SMS_ENABLED==='true'&&/^VA[0-9a-fA-F]{32}$/.test(e.TWILIO_VERIFY_SERVICE_SID||'')&&/^SK[0-9a-fA-F]{32}$/.test(e.TWILIO_API_KEY_SID||'')&&!!e.TWILIO_API_KEY_SECRET&&/^[a-f0-9]{64}$/.test(e.STATE_HMAC_KEY||'')&&/^[a-f0-9]{64}$/.test(e.ADMIN_TOKEN||'');
}
function provider(e){
  async function post(path,params){
    const res=await fetch('https://verify.twilio.com/v2/Services/'+e.TWILIO_VERIFY_SERVICE_SID+'/'+path,{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),headers:{Authorization:'Basic '+btoa(e.TWILIO_API_KEY_SID+':'+e.TWILIO_API_KEY_SECRET),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params)
    });
    if(res.status===404&&path==='VerificationCheck')return {status:'expired'};
    if(!res.ok)throw Error('provider unavailable');
    return res.json();
  }
  return {
    async send(phone){const r=await post('Verifications',{To:phone,Channel:'sms'});return r.status==='pending'&&/^VE[0-9a-fA-F]{32}$/.test(r.sid||'')?r.sid:null;},
    async check(phone,code,sid){if(!/^VE[0-9a-fA-F]{32}$/.test(sid||''))return false;const r=await post('VerificationCheck',{VerificationSid:sid,Code:code});return r.status==='approved'&&r.to===phone;}
  };
}
async function readBody(request){
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))throw 415;
  if(Number(request.headers.get('Content-Length')||0)>4096)throw 413;
  if(!request.body)throw 400;
  const reader=request.body.getReader();let size=0;const chunks=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();throw 413;}chunks.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
  let v;try{v=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw 400;}
  if(!v||typeof v!=='object'||Array.isArray(v))throw 400;return v;
}
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.origin!==ORIGIN||!url.pathname.startsWith(PREFIX)||url.search)return output(404,{status:'not_found'});
    const action=url.pathname.slice(PREFIX.length);
    if(!['config','start','verify','cancel','pay','redirect','admin/order'].includes(action))return output(404,{status:'not_found'});
    if(action==='config'&&request.method==='GET')return output(200,{ready:smsConfigured(env),verificationOnly:true,methods:[]});
    if(action==='redirect'&&request.method==='GET')return output(503,{status:'payments_not_configured'});
    if(request.method!=='POST'||action==='config'||action==='redirect')return output(405,{status:'method_not_allowed'});
    if(action!=='admin/order'&&request.headers.get('Origin')!==ORIGIN)return output(403,{status:'forbidden'});
    if(action==='admin/order'&&!secureEqual((request.headers.get('Authorization')||'').replace(/^Bearer /,''),env.ADMIN_TOKEN))return output(403,{status:'forbidden'});
    if(!/^[a-f0-9]{64}$/.test(env.STATE_HMAC_KEY||''))return output(503,{status:'not_configured'});
    let body;try{body=await readBody(request);}catch(e){return output([400,413,415].includes(e)?e:400,{status:'invalid_request'});}
    const session=(request.headers.get('Cookie')||'').match(/(?:^|;\s*)__Host-mokri_checkout=([a-f0-9]{64})(?:;|$)/)?.[1]||'';
    try {
      return await env.CHECKOUT.get(env.CHECKOUT.idFromName('mokri-v1')).fetch('https://internal/dispatch',{method:'POST',body:JSON.stringify({action,method:'POST',body,token:session,ip:request.headers.get('CF-Connecting-IP')||'',admin:action==='admin/order'?env.ADMIN_TOKEN:''})});
    } catch {return output(503,{status:'unavailable'});}
  }
};
export class CheckoutState {
  constructor(ctx,env){this.ctx=ctx;this.env=env;this.tail=Promise.resolve();this.pending=0;}
  async fetch(request){
    if(this.pending>=20)return output(429,{status:'rate_limited'});
    this.pending++;
    const next=this.tail.then(async()=>{
      const e=this.env,storage=this.ctx.storage;
      const key=await crypto.subtle.importKey('raw',enc.encode(e.STATE_HMAC_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign']);
      const hash=async x=>Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(x))),b=>b.toString(16).padStart(2,'0')).join('');
      const core=makeCore({store:storage,now:Date.now,random:token,hash,sms:provider(e),enabled:smsConfigured(e),adminOK:a=>secureEqual(a,e.ADMIN_TOKEN)});
      const r=await core.handle(await request.json());
      if(await storage.getAlarm()===null)await storage.setAlarm(Date.now()+3600000);
      return output(r.status,r.body,r.cookie);
    });
    this.tail=next.catch(()=>{});
    try{return await next;}catch{return output(503,{status:'unavailable'});}finally{this.pending--;}
  }
  async alarm(){
    // Serialize cleanup with requests. Expired records are removed, not just rejected.
    const next=this.tail.then(async()=>{
      const storage=this.ctx.storage;let startAfter;
      do{
        const rows=await storage.list({limit:128,...(startAfter?{startAfter}:{})});
        if(!rows.size)break;
        for(const [key,value] of rows)if(value?.expires<=Date.now())await storage.delete(key);
        startAfter=Array.from(rows.keys()).pop();
      }while(true);
      await storage.setAlarm(Date.now()+3600000);
    });this.tail=next.catch(()=>{});await next;
  }
}
