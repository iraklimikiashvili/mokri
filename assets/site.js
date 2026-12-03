'use strict';
document.documentElement.classList.add('js');
const bar=document.getElementById('langBar'),toggle=document.getElementById('navToggle'),nav=document.getElementById('mainNav'),backdrop=document.getElementById('navBackdrop');
if(bar&&toggle&&nav){
 const mq=matchMedia('(max-width:900px)');
 const isOpen=()=>toggle.getAttribute('aria-expanded')==='true';
 function setOpen(open,restore=false){bar.classList.toggle('is-open',open);toggle.setAttribute('aria-expanded',String(open));document.body.classList.toggle('nav-open',open);if(restore)toggle.focus();}
 toggle.addEventListener('click',()=>setOpen(!isOpen()));
 backdrop?.addEventListener('click',()=>setOpen(false,true));
 nav.addEventListener('click',e=>{if(e.target.closest('a'))setOpen(false);});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen())setOpen(false,true);});
 document.addEventListener('focusin',e=>{if(isOpen()&&!bar.contains(e.target))setOpen(false);});
 mq.addEventListener('change',()=>{if(!mq.matches)setOpen(false);});
}
const form=document.getElementById('contactForm');
if(form){
 const status=document.getElementById('formStatus'),button=form.querySelector('button[type=submit]');
 const messages={ka:{draft:'ელ-ფოსტის პროგრამაში გაგზავნეთ წერილი.',sending:'იგზავნება…',success:'შეტყობინება გაიგზავნა.',fail:'გაგზავნა ვერ მოხერხდა. მოგვწერეთ info@mokri.ge-ზე.'},en:{draft:'Send the draft from your email app.',sending:'Sending…',success:'Your message was sent.',fail:'Could not send. Please email info@mokri.ge.'},ru:{draft:'Отправьте письмо из почтовой программы.',sending:'Отправка…',success:'Сообщение отправлено.',fail:'Не удалось отправить. Напишите на info@mokri.ge.'}};
 const msg=messages[document.documentElement.lang]||messages.en;
 function report(text,type=''){status.textContent=text;status.className='form-status active '+type;}
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!form.reportValidity())return;
  const data=Object.fromEntries(new FormData(form));
  for(const key of Object.keys(data))data[key]=String(data[key]).trim();
  if(!form.dataset.endpoint){const subject='MOKRI — IT support';const body='Name: '+data.name+'\nEmail: '+data.email+'\nPhone: '+(data.phone||'')+'\n\n'+data.message;report(msg.draft);location.href='mailto:info@mokri.ge?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);return;}
  button.disabled=true;report(msg.sending);
  try{const response=await fetch(form.dataset.endpoint,{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify(data)});if(!response.ok)throw Error('Request failed');form.reset();report(msg.success,'success');}catch{report(msg.fail,'error-msg');}finally{button.disabled=false;}
 });
}
