// Kivi inquiries: persist before acknowledging; email is a best-effort notification.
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
 const db=context.env.INQUIRIES_DB;
 if(!db)return reply(503,{success:false,reason:'storage_unavailable'});
 let id;
 try{
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)+'|'+Math.floor(Date.now()/600000)));
  id=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
  await db.prepare("CREATE TABLE IF NOT EXISTS inquiries (id TEXT PRIMARY KEY, received_at TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, interest TEXT NOT NULL, organization TEXT, audience TEXT, market TEXT, question TEXT, source TEXT NOT NULL, notification_status TEXT NOT NULL)").run();
  const saved=await db.prepare("INSERT OR IGNORE INTO inquiries (id,received_at,name,email,interest,organization,audience,market,question,source,notification_status) VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind(id,new Date().toISOString(),data.name,data.email,data.interest,data.organization||null,data.audience||null,data.market||null,data.question||null,data._url,'pending').run();
  if(!saved.success)throw new Error('Storage failed');
  if(saved.meta.changes===1)context.waitUntil(notify(db,id,data,url.origin));
  return reply(200,{success:true});
 }catch(e){return reply(503,{success:false,reason:'storage_unavailable'});}
}
async function notify(db,id,data,origin){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 let status='unconfirmed';
 try{
  const response=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','Origin':origin,'Referer':data._url},body:JSON.stringify(data),signal:controller.signal,redirect:'error'});
  if(response.ok){const result=await response.json();if(result.success===true||result.success==='true')status='provider_accepted';}
 }catch(e){}finally{clearTimeout(timer);}
 try{await db.prepare("UPDATE inquiries SET notification_status=? WHERE id=?").bind(status,id).run();}catch(e){}
}
