// Shuffle once per page visit; filtering and sorting remain stable until reload.
const randomIndices = [...indices];
for(let i=randomIndices.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[randomIndices[i],randomIndices[j]]=[randomIndices[j],randomIndices[i]];}
const counts = new Map();
for (const row of rows) counts.set(row[1],(counts.get(row[1]) || 0)+1);
const selects = fieldDefinitions.map((field,index)=>{
  const group = document.createElement('div');
  group.className = 'filter-group';
  const label = document.createElement('label');
  const select = document.createElement('select');
  select.id = 'filter-'+field.key;
  label.htmlFor = select.id;
  label.textContent = field.label;
  select.add(new Option(field.any,''));
  const options = field.options || [...new Set(indices.flatMap(item=>item.values[index]))].sort();
  for (const value of options) select.add(new Option(termLabels[value] || value,value));
  group.append(label,select);
  $('controls').append(group);
  return select;
});

let saved = new Set();
try {saved = new Set(JSON.parse(localStorage.getItem('bec-shortlist-2027') || '[]'));} catch {}
// Preserve an existing bookmark when its imported course has a new source URL.
const currentKeys = new Set(indices.map(item=>item.key));
for (const key of [...saved]) {
  if (typeof key!=='string' || currentKeys.has(key)) continue;
  const [name,university,campus,cricos] = key.split('|');
  const matches = indices.filter(({row})=>
    row[1]===university && (row[0]===name || (cricos && row[9]===cricos)) &&
    (row[3]===campus || (university==='Swinburne University of Technology' && campus==='Hawthorn' && row[3]==='Melbourne'))
  );
  if (matches.length===1) {saved.delete(key);saved.add(matches[0].key);}
}
let visible = [];
let visibleGroups = [];
let limit = 24;
// Group only records with the same course details and location classification.
function groupCampuses(items){
  const groups=new Map();
  for(const item of items){
    const r=item.row, location=item.values[2][0];
    const key=JSON.stringify([r[0],r[1],location,...r.slice(4)]);
    if(!groups.has(key)) groups.set(key,{...item,members:[]});
    groups.get(key).members.push(item);
  }
  return [...groups.values()];
}
function campusDetails(group){
  const campuses=[...new Set(group.members.map(({row})=>row[3]).filter(Boolean))];
  if(campuses.length<=3)return detail(campuses.length===1?'Campus':'Campuses',campuses.join(', '));
  return '<div><dt>Campuses</dt><dd><details class="campus-list"><summary>Multi campus ('+campuses.length+')</summary><span>'+campuses.map(esc).join(', ')+'</span></details></dd></div>';
}

