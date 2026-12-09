export function makeCore(deps) {
  const {store,now,random,hash,sms,enabled,adminOK}=deps;
  const result=(status,body,cookie)=>({status,body,...(cookie?{cookie}:{})});
  const err=(status,code)=>result(status,{status:code});
  const validPhone=p=>typeof p==='string'&&/^\+9955[0-9]{8}$/.test(p);
  const validName=n=>typeof n==='string'&&n.trim().length>0&&n.length<=80&&!/[\x00-\x1f\x7f]/.test(n);
  const validEmail=e=>typeof e==='string'&&e.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  const validToken=t=>typeof t==='string'&&/^[a-f0-9]{64}$/.test(t);
  const expiry=15*60*1000;
  async function rate(key,limit,window) {
    const k='rate:'+await hash(key);const n=now();const old=await store.get(k);
    const v=old&&old.expires>n?old:{count:0,expires:n+window};
    if(v.count>=limit)return false;
    v.count++;await store.put(k,v);return true;
  }
  async function session(token) {
    if(!validToken(token))return null;
    const key='session:'+await hash(token);const v=await store.get(key);
    if(!v||v.expires<=now())return null;
    return {key,v};
  }
  async function order(ref) {
    if(!validToken(ref))return null;
    const key='order:'+await hash(ref);const v=await store.get(key);
    if(!v||v.expires<=now())return null;
    return {key,v};
  }
  async function handle({action,method,body={},token='',ip='',admin=''}) {
    if(action==='config'&&method==='GET')return result(200,{ready:enabled,verificationOnly:true,methods:[]});
    if(action==='redirect')return err(503,'payments_not_configured');
    if(method!=='POST')return err(405,'method_not_allowed');
    if(action==='admin/order'){
      if(!adminOK(admin))return err(403,'forbidden');
      const {phone,amountTetrit}=body;
      if(!validPhone(phone)||!Number.isSafeInteger(amountTetrit)||amountTetrit<1||amountTetrit>10000000)return err(400,'invalid_order');
      const ref=random();const key='order:'+await hash(ref);
      await store.put(key,{phone,amountTetrit,expires:now()+7*86400000});
      return result(201,{status:'created',orderReference:ref});
    }
    if(action==='pay')return err(503,'payments_not_configured');
    if(!['start','verify','cancel'].includes(action))return err(404,'not_found');
    if(!enabled)return err(503,'sms_not_configured');
    if(!ip)return err(403,'forbidden');
    if(!await rate('ip:'+ip,30,60000))return err(429,'rate_limited');
    if(action==='start'){
      const {firstName,lastName,email,phone,orderReference}=body;
      if(!validName(firstName)||!validName(lastName)||!validEmail(email)||!validPhone(phone)||!validToken(orderReference))return err(400,'invalid_details');
      const o=await order(orderReference);
      if(!o||o.v.phone!==phone)return err(400,'invalid_order');
      if(!await rate('send:global',100,86400000)||!await rate('send:ip:'+ip,8,3600000)||!await rate('send:phone:'+phone,5,86400000)||!await rate('cooldown:'+phone,1,60000))return err(429,'rate_limited');
      const old=await session(token);if(old)await store.delete(old.key);
      const newToken=random(),key='session:'+await hash(newToken);
      // Only the phone and order binding are retained; no name/email at this stage.
      const v={phone,orderKey:o.key,stage:'pending',attempts:0,expires:now()+5*60000};
      await store.put(key,v);
      try {const challenge=await sms.send(phone);if(!challenge)throw Error('send failed');v.challenge=challenge;await store.put(key,v);} catch {await store.delete(key);return err(503,'sms_unavailable');}
      return result(200,{status:'code_sent'},newToken);
    }
    const s=await session(token);
    if(!s)return err(401,'expired');
    if(action==='cancel'){await store.delete(s.key);return result(200,{status:'cancelled'},'clear');}
    if(s.v.stage!=='pending')return err(409,'already_verified');
    if(typeof body.code!=='string'||!/^[0-9]{6}$/.test(body.code))return err(400,'invalid_code');
    if(s.v.attempts>=5)return err(429,'rate_limited');
    if(!await rate('verify:phone:'+s.v.phone,10,3600000))return err(429,'rate_limited');
    s.v.attempts++;await store.put(s.key,s.v);
    let approved=false;try{approved=await sms.check(s.v.phone,body.code,s.v.challenge);}catch{return err(503,'sms_unavailable');}
    if(!approved)return result(200,{status:'incorrect'});
    const o=await store.get(s.v.orderKey);
    if(!o||o.expires<=now()||o.phone!==s.v.phone)return err(410,'expired');
    // Rotate token after verification; old session cannot be replayed.
    const rotated=random();await store.delete(s.key);
    await store.put('session:'+await hash(rotated),{...s.v,stage:'verified',expires:now()+expiry});
    return result(200,{status:'verified',amountTetrit:o.amountTetrit,currency:'GEL',methods:[]},rotated);
  }
  return {handle};
}
