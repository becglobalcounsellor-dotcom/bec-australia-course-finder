const chatStates={NT:'Northern Territory',VIC:'Victoria',WA:'Western Australia',QLD:'Queensland',NSW:'New South Wales',TAS:'Tasmania',SA:'South Australia',ACT:'Australian Capital Territory'};
const chatShortNames=['Adelaide University','CDU','CSU','Curtin','Deakin','Federation','JCU','Murdoch','QUT','SCU','Swinburne','Notre Dame','UQ','UWA','UC','UTAS','UOW','VU','WSU'];
const chatAbbreviations=new Map(partners.map((name,index)=>[name,chatShortNames[index]||name]));
let chatMessages=[];
const history=$('conversation'),form=$('ask-form'),input=$('ask');
function bubble(text,kind){const p=document.createElement('p');p.className='chat-message chat-'+kind;p.textContent=text;history.append(p);return p;}
function searchCourses(intent){
 const subject=intent.subject.toLowerCase().trim();
 const expansions={construction:/architect|civil|construction|building|urban|planning|property|quantity survey|surveying|infrastructure|bim|built environment/i,'information technology':/information technolog|comput|software|cyber|information system/i};
 const pattern=expansions[subject];const terms=subject.split(/[^a-z0-9]+/).filter(x=>x.length>1&&!['of','and','the','in','course','courses'].includes(x));
 const uni=intent.university.toLowerCase().trim();const grouped=new Map();
 for(const {row:r,values} of indices){
  if(intent.states.length&&!intent.states.includes(r[2])||intent.level&&degree(r)!==intent.level)continue;
  if(uni&&!r[1].toLowerCase().includes(uni)&&!(chatAbbreviations.get(r[1])||'').toLowerCase().includes(uni))continue;
  const hay=[r[0],speciality(r),...values[5]].join(' ').toLowerCase();
  if(pattern?!pattern.test(hay):!terms.every(t=>hay.includes(t)))continue;
  const key=[r[1],r[0],r[10]].join('|');if(!grouped.has(key))grouped.set(key,r);
 }
 return [...grouped.values()];
}
function renderResults(intent){
 if(!intent.subject&&!intent.university&&!intent.states.length&&!intent.level)return;
 const matches=searchCourses(intent), section=document.createElement('div');section.className='chat-results';
 const heading=document.createElement('p');heading.textContent=matches.length?`${matches.length} matching course links in the catalogue${matches.length>40?' (showing the first 40)':''}:`:'No matching courses found in the current catalogue. Try another subject or location.';section.append(heading);
 const list=document.createElement('ul');
 for(const r of matches.slice(0,40)){try{const url=new URL(r[10]);if(url.protocol!=='https:')continue;const li=document.createElement('li'),link=document.createElement('a');li.append(`${chatAbbreviations.get(r[1])||r[1]} – ${r[0]} (${chatStates[r[2]]||r[2]})`,document.createElement('br'));link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent='University course page';li.append(link);list.append(li);}catch{}}
 section.append(list);history.append(section);
}
form.addEventListener('submit',async event=>{
 event.preventDefault();const q=input.value.trim();if(!q)return;input.value='';bubble(q,'user');const button=form.querySelector('button');button.disabled=true;const pending=bubble('Thinking…','assistant');
 chatMessages.push({role:'user',content:q});chatMessages=chatMessages.slice(-9);
 try{const response=await fetch('/api/course-assistant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:chatMessages})});const data=await response.json();if(!response.ok)throw Error(data.error||'The assistant is unavailable.');
 const context=JSON.stringify({subject:data.subject,states:data.states,level:data.level,university:data.university});
 chatMessages.push({role:'assistant',content:context});pending.textContent=data.reply||'Here are the closest matches from the catalogue.';renderResults(data);
 }catch(err){pending.textContent=err.message||'The assistant is temporarily unavailable. Please use course search.';chatMessages.pop();}
 finally{button.disabled=false;input.focus();history.scrollTop=history.scrollHeight;}
});
$('clear-chat').addEventListener('click',()=>{chatMessages=[];history.replaceChildren();bubble('Hello! What would you like to study?','assistant');input.focus();});
