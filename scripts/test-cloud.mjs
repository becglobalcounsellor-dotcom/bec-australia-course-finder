import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {writeFileSync} from 'node:fs';
import worker from '../dist/server/index.js';
const db=new DatabaseSync(':memory:');
db.exec('CREATE TABLE catalogue_records (key TEXT PRIMARY KEY, content TEXT NOT NULL, revision INTEGER NOT NULL)');
const DB={prepare(sql){const stm=db.prepare(sql);return {bind(...args){return {first:()=>stm.get(...args),all:()=>({results:stm.all(...args)}),run:()=>({meta:stm.run(...args)})}}}}};
const origin='https://site.example',owner='counsellor@becgpl.com';
const call=(path,headers={},data,email)=>worker.fetch(new Request(origin+path,{method:data?'POST':'GET',headers:{origin,'content-type':'application/json',...headers},body:JSON.stringify(data)}),{DB,COURSE_ADMIN_EMAIL:owner},{access:email?{getIdentity:async()=>({email})}:undefined});
const form=await (await call('/qr')).text();
assert.ok(form.includes("location.replace('/')"));
for(const path of ['/','/index.html','/assistant.html','/catalogue.js']){
 const response=await call(path);
 assert.equal(response.status,200);
 assert.doesNotMatch(await response.text(),/role="dialog"|#coverage/);
}
assert.match(form,/type="email"[^>]*required/);
assert.doesNotMatch(form,/id="phone"[^>]*placeholder/);
const lead={name:'Test Student',phone:'+919876543210',email:'test@example.org',course:'Master'};
assert.equal((await call('/enquiry',{},{...lead,email:''})).status,400);
const res=await call('/enquiry',{},lead);
assert.equal(res.status,200);
assert.equal((await res.json()).saved,true);
const cookie='unrelated=1';
assert.equal(await (await call('/qr')).text(),form);
for(const path of ['/','/assistant.html','/catalogue.js']){
 const page=await (await call(path,{cookie})).text();
 assert.doesNotMatch(page,/#coverage|University directory|const downloads=|role="dialog"/i);
}
for(const path of ['/admin/data','/admin/import','/admin/leads.xlsx']){
 assert.equal((await call(path,{cookie,'oai-authenticated-user-email':owner})).status,403);
 assert.equal((await call(path,{},undefined,'user@example.org')).status,403);
}
const admin=async(path,data)=>call('/admin/'+path,{},data||undefined,owner);
const page=await (await admin('import')).text();
assert.match(page,/University directory/);
for(const [,script] of page.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(script);
const directory=async()=> (await (await admin('data')).json()).directory;
const entries=await directory();
assert.ok(entries.length);
for(const {file} of entries.filter(e=>e.file)){
 assert.equal((await call(file,{},undefined,owner)).status,200);
 assert.equal((await call(file,{cookie})).status,403);
 assert.equal((await call(file.slice(6),{cookie})).status,404);
}
const name=entries[0].name;
assert.equal((await admin('directory',{name,label:'Private label'})).status,200);
assert.equal((await directory())[0].label,'Private label');
await admin('directory',{name,label:''});
assert.equal((await directory())[0].label,name);
const file=await admin('leads.xlsx');
assert.equal(file.status,200);
if(process.argv[2])writeFileSync(process.argv[2],new Uint8Array(await file.arrayBuffer()));
console.log('Passed',entries.length,'universities');
