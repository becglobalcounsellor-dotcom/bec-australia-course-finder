const stateNames={NT:'Northern Territory',VIC:'Victoria',WA:'Western Australia',QLD:'Queensland',NSW:'New South Wales',TAS:'Tasmania',SA:'South Australia',ACT:'Australian Capital Territory'};
const shortNames=['Adelaide University','CDU','CSU','Curtin','Deakin','Federation','JCU','Murdoch','QUT','SCU','Swinburne','Notre Dame','UQ','UWA','UC','UTAS','UOW','VU','WSU'];
const abbreviations=new Map(partners.map((name,index)=>[name,shortNames[index]]));
function interpret(question){
 let query=question.toLowerCase();
 const universities=[],states=[];
 function consume(term){const pattern=new RegExp('\\b'+term+'\\b','ig');if(!pattern.test(query))return false;query=query.replace(pattern,' ');return true;}
 for(const [name,abbr] of abbreviations)if(consume(name)||consume(abbr))universities.push(name);
 for(const [abbr,name] of Object.entries(stateNames))if(consume(abbr)||consume(name))states.push(abbr);
 const level=/\bmaster/i.test(query)?'Master':/\bbachelor/i.test(query)?'Bachelor':'';
 const words=query.replace(/['’]s\b/g,'').split(/[^a-z0-9]+/).filter(w=>w&&!/^(i|we|me|any|are|there|do|you|have|which|what|is|a|an|the|all|can|would|like|need|want|please|find|give|show|courses?|programs?|degrees?|links?|studies|to|study|of|for|at|and|or|in|from|masters?|bachelors?)$/.test(w));
 return {states,universities,level,words};
}
function answerQuestion(question){
 const {states,universities,level,words}=interpret(question);
 const grouped=new Map(states.map(s=>[s,new Map()]));
 for(const {row:r,values} of indices){
  if(states.length&&!states.includes(r[2])||universities.length&&!universities.includes(r[1])||level&&level!==degree(r))continue;
  const haystack=[r[0],speciality(r),...values[5]].join(' ').toLowerCase();
  if(!words.every(w=>haystack.includes(w)))continue;
  if(!grouped.has(r[2]))grouped.set(r[2],new Map());
  grouped.get(r[2]).set([r[1],r[0],r[10]].join('|'),r);
 }
 return grouped;
}
if ($('ask-form')) $('ask-form').onsubmit=event=>{
 event.preventDefault();const answer=$('answer');answer.replaceChildren();
 for(const [state,matches] of answerQuestion($('ask').value)){
 const h=document.createElement('h3');h.textContent=(stateNames[state]||state)+' · '+matches.size;answer.append(h);
 if(!matches.size){answer.append('No matches in the catalogue.');continue;}
 const list=document.createElement('ul');answer.append(list);
 for(const r of matches.values()){const li=document.createElement('li'),link=document.createElement('a');link.href=r[10];link.target='_blank';link.rel='noopener noreferrer';link.textContent=r[10];li.append((abbreviations.get(r[1])||r[1])+'- '+r[0],document.createElement('br'));if(sourceLabel(r[10]).includes('PDF'))li.append('University guide · ');li.append(link);list.append(li);}
 }
 if(!answer.childElementCount)answer.textContent='No matching courses in the catalogue. Try another subject or state.';
};
if ($('cards')) $('cards').addEventListener('click',async event=>{
 const button=event.target.closest('[data-copy]');if(!button)return;
 const url=visibleGroups[Number(button.dataset.copy)].row[10];
 try{await navigator.clipboard.writeText(url);button.textContent='Link copied';}catch{window.prompt('Copy the university link',url);}
});
