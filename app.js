const KEY='resonance_v1';
let state=load();
let statusFilter='All';
const $=id=>document.getElementById(id);
const today=()=>new Date().toISOString().slice(0,10);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

function load(){try{return JSON.parse(localStorage.getItem(KEY))||{people:[],interactions:[],theme:'light'}}catch{return{people:[],interactions:[],theme:'light'}}}
function save(){localStorage.setItem(KEY,JSON.stringify(state))}
document.addEventListener('DOMContentLoaded',()=>{
document.documentElement.dataset.theme=state.theme||'light';
$('interactionDate').value=today();
bind();renderAll();registerSW();
});

function bind(){
document.querySelectorAll('.tab').forEach(btn=>btn.onclick=()=>{
document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));
document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
btn.classList.add('active');$(btn.dataset.tab).classList.add('active');renderAll();
});
document.querySelectorAll('.filter').forEach(btn=>btn.onclick=()=>{
document.querySelectorAll('.filter').forEach(b=>b.classList.remove('active'));
btn.classList.add('active');statusFilter=btn.dataset.status;renderPeople();
});
$('themeBtn').onclick=()=>{state.theme=state.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=state.theme;save()};
$('quickAddPersonBtn').onclick=quickAddPerson;
$('savePersonBtn').onclick=savePerson;
$('saveInteractionBtn').onclick=saveInteraction;
$('peopleSearch').oninput=renderPeople;
$('timelineSearch').oninput=renderTimeline;
$('exportBtn').onclick=exportData;
$('importFile').onchange=importData;
$('resetBtn').onclick=()=>{if(confirm('Reset all Resonance data on this device?')){state.people=[];state.interactions=[];save();renderAll()}};
}

function quickAddPerson(){
const name=$('quickName').value.trim(); if(!name)return;
let p=findPersonByName(name);
if(!p){p={id:uid(),name,city:'',context:'',alignment:3,authenticity:3,tags:'',createdAt:new Date().toISOString()};state.people.unshift(p)}
p.status=$('quickStatus').value;p.energy=$('quickEnergy').value;p.updatedAt=new Date().toISOString();
$('quickName').value='';save();renderAll();
}

function savePerson(){
const name=$('personName').value.trim(); if(!name)return;
let p=findPersonByName(name);
if(!p){p={id:uid(),createdAt:new Date().toISOString()};state.people.unshift(p)}
Object.assign(p,{name,city:$('city').value.trim(),context:$('context').value.trim(),status:$('status').value,energy:$('energyEffect').value,alignment:Number($('alignment').value),authenticity:Number($('authenticity').value),tags:$('tags').value.trim(),updatedAt:new Date().toISOString()});
['personName','city','context','tags'].forEach(id=>$(id).value='');$('status').value='Potential';$('energyEffect').value='Neutral';$('alignment').value=3;$('authenticity').value=3;
save();renderAll();
}

function saveInteraction(){
const personId=$('interactionPerson').value; if(!personId)return;
const p=state.people.find(x=>x.id===personId); if(!p)return;
const date=$('interactionDate').value||today();
state.interactions.unshift({id:uid(),personId,personName:p.name,date,type:$('interactionType').value,energy:$('interactionEnergy').value,quality:$('communicationQuality').value,note:$('interactionNote').value.trim(),createdAt:new Date().toISOString()});
p.lastInteraction=date;p.energy=$('interactionEnergy').value;p.updatedAt=new Date().toISOString();
$('interactionNote').value='';$('interactionDate').value=today();save();renderAll();
}
function findPersonByName(name){return state.people.find(p=>p.name.toLowerCase()===name.toLowerCase())}

