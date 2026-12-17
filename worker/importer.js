const domains=['adelaideuni.edu.au','cdu.edu.au','csu.edu.au','curtin.edu.au','deakin.edu.au','federation.edu.au','jcu.edu.au','murdoch.edu.au','qut.edu.au','scu.edu.au','swinburne.edu.au','notredame.edu.au','uq.edu.au','uwa.edu.au','canberra.edu.au','utas.edu.au','uow.edu.au','vu.edu.au','westernsydney.edu.au'];
function official(value,expected,knownDomains=domains){
 const u=new URL(value),i=knownDomains.findIndex(d=>u.hostname===d||u.hostname.endsWith('.'+d));
 if(u.protocol!=='https:'||u.username||u.password||u.port||i<0||expected!==undefined&&expected!==i)throw Error('Use an HTTPS course URL on the university website.');
 return i;
}
async function analyse(value,knownDomains,names){
 const index=official(value,undefined,knownDomains);let url=value,res;
 for(let i=0;i<5;i++){official(url,index,knownDomains);res=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(12000)});if(res.status<300||res.status>=400)break;url=new URL(res.headers.get('location'),url).href;}
 if(!res.ok||!res.headers.get('content-type')?.includes('text/html'))throw Error('The university did not return a readable course page.');
 const reader=res.body.getReader(),decoder=new TextDecoder();let raw='',size=0;
 for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>5000000){await reader.cancel();throw Error('Course page exceeds the import limit.');}raw+=decoder.decode(value,{stream:true});}
 raw+=decoder.decode();
 const clean=s=>s.replace(/<[^>]+>/g,' ').replace(/&amp;/gi,'&').replace(/&nbsp;|&#160;/gi,' ').replace(/\s+/g,' ').trim();
 const headings=[...raw.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(match=>clean(match[1]));
 const title=headings.find(value=>/^(?:international\s+)?(?:bachelor|master)\b/i.test(value))||'';
 const lines=raw.replace(/<(script|style|nav|footer)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<\/(?:div|p|li|dt|dd|td|th|h[1-6])>|<br\s*\/?>/gi,'\n').split('\n').map(clean).filter(Boolean);
 function labelled(pattern){for(let i=0;i<lines.length;i++){const m=lines[i].match(pattern);if(m){const answer=m[1]?.trim()||lines[i+1]||'';if(answer.length<=240)return answer;}}return '';}
 const duration=labelled(/^(?:full.time duration|duration)\s*[:–-]?\s*(.*)$/i);
 const feeLine=lines.find(x=>/2027/i.test(x)&&/international/i.test(x)&&/(tuition|fee)/i.test(x)&&/\$/.test(x))||'';
 const fee=feeLine.match(/\$\s*([\d,]+(?:\.\d+)?)/)?.[1]?.replaceAll(',','')||'';
 const period=/per year|annual/i.test(feeLine)?'year':/per semester/i.test(feeLine)?'semester':/first year/i.test(feeLine)?'first year':'';
 const code=labelled(/^CRICOS\s*(?:course\s*)?(?:code)?\s*:?\s*(.*)$/i).match(/\b\d{6}[A-Z]\b/i)?.[0]||'';
 return [title,names[index],'','',labelled(/^(?:intakes?|start dates?)\s*:?\s*(.*)$/i),fee,period,labelled(/^English (?:language |entry )?requirements?\s*:?\s*(.*)$/i),duration,code,url,fee?url:''];
}
function validate(row,knownDomains,names){
 if(!Array.isArray(row)||row.length!==12||row.some(v=>typeof v!=='string'||v.length>1800))throw Error('Invalid course fields.');
 const r=row.map(v=>v.trim());r[1]=names[official(r[10],undefined,knownDomains)];
 if(r[11]&&r[11]!=='Not found')official(r[11],official(r[10],undefined,knownDomains),knownDomains);
 if(!/^(?:international )?(?:bachelor|master)\b/i.test(r[0])||! /^(NT|VIC|WA|QLD|NSW|TAS|SA|ACT)$/.test(r[2]))throw Error('Enter a Bachelor or Master course and a valid campus state.');
 if(!/^\d+(?:\.\d+)?\s*(?:years?|months?)(?:\s+full[- ]time)?$/i.test(r[8])||parseFloat(r[8])<(/month/i.test(r[8])?24:2))throw Error('Enter the shortest verified full-time duration, for example 2 years or 24 months.');
 if(!r[3]||/^(?:online|not found)$/i.test(r[3]))throw Error('Enter the verified onshore campus.');
 if(r[5]&&r[5]!=='Not found'&&(!/^\d+(?:\.\d+)?$/.test(r[5])||!r[11]||r[11]==='Not found'))throw Error('A tuition amount requires a number and an official fee source.');
 if(!['','Not found','first year','year','semester'].includes(r[6]))throw Error('Use year, first year or semester for fee period.');
 r[5]=Number(r[5])||0;return r;
}
const recordKey='imports/catalogue.json';
const universityKey='imports/universities.json';
async function readUniversities(bucket){const obj=await bucket.get(universityKey);return {items:obj?await obj.json():[],etag:obj?.etag};}
async function writeConditionally(bucket,key,value,etag){
 const result=await bucket.put(key,JSON.stringify(value),{onlyIf:etag?{etagMatches:etag}:{etagDoesNotMatch:'*'}});
 if(!result)throw Error('Another update was saved. Reload and try again.');
}
async function readImports(bucket){const obj=await bucket.get(recordKey);return {rows:obj?await obj.json():[],etag:obj?.etag};}
const identity=r=>[r[0],r[1],r[3],r[9],r[5],r[10]].map(v=>String(v).toLowerCase()).join('|');
function d1Storage(db){
 return {
  async get(key){
   const row=await db.prepare('SELECT content, revision FROM catalogue_records WHERE key = ?').bind(key).first();
   return row ? {etag:String(row.revision),json:async()=>JSON.parse(row.content)} : null;
  },
  async head(key){
   return db.prepare('SELECT 1 FROM catalogue_records WHERE key = ?').bind(key).first();
  },
  async list({prefix,cursor}){
   const {results}=await db.prepare('SELECT key,content FROM catalogue_records WHERE key >= ? AND key < ? AND key > ? ORDER BY key LIMIT 300').bind(prefix,prefix+'~',cursor||prefix).all();
   return {objects:results,truncated:results.length===300,cursor:results.at(-1)?.key};
  },
  async put(key,body,options){
   const expected=options.onlyIf?.etagMatches;
   const result=expected
    ? await db.prepare('UPDATE catalogue_records SET content = ?, revision = revision + 1 WHERE key = ? AND revision = ?').bind(body,key,Number(expected)).run()
    : await db.prepare('INSERT OR IGNORE INTO catalogue_records (key, content, revision) VALUES (?, ?, 1)').bind(key,body).run();
   return result.meta.changes ? {written:true} : null;
  }
 };
}
export default {async fetch(req,env){
 const bucket=env.DB ? d1Storage(env.DB) : env.BUCKET;
 const path=new URL(req.url).pathname;
 if(path.startsWith('/data/'))return new Response('Not found',{status:404});
 if(path==='/enquiry')return submitLead(req,bucket);
 if(path==='/enquiry.html')return Response.redirect(new URL('/',req.url),302);
 if(['/','/index.html','/assistant.html','/catalogue.js','/enquiry/check'].includes(path)){
   const ok=await hasLead(req,bucket);
   if(path==='/enquiry/check')return new Response(null,{status:ok?204:403,headers:privateHeaders});
   if(!ok)return ['/','/index.html','/assistant.html'].includes(path)?asset('/enquiry.html',privateHeaders):new Response('Complete the enquiry form first.',{status:403,headers:privateHeaders});
 }
 if(path==='/admin/import'||path.startsWith('/admin/')){
 const email=req.headers.get('oai-authenticated-user-email');
 if(!email&&req.method==='GET')return Response.redirect(new URL('/signin-with-chatgpt?return_to=%2Fadmin%2Fimport',req.url),302);
 if(!email||!env.COURSE_ADMIN_EMAIL||email.toLowerCase()!==env.COURSE_ADMIN_EMAIL.toLowerCase())return new Response('Administrator access required.',{status:403});
 if(path.startsWith('/admin/data/')&&req.method==='GET')return asset(path.slice(6),privateHeaders);
 if(path==='/admin/leads.xlsx'&&req.method==='GET')return exportLeads(bucket);
 if(path==='/admin/import'&&req.method==='GET')return asset('/admin.html',{'Cache-Control':'no-store'});
 if(path==='/admin/data'&&req.method==='GET'){
   const [courses,extra]=await Promise.all([readImports(bucket),readUniversities(bucket)]);
   const names=await bucket.get('imports/directory-labels.json');
   const labels=new Map(names?await names.json():[]);
   const entries=[...directory,...extra.items.map(u=>[u.name,0,null])].map(([name,count,file])=>({
     name,label:labels.get(name)||name,count:count+courses.rows.filter(row=>row[1]===name).length,file:file?'/admin/'+file:null
   }));
   return Response.json({courses:courses.rows,universities:extra.items,directory:entries},{headers:{'Cache-Control':'no-store'}});
 }
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('application/json'))return new Response('Invalid request',{status:403});
 try{
 const payload=await req.json();
 const extra=await readUniversities(bucket);
 const knownDomains=[...domains,...extra.items.map(item=>item.domain)];
 const names=[...universities,...extra.items.map(item=>item.name)];
 if(path==='/admin/directory'){
   if(!names.includes(payload.name)||typeof payload.label!=='string'||payload.label.length>150)throw Error('Check the university name.');
   const key='imports/directory-labels.json',obj=await bucket.get(key);
   const labels=new Map(obj?await obj.json():[]),label=payload.label.trim();
   if(label&&label!==payload.name)labels.set(payload.name,label);else labels.delete(payload.name);
   await writeConditionally(bucket,key,[...labels],obj?.etag);
   return Response.json({saved:true});
 }
 if(path==='/admin/university'){
   const name=String(payload.name||'').trim(),domain=String(payload.domain||'').trim().toLowerCase();
   if(!name||name.length>150||!/^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?)\.edu\.au$/.test(domain))throw Error('Enter a university name and its official domain, such as example.edu.au.');
   if(knownDomains.includes(domain)||names.some(item=>item.toLowerCase()===name.toLowerCase()))throw Error('This university or domain already exists.');
   if(payload.verified!==true)throw Error('Confirm that this is the official university domain.');
   await writeConditionally(bucket,universityKey,[...extra.items,{name,domain}],extra.etag);
   return Response.json({saved:true});
 }
 if(path==='/admin/analyse')return Response.json(await analyse(payload.url,knownDomains,names));
 if(path==='/admin/save'){
 if(payload.verified!==true)throw Error('Verify the international 2027 offering first.');
 const row=validate(payload.row,knownDomains,names),stored=await readImports(bucket);
 if(payload.originalKey&&!stored.rows.some(r=>identity(r)===payload.originalKey))throw Error('The original course was not found. Reload the page.');
 const remaining=payload.originalKey?stored.rows.filter(r=>identity(r)!==payload.originalKey):stored.rows;
 if(baseKeys.includes(identity(row))||remaining.some(r=>identity(r)===identity(row)))throw Error('This listing already exists.');
 await writeConditionally(bucket,recordKey,[...remaining,row],stored.etag);
 return Response.json({saved:true});
 }
 if(path==='/admin/remove'){
   const stored=await readImports(bucket);
   const row=stored.rows.find(item=>identity(item)===payload.key);
   if(!row)throw Error('The imported course was not found. Reload the page.');
   await writeConditionally(bucket,recordKey,stored.rows.filter(item=>identity(item)!==payload.key),stored.etag);
   return Response.json({saved:true});
 }
 }catch(err){return Response.json({error:err.message},{status:400});}
 }
 if(path==='/catalogue.js'){
 const [stored,extra]=await Promise.all([readImports(bucket),readUniversities(bucket)]);
 return new Response(assets[path][1]+'\nfor(const u of '+JSON.stringify(extra.items)+')partners.push(u.name);\nfor(const r of '+JSON.stringify(stored.rows)+')rows.push(r);',{headers:{'Content-Type':'application/javascript','Cache-Control':'no-store'}});
 }
 if(path==='/admin.html')return new Response('Not found',{status:404});
 return asset(path==='/'?'/index.html':path,path==='/'||path.endsWith('.html')?privateHeaders:{});
}};
function asset(path,headers={}){
 const entry=Object.hasOwn(assets,path)&&assets[path];if(!entry)return new Response('Not found',{status:404});
 const [type,body]=entry;return new Response(type.startsWith('image/')?Uint8Array.from(atob(body),c=>c.charCodeAt(0)):body,{headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff',...headers}});
}
