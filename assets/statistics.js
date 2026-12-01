const SUPABASE_URL='https://gbdtasehhuhdlpyvsxzj.supabase.co';
const SUPABASE_KEY='sb_publishable_CjjqswWEA-V_XlT5mGLuZQ_jKnKe_OG';
const $=s=>document.querySelector(s);
const people=['Achi','Maria','Christos'];
function chefScores(rows){
  const scores=people.map(name=>({name,count:rows.filter(r=>r.cooked_by===name).length})).sort((a,b)=>b.count-a.count||people.indexOf(a.name)-people.indexOf(b.name));
  let prev=null,place=0;
  scores.forEach((s,i)=>{if(s.count!==prev)place=i+1;prev=s.count;s.place=place});
  return scores;
}
function dishNickname(title){
  const rules=[
    [/kritharaki|yiouvetsi/i,'Kritharaki'],[/udon/i,'Udon'],[/mie.nudeln/i,'MieNudel'],[/fried rice|gebratener reis/i,'FriedRice'],
    [/burrito/i,'Burrito'],[/choriatiki|bauernsalat/i,'Bauernsalat'],[/moussaka/i,'Moussaka'],[/butter chicken/i,'ButterChicken'],
    [/tortellini/i,'Tortellini'],[/rigatoni/i,'Rigatoni'],[/spaghetti/i,'Spaghetti'],[/gnocchi/i,'Gnocchi'],
    [/schupfnudel/i,'Schupfnudel'],[/käse.?spätzle/i,'Käsespätzle'],[/spätzle/i,'Spätzle'],[/maultasche/i,'Maultaschen'],
    [/gyros/i,'Gyros'],[/souvlaki/i,'Souvlaki'],[/chili con carne/i,'ChiliConCarne'],[/chili sin carne/i,'ChiliSinCarne'],
    [/chop suey/i,'ChopSuey'],[/curry/i,'Curry'],[/waffel/i,'Waffel'],[/smashed potatoes/i,'SmashedPotatoes'],
    [/baked feta/i,'FetaPasta'],[/bolognese/i,'Bolo'],[/pasta|nudeln|nudelauflauf/i,'Pasta'],[/kartoffel/i,'Kartoffel'],
    [/reis/i,'Reis'],[/hähnchen|huhn/i,'Hähnchen'],[/hackfleisch/i,'Hackfleisch'],[/auflauf/i,'Auflauf'],[/salat/i,'Salat']
  ];
  const matched=rules.find(([re])=>re.test(title));
  if(matched)return matched[1];
  const words=String(title).normalize('NFC').match(/[\p{L}\p{N}]+/gu)||[];
  return words.filter(w=>!/^(mit|und|in|an|auf|der|die|das|nach|für|einfach|schnell|mit)$/i.test(w)).slice(0,2).map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join('').slice(0,26)||'Gerichte';
}
const dishJokes={
  Kritharaki:['KritharakiStattTherapie','KritharakiIstMeinKraftstoff','KritharakiImBlut'],
  Udon:['UdonKnowMe','UdonStattDone','UdonIstMeinSushi'],
  MieNudel:['MieMyselfAndI','MieNudelnMeineReligion','MieNudelNiemalsSatt'],
  FriedRice:['ReisReisBaby','FriedRiceAndChill','ReisIstHeiss'],
  Burrito:['BurritoBinIch','BurritoStattBeziehung','EingewickeltSeitGeburt'],
  Bauernsalat:['FetaStattDrama','SalatMitGriechischemPass','FetaIstMeinVater'],
  Moussaka:['MoussakaMatata','MoussakaStattMuckibude','MoussakaMeinSchicksal'],
  ButterChicken:['ButterBeiDieHähnchen','ButterChickenStattButterbrot','ChickenInButterGebadet'],
  Tortellini:['TortelliniUndTschüss','TortelliniStattTermin','TortelliniImDauereinsatz'],
  Rigatoni:['RigatoniMontana','RigatoniRomantik','RigatoniStattRealityTV'],
  Spaghetti:['Spaghettification','SpaghettiStattSmalltalk','SpaghettiImBlutkreislauf'],
  Gnocchi:['GnocchiGnocchiWerIstDa','GnocchiOhneGewissen','GnocchiToMyHeart'],
  Schupfnudel:['SchupfMichNicht','SchupfnudelStattHantel','SchupfnudelMitAnsage'],
  Käsespätzle:['SpätzleDichNichtAn','KäseIstMeinKompass','SpätzleStattSparplan'],
  Spätzle:['SpätzleDichNichtAn','SpätzleStattStress','SpätzleSindMeinSport'],
  Maultaschen:['HaltDieMaultasche','MaultaschenStattMaultrommel','MaultaschenMitMacht'],
  Gyros:['GyrosMitAlles','GyrosStattGym','GyroskopAußerKontrolle'],
  Souvlaki:['SouvlakiStattSmalltalk','SouvlakiIstMeinSpießgebiet','SouvlakiUndSeelenfrieden'],
  ChiliConCarne:['ChiliConChaos','ChiliConKater','ChiliConCarnegie'],
  ChiliSinCarne:['ChiliSinDrama','ChiliSinSchlaf','ChiliSinKontrolle'],
  ChopSuey:['ChopSueyUndTschüss','ChopSueyStattYoga','ChopSueyBisZumUmfallen'],
  Curry:['CurryOnMyWaywardSon','CurryStattKummer','CurryWurstWarGestern'],
  Waffel:['EinenAnDerWaffel','WaffelStattWaffen','WaffelMitAnsage'],
  SmashedPotatoes:['KartoffelnMitAggression','SmashedButNotDrunk','KartoffelKampfkunst'],
  FetaPasta:['FetaKomplettEskaliert','FetaStattFitness','FetaUndFertig'],
  Bolo:['BoloMitAlles','BoloStattBüro','BoloBisDerTopfGlüht'],
  Pasta:['HastaLaPasta','PastaStattProbleme','PastaLaVistaBaby'],
  Kartoffel:['KartoffelMitMigrationshintergrund','KartoffelStattKarriere','KartoffelKonfetti'],
  Reis:['ReisReisBaby','ReisStattRente','ReisMitReis'],
  Hähnchen:['HähnchenStattHanteln','ChickenOhneChill','HähnchenMitAnsage'],
  Hackfleisch:['HackTheSystem','HackStattHektik','HackfleischHochstapler'],
  Auflauf:['AuflaufStattAufstand','AuflaufAusVersehen','AuflaufAufLebenszeit'],
  Salat:['SalatStattSkandal','SalatIstAuchNurDeko','SalatMitCharakter']
};
function chefTag(name,rows,allTime){
  const own=rows.filter(r=>r.cooked_by===name);
  if(!own.length)return {tag:allTime?'#HerdNochOriginalverpackt':'#KochlöffelImZeugenprogramm',detail:'Noch keine gekochten Gerichte'};
  const ranked=rank(own);
  const known=ranked.filter(r=>recipes.has(r.id));
  if(!known.length)return {tag:'#GeheimrezeptDesJahrhunderts',detail:'Keine Rezeptnamen verfügbar'};
  const top=known[0], tied=known.filter(r=>r.count===top.count);
  const dish=dishNickname(top.title);
  const variants=dishJokes[dish]||[dish+'StattTherapie',dish+'MitAnsage',dish+'BisDerTopfGlüht'];
  const variant=top.count>=5?2:allTime||top.count>=2?1:0;
  let joke=variants[variant];
  if(tied.length>1&&top.count===1&&allTime)joke=variants[0];
  return {tag:'#'+joke,detail:(tied.length>1?'Geteilter Favorit: ':'')+top.title+' · '+top.count+'×'};
}
function chefTags(name,period,month){
  const tag=(label,value)=>'<span class="chef-tag" title="'+esc(value.detail)+'"><span class="chef-tag-label">'+esc(label)+'</span> '+esc(value.tag)+'<small class="chef-tag-label">'+esc(value.detail)+'</small></span>';
  return (month==='all'?'':tag(monthLabel(month),chefTag(name,period,false)))+tag('All-Time',chefTag(name,cooks,true));
}
let cooks=[], recipes=new Map();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const monthOf=d=>{const x=new Date(d);if(!d||!Number.isFinite(x.getTime()))return '';return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit'}).format(x)};
const monthLabel=m=>new Intl.DateTimeFormat('de-DE',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'-01T12:00:00Z'));
async function readAll(path,order){
  const out=[]; for(let offset=0;;offset+=500){
    const res=await fetch(SUPABASE_URL+'/rest/v1/'+path+'&order='+order+'&limit=500&offset='+offset,{headers:{apikey:SUPABASE_KEY}});
    if(!res.ok)throw Error('HTTP '+res.status);
    const rows=await res.json(); if(!Array.isArray(rows))throw Error('Ungültige Antwort');
    out.push(...rows);if(rows.length<500)return out;
  }
}
function rank(rows){
  const counts=new Map();
  for(const r of rows)counts.set(r.recipe_id,(counts.get(r.recipe_id)||0)+1);
  return [...counts].map(([id,count])=>({id,count,title:recipes.get(id)||'Nicht mehr verfügbares Rezept'})).sort((a,b)=>b.count-a.count||a.title.localeCompare(b.title,'de'));
}
function ranking(rows){
  const list=rank(rows), max=list[0]?.count||1;
  if(!list.length)return '<p class="stat-empty">Noch keine Kochvorgänge in dieser Auswahl.</p>';
  let previous=null,position=0;
  return '<ol class="ranking">'+list.map((r,i)=>{
    if(r.count!==previous)position=i+1;previous=r.count;
    return '<li><span class="rank-no">'+position+'</span><div class="rank-name"><strong>'+esc(r.title)+'</strong><div class="track"><div style="width:'+Math.round(r.count/max*100)+'%"></div></div></div><b>'+r.count+'×</b></li>';
  }).join('')+'</ol>';
}
function render(){
  const m=$('#month').value,p=$('#person').value;
  const period=cooks.filter(r=>m==='all'||monthOf(r.cooked_at)===m);
  const selected=period.filter(r=>p==='all'||r.cooked_by===p);
  const score=chefScores(period);
  $('#periodLabel').textContent=m==='all'?'Gesamte Kochhistorie':monthLabel(m);
  $('#podium').innerHTML=period.some(r=>people.includes(r.cooked_by))?[score[1],score[0],score[2]].map((s,i)=>'<div class="podium-slot slot-'+i+'"><div class="chef-emoji">'+(s.place===1?'👑':s.place===2?'🥈':'🥉')+'</div><strong>'+esc(s.name)+'</strong>'+chefTags(s.name,period,m)+'<span>'+s.count+'× gekocht</span><div class="podium-block"><b>'+s.place+'</b></div></div>').join(''):'<p class="stat-empty">Noch kein Sieger – der Herd wartet!</p>';
  $('#total').textContent=selected.length;
  $('#unique').textContent=new Set(selected.map(r=>r.recipe_id)).size;
  $('#top').textContent=rank(selected)[0]?.title||'–';
  $('#mainTitle').textContent=(p==='all'?'Alle Köche':p)+' · '+(m==='all'?'Gesamt':monthLabel(m));
  $('#mainRanking').innerHTML=(p==='all'?'':'<div class="selected-chef-tags">'+chefTags(p,period,m)+'</div>')+ranking(selected);
  $('#individual').innerHTML=people.map(name=>'<section class="stat-panel"><h3>'+esc(name)+'</h3>'+chefTags(name,period,m)+'<p class="muted">'+period.filter(r=>r.cooked_by===name).length+' Kochvorgänge</p>'+ranking(period.filter(r=>r.cooked_by===name))+'</section>').join('');
  const months=[...new Set(cooks.map(r=>monthOf(r.cooked_at)).filter(Boolean))].sort().reverse();
  $('#monthly').innerHTML=months.length?'<div class="stat-table-wrap"><table class="stat-table"><thead><tr><th>Monat</th>'+people.map(x=>'<th>'+esc(x)+'</th>').join('')+'<th>Gesamt</th></tr></thead><tbody>'+months.map(mon=>{const rows=cooks.filter(r=>monthOf(r.cooked_at)===mon);return '<tr><th><button type="button" data-month="'+mon+'">'+esc(monthLabel(mon))+'</button></th>'+people.map(x=>'<td>'+rows.filter(r=>r.cooked_by===x).length+'</td>').join('')+'<td><b>'+rows.length+'</b></td></tr>'}).join('')+'<tr><th>Gesamt</th>'+people.map(x=>'<td><b>'+cooks.filter(r=>r.cooked_by===x).length+'</b></td>').join('')+'<td><b>'+cooks.length+'</b></td></tr></tbody></table></div>':'<p class="stat-empty">Noch keine Monatsdaten.</p>';
}
async function load(){
  $('#status').textContent='Kochhistorie wird geladen …';$('#dashboard').hidden=true;
  try{
    const [rs,cs]=await Promise.all([readAll('recipes?select=id,title&is_published=eq.true','id.asc'),readAll('recipe_cooks?select=id,recipe_id,cooked_at,cooked_by','id.asc')]);
    recipes=new Map(rs.map(r=>[r.id,r.title]));cooks=cs;
    const months=[...new Set(cooks.map(r=>monthOf(r.cooked_at)).filter(Boolean))].sort().reverse();
    const now=monthOf(new Date());if(!months.includes(now))months.unshift(now);
    $('#month').innerHTML='<option value="all">Gesamt</option>'+months.map(m=>'<option value="'+m+'">'+esc(monthLabel(m))+'</option>').join('');
    $('#status').textContent='';$('#dashboard').hidden=false;render();
  }catch(e){$('#dashboard').hidden=true;$('#status').textContent='Statistiken konnten nicht geladen werden. Bitte erneut versuchen.';console.error(e)}
}
$('#month').addEventListener('change',render);$('#person').addEventListener('change',render);
$('#monthly').addEventListener('click',e=>{const b=e.target.closest('[data-month]');if(b){$('#month').value=b.dataset.month;render();$('#reportFilters').scrollIntoView({behavior:'smooth'})}});
$('#refresh').addEventListener('click',load);
const theme=()=>{try{return localStorage.getItem('rezeptbuch.theme')||'light'}catch(e){return 'light'}};
document.documentElement.dataset.theme=theme();
$('#themeToggle').textContent=theme()==='dark'?'☀':'☾';
$('#themeToggle').onclick=()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('rezeptbuch.theme',t)}catch(e){}$('#themeToggle').textContent=t==='dark'?'☀':'☾'};
load();
