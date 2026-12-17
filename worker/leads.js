const privateHeaders={'Cache-Control':'private, no-store','Vary':'Cookie'};
const leadPrefix='enquiries/v1/';
async function hasLead(req,bucket){
 const token=req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-becVisit=([a-f0-9-]{36})(?:;|$)/)?.[1];
 return !!token && !!await bucket.head(leadPrefix+token);
}
async function submitLead(req,bucket){
 const fail=(error,status=400)=>Response.json({error},{status,headers:privateHeaders});
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('application/json'))return fail('Invalid request.',403);
 if(Number(req.headers.get('content-length'))>2048)return fail('Please shorten your entry.',413);
 const reader=req.body?.getReader();if(!reader)return fail('Missing details.');
 const bytes=new Uint8Array(2048);let length=0;
 for(;;){const {value,done}=await reader.read();if(done)break;if(length+value.length>2048){await reader.cancel();return fail('Please shorten your entry.',413)}bytes.set(value,length);length+=value.length}
 let input;try{input=JSON.parse(new TextDecoder().decode(bytes.subarray(0,length)))}catch{return fail('Invalid details.')}
 const name=typeof input?.name==='string'?input.name.trim().replace(/\s+/gu,' '):'';
 const phone=typeof input?.phone==='string'?input.phone.replace(/[ ()-]/g,''):'';
 const email=typeof input?.email==='string'?input.email.trim():'';
 const course=input?.course;
 if(!/^\p{L}[\p{L}\p{M} .’'\-]{0,89}$/u.test(name))return fail('Enter your name using letters.');
 if(!/^\+?\d{8,15}$/.test(phone)||/^(?:\+91)?(\d)\1+$/.test(phone)|| (phone.startsWith('+91')&&phone.length!==13))return fail('Enter a valid phone number. For India, use 10 digits after +91.');
 if(email.length>254||!/^[-a-z0-9.!#$%&'*+/=?^_{|}~]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(email)||email.startsWith('.')||email.includes('..')||email.includes('.@')||email.indexOf('@')>64)return fail('Enter a valid email address.');
 if(!['Bachelor','Master','Research','N/A'].includes(course))return fail('Select a course level.');
 const id=crypto.randomUUID(),record=JSON.stringify({name,phone,course,email,created:Date.now()});
 try{
 const saved=await bucket.put(leadPrefix+id,record,{customMetadata:{lead:btoa(String.fromCharCode(...new TextEncoder().encode(record)))}});
 if(!saved)throw Error();
 }catch{return fail('We could not save your details. Please try again.',503)}
 return Response.json({saved:true},{headers:{...privateHeaders,'Set-Cookie':'__Host-becVisit='+id+'; Path=/; Secure; HttpOnly; SameSite=Lax'}});
}
async function exportLeads(bucket){
 let cursor;const rows=[];
 do{
 const page=await bucket.list({prefix:leadPrefix,include:['customMetadata'],cursor});
 for(const o of page.objects){
 if(o.content){rows.push(JSON.parse(o.content));continue}
 const raw=o.customMetadata?.lead;
 rows.push(raw?JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw),c=>c.charCodeAt(0)))):await (await bucket.get(o.key)).json());
 }
 cursor=page.truncated?page.cursor:undefined;
 }while(cursor);
 rows.sort((a,b)=>b.created-a.created);
 return new Response(leadWorkbook(rows),{headers:{...privateHeaders,'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="BEC-Course-Leads.xlsx"'}});
}
// Excel uses a ZIP of XML parts. Store without compression to avoid runtime dependencies.
function leadWorkbook(rows){
 const files={...leadTemplate},sheet='xl/worksheets/sheet1.xml';
 const body=rows.map(({name,phone,course,email='',created},i)=>{
 const date=new Date(created+19800000).toISOString().slice(0,19).replace('T',' ');
 return '<row r="'+(i+2)+'">'+[date,name,phone,course,email].map((value,j)=>
 '<c r="'+'ABCDE'[j]+(i+2)+'" t="inlineStr"><is><t>'+value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</t></is></c>').join('')+'</row>';
 }).join('');
 files[sheet]=files[sheet].replaceAll('A1:E1','A1:E'+(rows.length+1)).replace('</sheetData>',body+'</sheetData>');
 const encoder=new TextEncoder(),parts=[],central=[];
 const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)];
 let offset=0,total=0;
 for(const [path,xml] of Object.entries(files)){
 const bytes=encoder.encode(xml),key=encoder.encode(path);
 let crc=-1;
 for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 const meta=[20,0,0,0,0,0,0,0,33,0,...u32(~crc),...u32(bytes.length),...u32(bytes.length),...u16(key.length),0,0];
 const local=Uint8Array.from([80,75,3,4,...meta,...key]);
 const entry=Uint8Array.from([80,75,1,2,20,0,...meta,...Array(10).fill(0),...u32(offset),...key]);
 parts.push(local,bytes);central.push(entry);total+=entry.length;offset+=local.length+bytes.length;
 }
 const end=Uint8Array.from([80,75,5,6,0,0,0,0,...u16(central.length),...u16(central.length),...u32(total),...u32(offset),0,0]);
 const result=new Uint8Array(offset+total+end.length);let pos=0;
 for(const part of [...parts,...central,end]){result.set(part,pos);pos+=part.length}
 return result;
}
