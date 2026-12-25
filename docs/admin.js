'use strict';
const studio='https://boltz-league-studio.jpiyady.chatgpt.site';
const $=id=>document.getElementById(id);
const sections={
 'Teams & squads':'Manage players, club profiles, artwork and kits.',
 'Fixtures':'Set rounds, kickoff times, venues and broadcast links.',
 'Live matches':'Arrange jerseys, record events and publish scores.',
 'Tournaments':'Start a competition and download previous records.',
 'Homepage':'Edit campaign headlines, descriptions and images.',
 'Appearance':'Change site branding and homepage sections.',
 'Navigation':'Rename the public navigation links.',
 'Database control':'Publish drafts, reload records and manage season data.'
};
let popup,port,selected='Teams & squads',connected=false;
const pending=new Map();
function report(text){$('status').textContent=text}
let lastRevision=-1;
function metrics(s,revision){
 if(!s?.clubs||!Array.isArray(s.matches)||!Number.isInteger(revision))throw Error('Invalid publication');
 if(revision<lastRevision)return;
 lastRevision=revision;
 const name=s.tournament?.name;
 $('competition').textContent=!name||/^season 6\.?$/i.test(name)?'Season 26':name;
 $('clubs').textContent=Object.keys(s.clubs).length;
 $('fixtures').textContent=s.matches.length;
 for(const [id,status] of [['live','live'],['scheduled','scheduled'],['finished','completed']]){
   $(id).textContent=s.matches.filter(m=>m.status===status).length;
 }
 $('feed').textContent='Published revision '+revision+' · Checked '+new Date().toLocaleTimeString('en-GB');
}
async function refreshMetrics(){
 if($('refresh').disabled||document.hidden)return;
 $('refresh').disabled=true;
 try{
  const res=await fetch('https://boltz-league-matchday.jpiyady.chatgpt.site/api/league?at='+Date.now(),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(14000)});
  if(!res.ok)throw Error();
  const publication=await res.json();
  metrics(publication.state,publication.revision);
 }catch{
  $('feed').textContent=lastRevision<0?'Programme unavailable. Select Refresh to try again.':'Connection lost. Showing the last published figures available.';
 }finally{$('refresh').disabled=false}
}
$('refresh').onclick=refreshMetrics;
refreshMetrics();
setInterval(refreshMetrics,30000);
document.addEventListener('visibilitychange',refreshMetrics);
const icons=[
 'M16 20v-2a5 5 0 0 0-5-5H8a5 5 0 0 0-5 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm4-4q6 4 0 8m1 3q4 0 4 6',
 'M3 5h18v16H3ZM3 10h18M7 3v4m10-4v4M8 15h8',
 'M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM8 7a6 6 0 0 0 0 10m8 0a6 6 0 0 0 0-10M5 4a10 10 0 0 0 0 16m14 0a10 10 0 0 0 0-16',
 'M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2q0 6 5 6M18 5h4q0 6-5 6m-5 3v5m-4 2h8m-6 0 2-3 2 3',
 'M3 11 12 3 21 11v10h-6v-7H9v7H3Z',
 'M3 5h18v14H3ZM3 15l5-4 5 4 3-3 5 4m-7-8h1',
 'M3 5h18M3 12h12M3 19h8',
 'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0Zm0 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0'
];
function disconnected(){
 connected=false;port?.close();port=null;
 for(const call of pending.values()){clearTimeout(call.timer);call.reject(Error('Connection closed. Check published records before retrying.'))}
 pending.clear();
 $('connect').textContent='Reconnect owner account';
 report('Owner window closed. Reconnect to continue editing.');
}
function connect(){
 if(connected&&popup?.closed)disconnected();
 if(connected){openEditor();return}
 popup=window.open(studio+'/connect','boltzOwner','popup,width=650,height=650');
 report(popup?'Approve the connection in the owner window, then return here.':'Your browser blocked the owner window. Use the secure editor link below.');popup?.focus();
}
function openEditor(){
 const frame=$('desk');
 if(frame.contentWindow?.boltzOpenSection){
  frame.contentWindow.boltzOpenSection(selected);
  $('editor').scrollIntoView();return;
 }
 $('editor').hidden=false;frame.src='desk/index.html?v=30.0&embedded=1&tool='+encodeURIComponent(selected);$('editor').scrollIntoView();
}
$('connect').onclick=connect;
for(const [title,detail] of Object.entries(sections)){
 const a=document.createElement('a'),h=document.createElement('h3'),p=document.createElement('p');a.className='tile';a.href=studio+'/?tool='+encodeURIComponent(title);h.textContent=title;p.textContent=detail;const symbol=document.createElement('span');
 symbol.className='symbol';
 symbol.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><path d="'+icons[$('tools').children.length]+'"/></svg>';
 a.append(symbol,h,p);$('tools').append(a);
 a.onclick=e=>{if(e.ctrlKey||e.metaKey)return;e.preventDefault();selected=title;for(const tile of $('tools').children)tile.classList.toggle('isSelected',tile===a);$('fallback').href=a.href;connect()};
}
window.boltzRefFetch=(path,opts={})=>new Promise((resolve,reject)=>{
 if(!connected||!port||popup?.closed){reject(Error('Reconnect your owner account to publish.'));return}
 const id=crypto.randomUUID(),timer=setTimeout(()=>{pending.delete(id);reject(Error('Connection timed out. Reload the published records before retrying.'))},45000);
 pending.set(id,{resolve,reject,timer});port.postMessage({id,path,method:opts.method||'GET',body:opts.body});
});
window.boltzRefReady=async()=>{const r=await window.boltzRefFetch('api/state');if(!r.ok)throw Error('Owner sign-in required.');const data=await r.json();metrics(data.state,data.revision);return {...data,role:'owner'}};
window.addEventListener('message',e=>{
 if(e.origin===location.origin&&e.source===$('desk').contentWindow){
  if(e.data?.type==='boltz-ref-height'&&Number.isFinite(e.data.height))$('desk').style.height=Math.max(450,Math.ceil(e.data.height)+12)+'px';
  if(e.data?.type==='boltz-ref-published')window.boltzRefReady().catch(error=>report(error.message));
  return;
 }
 if(e.origin!==studio||e.source!==popup||e.data?.type!=='boltz-owner-connected'||!e.ports[0])return;
 port?.close();port=e.ports[0];connected=true;
 port.onmessage=({data})=>{const call=pending.get(data?.id);if(!call)return;pending.delete(data.id);clearTimeout(call.timer);call.resolve(new Response([204,205,304].includes(data.status)?null:data.text,{status:data.status}))};
 $('connect').textContent='Open editor';report('Owner account connected. Keep the authorisation window open while editing.');openEditor();
});
setInterval(()=>{if(connected&&popup?.closed)disconnected()},1000);
