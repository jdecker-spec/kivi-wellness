// Kivi inquiry relay: allow only the known form routes, never expose visitor data in logs.
const ENDPOINT='https://formsubmit.co/ajax/c1ffc804e0e70cecd4b682ab8a864452';
const HOSTS=new Set(['kiviwellness.com','www.kiviwellness.com','kivi-wellness.pages.dev']);
const AUDIENCES={
 '/franchise-opportunities/chiropractors/':'Chiropractors',
 '/franchise-opportunities/investors/':'Investors',
 '/franchise-opportunities/nurse-practitioners/':'Nurse practitioners',
 '/franchise-opportunities/orthopedic-doctors/':'Orthopedic physicians',
 '/franchise-opportunities/physical-therapists/':'Physical therapists'
};
const INTERESTS=new Set(['Corporate wellness','Kivi app','Franchise opportunities']);
function reply(status,body){return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
function field(input,key,max){
 const value=input[key];if(value==null)return '';
 if(typeof value!=='string'||value.length>max)throw new Error('Invalid field');
 return value.trim();
}
export async function onRequest(context){
 const req=context.request, url=new URL(req.url);
 if(!HOSTS.has(url.hostname))return reply(403,{success:false});
 if(req.method!=='POST')return reply(405,{success:false});
 if(req.headers.get('Origin')!==url.origin)return reply(403,{success:false});
 if(!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return reply(415,{success:false});
 const length=Number(req.headers.get('Content-Length')||0);if(length>8192)return reply(413,{success:false});
 let fields, data;
 try{
  const raw=await req.text();if(raw.length>8192)return reply(413,{success:false});
  fields=JSON.parse(raw);
  if(!fields||typeof fields!=='object'||Array.isArray(fields))return reply(400,{success:false});
  if(field(fields,'_honey',150))return reply(400,{success:false});
  const page=new URL(field(fields,'_url',2048));
  if(page.origin!==url.origin)return reply(400,{success:false});
  const audience=AUDIENCES[page.pathname], isContact=page.pathname==='/contact/';
  if(!isContact&&!audience)return reply(400,{success:false});
  const name=field(fields,'name',100),email=field(fields,'email',254);
  if(!name||!email||!(/^[^\s@]+@[^\s@]+\.[^\s@]+$/).test(email))return reply(400,{success:false});
  data={name,email,_template:'table',_captcha:'false',_honey:'',_url:page.origin+page.pathname};
  if(isContact){
   const interest=field(fields,'interest',100);if(!INTERESTS.has(interest))return reply(400,{success:false});
   data._subject='New Kivi website inquiry';data.interest=interest;data.organization=field(fields,'organization',150);
  }else{
   data._subject='Kivi franchise inquiry - '+audience;data.interest='Franchise opportunities';data.audience=audience;
   data.market=field(fields,'market',100);data.question=field(fields,'question',350);
  }
 }catch(e){return reply(400,{success:false});}
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','Origin':url.origin,'Referer':data._url},body:JSON.stringify(data),signal:controller.signal,redirect:'error'});
  if(!response.ok)return reply(502,{success:false,reason:'delivery_rejected'});
  const result=await response.json();
  if(result.success!==true&&result.success!=='true')return reply(502,{success:false,reason:'delivery_unconfirmed'});
  return reply(200,{success:true});
 }catch(e){return reply(503,{success:false,reason:e.name==='AbortError'?'delivery_timeout':'delivery_unavailable'});}
 finally{clearTimeout(timer);}
}