function restoreSearch(){
  const params = new URLSearchParams(location.search);
  $('q').value = params.get('q') || '';
  selects.forEach((select,i)=>{select.value=params.get(fieldDefinitions[i].key) || '';});
  $('budget').value = params.get('budget') || '';
  $('sort').value = params.get('sort') || 'relevance';
  if (!$('sort').value) $('sort').value='relevance';
}
function updateAddress(){
  const url = new URL(location.href);
  const values = {q:$('q').value.trim(),budget:$('budget').value,sort:$('sort').value==='relevance'?'':$('sort').value};
  selects.forEach((select,i)=>{values[fieldDefinitions[i].key]=select.value;});
  for (const [key,value] of Object.entries(values)){
    if (value) url.searchParams.set(key,value); else url.searchParams.delete(key);
  }
  if(url.href!==location.href) history.replaceState(null,'',url);
}
function clearFilters(){
  selects.forEach(select=>select.value='');
  $('saved').checked=false;
  $('sort').value='relevance';
  $('q').value='';
  $('budget').value='';
}
function compare(left,right){
  const mode=$('sort').value;
  if (mode==='name') return left.row[0].localeCompare(right.row[0]);
  if (mode==='fee-asc' || mode==='fee-desc'){
    if (!left.row[5]) return right.row[5]?1:0;
    if (!right.row[5]) return -1;
    return (left.row[5]-right.row[5])*(mode==='fee-asc'?1:-1);
  }
  return 0;
}
function detail(label,value){return '<div><dt>'+esc(label)+'</dt><dd>'+esc(value || 'Not found')+'</dd></div>';}
// Compact presentation only: retain the source values for search, exports and links.
function compactEnglish(value){
  const text=String(value||'');
  const parts=text.split(/\s*;\s*/);
  if(parts.length!==5) return value;
  const scores=new Map();
  for(const part of parts){
    const match=part.match(/^IELTS\s+(Overall|Reading|Listening|Speaking|Writing)\s*:?\s*(\d(?:\.\d)?)$/i);
    if(!match) return value;
    scores.set(match[1].toLowerCase(),match[2]);
  }
  if(scores.size!==5 || new Set(scores.values()).size!==1) return value;
  return 'IELTS: '+scores.get('overall')+' overall and in each band';
}
function displayCourseName(name){
  const text=String(name||'');
  if(/^Master of Philosophy\s*\(/i.test(text) && (text.match(/,/g)||[]).length>=3)
    return 'Master of Philosophy (Specialisations)';
  return text.replace(/\s+specialis(?:ing|ing|zing)\s+in\s+(.+)$/i,' ($1)');
}
function specialisationDetails(value){
  const text=String(value||'').trim();
  if(!text) return '';
  const list=text.split(/\s*·\s*/).filter(Boolean);
  if(list.length<=2) return detail('Specialisations',text);
  return '<div><dt>Specialisations</dt><dd><details class="campus-list"><summary>'+esc(list.slice(0,2).join(' · '))+' &amp; more</summary><span>'+esc(text)+'</span></details></dd></div>';
}
function philosophyDetails(name){
  const match=String(name||'').match(/^Master of Philosophy\s*\((.+)\)$/i);
  if(!match || (match[1].match(/,/g)||[]).length<3) return '';
  return '<div><dt>Specialisations</dt><dd><details class="campus-list"><summary>View specialisations</summary><span>'+esc(match[1])+'</span></details></dd></div>';
}
function card(item,index){
  const r=item.row, loc=item.values[2][0], marked=item.members.some(member=>saved.has(member.key));
  const fee=r[5]?'AUD '+amounts.format(r[5])+(r[6]?' / '+r[6]:''):'Not found';
  const source='<a href="'+esc(r[10])+'" target="_blank" rel="noopener noreferrer">'+sourceLabel(r[10])+'</a>';
  const feeSource=r[11] && r[11]!==r[10] && r[5]?'<a href="'+esc(r[11])+'" target="_blank" rel="noopener noreferrer">Fee source</a>':'';
  const titleLink='<a href="'+esc(r[10])+'" target="_blank" rel="noopener noreferrer">'+esc(displayCourseName(r[0]))+'</a>';
  const mark='<button class="bookmark" type="button" data-save="'+index+'" aria-pressed="'+marked+'" aria-label="'+esc((marked?'Remove from shortlist: ':'Shortlist: ')+r[0]+' at '+r[3])+'">'+(marked?'★':'☆')+'</button>';
  const requirement=courseRequirement(r);
  const states=[...new Set(item.members.map(member=>member.row[2]))].join(' / ');
  const tags=[states,loc,...item.values[5].slice(0,1)].map(x=>'<span class="tag'+(x==='Regional'?' regional':'')+'">'+esc(x)+'</span>').join('')+(requirement?'<span class="tag special-requirements">● Special requirements</span>':'');
  return '<article class="card"><div class="card-top"><span>'+esc(r[1])+'</span>'+mark+'</div><h3>'+titleLink+'</h3><div class="tags">'+tags+'</div><dl>'+
    campusDetails(item)+detail('Intake',r[4])+detail('Duration',r[8])+detail('Tuition',fee)+detail('English requirement',compactEnglish(r[7]))+detail('CRICOS',r[9])+
    (philosophyDetails(r[0]) || specialisationDetails(speciality(r)))+'</dl>'+(requirement?'<div class="requirement-note"><strong>Additional entry requirements</strong><p>'+esc(requirement.requirement)+'</p><a href="'+esc(requirement.source_url)+'" target="_blank" rel="noopener noreferrer">Check university requirements</a><small>'+esc(requirement.note)+'</small></div>':'<p class="requirement-unreviewed">Additional requirements: not yet reviewed. Check the university course page.</p>')+'<div class="card-bottom">'+source+feeSource+'<button type="button" class="copy-url" data-copy="'+index+'">Copy '+(sourceLabel(r[10]).includes('PDF')?'guide':'course')+' link</button></div></article>';
}
function render(){
  const words=$('q').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const budget=Number($('budget').value)||0;
  visible=randomIndices.filter(item=>words.every(word=>item.search.includes(word)) &&
    selects.every((select,i)=>!select.value||item.values[i].includes(select.value)) &&
    (!budget||(item.row[5]>0 && item.row[5]<=budget)) &&
    (!$('saved').checked||saved.has(item.key)));
  if ($('sort').value!=='relevance') visible.sort(compare);
  visibleGroups=groupCampuses(visible);
  $('count').textContent=amounts.format(visibleGroups.length)+(visibleGroups.length===1?' course':' courses')+' · '+amounts.format(visible.length)+(visible.length===1?' campus listing':' campus listings');
  $('chips').replaceChildren();
  const addChip=(label,clear)=>{
    const button=document.createElement('button');
    button.type='button';button.className='chip';button.textContent=label+' ×';
    button.setAttribute('aria-label','Remove '+label);
    button.onclick=()=>{clear();refresh();};$('chips').append(button);
  };
  selects.forEach(select=>{if(select.value) addChip(select.value,()=>{select.value='';});});
  if (words.length) addChip($('q').value,()=>{$('q').value='';});
  if (budget) addChip('AUD '+amounts.format(budget),()=>{$('budget').value='';});
  if ($('saved').checked) addChip('Shortlist',()=>{$('saved').checked=false;});
  $('chips').hidden=!$('chips').childElementCount;
  $('cards').innerHTML=visibleGroups.slice(0,limit).map(card).join('') || '<div class="empty"><h3>No matching courses</h3><p>Try a broader search or clear your filters.</p><button id="empty-clear">Clear filters</button></div>';
  if($('empty-clear')) $('empty-clear').onclick=()=>{clearFilters();refresh();};
  $('more').hidden=visibleGroups.length<=limit;
  $('export').disabled=!visible.length;
}
function refresh(){limit=24;render();updateAddress();}
function browseUniversity(name){
  clearFilters();
  selects[0].value=name;
  refresh();
  // Jump directly to results rather than animating a long scroll from the directory.
  const target = document.getElementById('finder');
  const address = new URL(location.href);
  address.hash = 'finder';
  history.replaceState(null, '', address);
  target.scrollIntoView({behavior:'instant',block:'start'});
  $('q').focus({preventScroll:true});
}
function uniLink(university,label){
  const link=document.createElement('a');
  const params=new URLSearchParams({university});
  link.href='?'+params.toString()+'#finder';
  link.textContent=label;
  link.addEventListener('click',event=>{
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); browseUniversity(university);
  });
  return link;
}
const files=new Map(downloads);
for(const name of partners){
  if(!counts.has(name)) continue;
  const box=document.createElement('div');box.className='coverage-item';
  const link=uniLink(name,name);
  const detail=document.createElement('div');detail.className='directory-meta';
  const count=counts.get(name)||0;
  detail.textContent=amounts.format(count)+(count===1?' listing':' listings');
  if(files.has(name)){
    const file=document.createElement('a');file.href=files.get(name);file.download='';
    file.textContent='Download CSV';file.setAttribute('aria-label','Download '+name+' CSV');detail.append(file);
  }
  box.append(link,detail);$('coverage-grid').append(box);
}
$('hero-unis').textContent=counts.size;
$('cards').addEventListener('click',event=>{
  const button=event.target.closest('[data-save]');
  if (!button) return;
  const item=visibleGroups[Number(button.dataset.save)];
  const alreadySaved=item.members.some(member=>saved.has(member.key));
  for(const member of item.members) { if(alreadySaved)saved.delete(member.key); else saved.add(member.key); }
  try{localStorage.setItem('bec-shortlist-2027',JSON.stringify([...saved]));}catch{}
  if ($('saved').checked) render();
  else {
    const marked=item.members.some(member=>saved.has(member.key));
    button.textContent=marked?'★':'☆';
    button.setAttribute('aria-pressed',marked);
    button.setAttribute('aria-label',(marked?'Remove from shortlist: ':'Shortlist: ')+item.row[0]+' at '+item.row[3]);
  }
});
$('more').onclick=()=>{limit+=24;render();};
$('reset').onclick=()=>{clearFilters();refresh();};
$('mobile-filters').onclick=()=>{
  const open=$('filters').classList.toggle('open');
  $('mobile-filters').setAttribute('aria-expanded',String(open));
};
document.querySelectorAll('[data-query]').forEach(button=>button.onclick=()=>{
  $('q').value=button.dataset.query;refresh();$('q').focus();
});
for(const control of [$('saved'),$('sort'),...selects]) control.addEventListener('change',refresh);
for(const control of [$('q'),$('budget')]) control.addEventListener('input',refresh);
window.addEventListener('popstate',()=>{restoreSearch();limit=24;render();});
$('export').onclick=()=>{
  const heading=['course_name','university','state','campus','intakes','international_tuition_aud','fee_period','english_requirement','duration','cricos_code','level','course_url','fee_source_url'];
  heading.push('additional_requirements','requirements_source_url','requirements_review_note');
  const data=[heading,...visible.map(({row:r})=>{const req=courseRequirement(r);return [...r.slice(0,5),r[5]||'Not found',...r.slice(6,10),degree(r),...r.slice(10,12),req?.requirement||'Not yet reviewed',req?.source_url||'Not found',req?.note||'Not yet reviewed'];})];
  const csv=data.map(row=>row.map(value=>'"'+String(value||'Not found').replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='BEC_Global_2027_Course_Finder_Results.csv';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
restoreSearch();
render();

// Warm a university connection only when a visitor shows interest in its link.
const warmedCourseOrigins = new Set();
function warmCourseOrigin(event){
  const link = event.target.closest('#cards a[href]');
  if (!link || warmedCourseOrigins.size >= 6) return;
  let url;
  try { url = new URL(link.href); } catch { return; }
  if (url.protocol !== 'https:' || url.origin === location.origin || warmedCourseOrigins.has(url.origin)) return;
  warmedCourseOrigins.add(url.origin);
  const hint = document.createElement('link');
  hint.rel = 'preconnect'; hint.href = url.origin; hint.crossOrigin = 'anonymous';
  document.head.append(hint);
}
$('cards').addEventListener('pointerover',warmCourseOrigin,{passive:true});
$('cards').addEventListener('pointerdown',warmCourseOrigin,{passive:true});
$('cards').addEventListener('focusin',warmCourseOrigin);

let creditSequence='';
document.addEventListener('keydown',event=>{
 if(event.ctrlKey||event.metaKey||event.altKey||event.key.length!==1||/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)||event.target.isContentEditable)return;
 creditSequence=(creditSequence+event.key.toLowerCase()).slice(-7);
 if(creditSequence==='rohithr'){
  creditSequence='';
  const message=document.createElement('div');message.className='developer-credit';message.textContent='Developed by Rohith R';message.setAttribute('role','status');document.body.append(message);
  setTimeout(()=>message.remove(),5000);
 }
});