function renderAll(){renderStats();renderPersonSelect();renderActiveConnections();renderRecentSignals();renderPeople();renderTimeline();renderInsights()}
function renderStats(){
$('personCount').textContent=state.people.length;
$('activeCount').textContent=state.people.filter(p=>['Active','Romantic','Reconnected','Curious','Potential'].includes(p.status)).length;
const cutoff=Date.now()-7*86400000;
$('weekInteractions').textContent=state.interactions.filter(i=>new Date(i.date).getTime()>=cutoff).length;
}
function renderPersonSelect(){$('interactionPerson').innerHTML=state.people.length?state.people.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join(''):`<option value="">Add a person first</option>`}
function renderActiveConnections(){
const list=state.people.filter(p=>!['Closed','Dormant'].includes(p.status)).slice(0,8);
$('activeConnections').innerHTML=list.map(personCard).join('')||`<div class="empty">No active connections yet.</div>`;
}
function renderRecentSignals(){$('recentSignals').innerHTML=state.interactions.slice(0,5).map(interactionCard).join('')||`<div class="empty">No signals logged yet.</div>`}
function renderPeople(){
const q=($('peopleSearch')?.value||'').toLowerCase();
const people=state.people.filter(p=>{const text=[p.name,p.city,p.context,p.status,p.energy,p.tags].join(' ').toLowerCase();return(statusFilter==='All'||p.status===statusFilter)&&(!q||text.includes(q))});
$('peopleList').innerHTML=people.map(personCard).join('')||`<div class="empty">No matching people.</div>`;
}
function personCard(p){
const tags=(p.tags||'').split(',').map(t=>t.trim()).filter(Boolean).slice(0,5);
return `<div class="item"><h3>${esc(p.name)}</h3><p class="muted">${esc(p.city||'No place added')}</p>${p.context?`<p>${esc(p.context)}</p>`:''}<div class="meta"><span class="pill">${esc(p.status||'Potential')}</span><span class="pill alt">${esc(p.energy||'Neutral')}</span><span class="pill">Resonance ${esc(p.alignment??3)}/5</span><span class="pill">Authenticity ${esc(p.authenticity??3)}/5</span>${p.lastInteraction?`<span class="pill">Last ${esc(p.lastInteraction)}</span>`:''}</div>${tags.length?`<div class="meta">${tags.map(t=>`<span class="pill">${esc(t)}</span>`).join('')}</div>`:''}<div class="actions"><button onclick="editPerson('${p.id}')">Edit</button><button onclick="logForPerson('${p.id}')">Log Signal</button><button onclick="deletePerson('${p.id}')">Delete</button></div></div>`;
}
function interactionCard(i){
return `<div class="item"><h3>${esc(i.personName)} · ${esc(i.type)}</h3><p class="muted">${esc(i.date)} · ${esc(i.quality)} · ${esc(i.energy)}</p>${i.note?`<p>${esc(i.note)}</p>`:''}<div class="meta"><span class="pill">${esc(i.type)}</span><span class="pill alt">${esc(i.energy)}</span><span class="pill">${esc(i.quality)}</span></div><div class="actions"><button onclick="deleteInteraction('${i.id}')">Delete</button></div></div>`;
}
function renderTimeline(){
const q=($('timelineSearch')?.value||'').toLowerCase();
const list=state.interactions.filter(i=>!q||[i.personName,i.type,i.energy,i.quality,i.note].join(' ').toLowerCase().includes(q));
$('timelineList').innerHTML=list.map(interactionCard).join('')||`<div class="empty">No timeline entries yet.</div>`;
}
function renderInsights(){
$('highResCount').textContent=state.people.filter(p=>Number(p.alignment)>=4&&Number(p.authenticity)>=4).length;
$('needsReviewCount').textContent=state.people.filter(p=>['Mixed','Anxious','Depleted','Unseen'].includes(p.energy)).length;
$('energyPattern').innerHTML=countItems(state.people.map(p=>p.energy)).map(([k,v])=>`<div class="item"><h3>${esc(k)}</h3><p class="muted">${v} connection${v===1?'':'s'}</p></div>`).join('')||`<div class="empty">No energy pattern yet.</div>`;
$('statusPattern').innerHTML=countItems(state.people.map(p=>p.status)).map(([k,v])=>`<div class="item"><h3>${esc(k)}</h3><p class="muted">${v} connection${v===1?'':'s'}</p></div>`).join('')||`<div class="empty">No status pattern yet.</div>`;
}
function countItems(arr){const m={};arr.filter(Boolean).forEach(x=>m[x]=(m[x]||0)+1);return Object.entries(m).sort((a,b)=>b[1]-a[1])}
function editPerson(id){const p=state.people.find(x=>x.id===id);if(!p)return;$('personName').value=p.name||'';$('city').value=p.city||'';$('context').value=p.context||'';$('status').value=p.status||'Potential';$('energyEffect').value=p.energy||'Neutral';$('alignment').value=p.alignment||3;$('authenticity').value=p.authenticity||3;$('tags').value=p.tags||'';document.querySelector('[data-tab="log"]').click()}
function logForPerson(id){$('interactionPerson').value=id;document.querySelector('[data-tab="log"]').click()}
function deletePerson(id){const p=state.people.find(x=>x.id===id);if(!p)return;if(!confirm(`Delete ${p.name} and related interactions?`))return;state.people=state.people.filter(x=>x.id!==id);state.interactions=state.interactions.filter(i=>i.personId!==id);save();renderAll()}
function deleteInteraction(id){state.interactions=state.interactions.filter(i=>i.id!==id);save();renderAll()}
function exportData(){const blob=new Blob([JSON.stringify({app:'Resonance v1',exportedAt:new Date().toISOString(),state},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`resonance-${today()}.json`;a.click();URL.revokeObjectURL(a.href)}
function importData(e){const file=e.target.files?.[0];if(!file)return;const r=new FileReader();r.onload=()=>{try{const parsed=JSON.parse(r.result);state=parsed.state||parsed;if(!state.people)state.people=[];if(!state.interactions)state.interactions=[];if(!state.theme)state.theme='light';save();document.documentElement.dataset.theme=state.theme;renderAll()}catch{alert('Invalid JSON file.')}e.target.value=''};r.readAsText(file)}
function registerSW(){if('serviceWorker'in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}))}}
window.editPerson=editPerson;window.logForPerson=logForPerson;window.deletePerson=deletePerson;window.deleteInteraction=deleteInteraction;
