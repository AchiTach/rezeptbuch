const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let recipes=[], category='Alle', tags=new Set(), contributor='Alle', cuisine='Alle', sourceFilter='Alle', favoriteOnly=false, current=null, servings=1, cooking=false, wakeLock=null;
let cookPerson='', cookSaving=false;
const FAVORITES_KEY='rezeptbuch.favorites';
let favorites=new Set();
try{favorites=new Set(JSON.parse(localStorage.getItem(FAVORITES_KEY)||'[]'))}catch(_){favorites=new Set()}
const cats=['Frühstück','Hauptspeise vegetarisch','Hauptspeise vegan','Hauptspeise Fleisch','Hauptspeise Fisch','Beilage & Salat','Suppe','Kuchen & Gebäck','Dessert','Snack','Saucen & Dips'];
const CUISINE_TAGS=['Asiatisch','Chinesisch','Deutsch','Griechisch','Indisch','Italienisch','Koreanisch','Mexikanisch','Thai'];
const SUPABASE_URL='https://gbdtasehhuhdlpyvsxzj.supabase.co';
const SUPABASE_KEY='sb_publishable_CjjqswWEA-V_XlT5mGLuZQ_jKnKe_OG';

function esc(s=''){return String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
function n(v){return v==null||v===''?null:Number(v)}
function fmt(v,d=1){const x=n(v);return x==null?'–':new Intl.NumberFormat('de-DE',{maximumFractionDigits:d}).format(x)}
function initials(t){return (String(t).match(/\b\p{L}/gu)||['R']).slice(0,2).join('').toUpperCase()}
function saveFavorites(){try{localStorage.setItem(FAVORITES_KEY,JSON.stringify([...favorites]))}catch(e){console.warn('Favoriten konnten nicht dauerhaft gespeichert werden',e)}}
function toggleFavorite(id){favorites.has(id)?favorites.delete(id):favorites.add(id);saveFavorites();render();if(current?.id===id&&$('#recipeDialog').open)detail()}

async function load(){
  const select=[
    'id','title','description','servings','prep_time_min','cook_time_min','total_time_min',
    'calories_per_serving','protein_g_per_serving','carbs_g_per_serving','fat_g_per_serving','fiber_g_per_serving',
    'macro_source','source_type','source_url','source_author','image_url','notes','added_by','created_at','updated_at',
    'categories(name)',
    'ingredients(position,amount,amount_text,unit,ingredient,note)',
    'instructions(position,instruction)',
    'recipe_tags(tags(name))'
  ].join(',');
  const url=SUPABASE_URL+'/rest/v1/recipes?is_published=eq.true&order=created_at.desc&select='+encodeURIComponent(select);
  try{
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),10000);
    const res=await fetch(url,{headers:{apikey:SUPABASE_KEY},signal:controller.signal});
    clearTimeout(timer);
    if(!res.ok) throw new Error('Supabase '+res.status);
    const rows=await res.json();
    let cookRows=[];
    try{
      const cookRes=await fetch(SUPABASE_URL+'/rest/v1/recipe_cooks?select=recipe_id,cooked_at,cooked_by',{headers:{apikey:SUPABASE_KEY}});
      if(cookRes.ok) cookRows=await cookRes.json();
    }catch(_){}
    const cookMap=new Map();
    cookRows.forEach(c=>{
      const data=cookMap.get(c.recipe_id)||{dates:[],by:{Achi:0,Maria:0,Christos:0,Unbekannt:0}};
      data.dates.push(c.cooked_at);
      const who=c.cooked_by||'Unbekannt';
      data.by[who]=(data.by[who]||0)+1;
      cookMap.set(c.recipe_id,data);
    });
    recipes=rows.map(r=>({
      id:r.id,
      title:r.title,
      description:r.description,
      category:r.categories?.name||'',
      servings:n(r.servings),
      prepMinutes:r.prep_time_min,
      cookMinutes:r.cook_time_min,
      totalMinutes:r.total_time_min,
      calories:r.calories_per_serving,
      proteinG:r.protein_g_per_serving,
      carbsG:r.carbs_g_per_serving,
      fatG:r.fat_g_per_serving,
      fiberG:r.fiber_g_per_serving,
      macroSource:r.macro_source,
      sourceType:r.source_type,
      sourceUrl:r.source_url,
      sourceAuthor:r.source_author,
      imageUrl:r.image_url,
      notes:r.notes,
      addedBy:r.added_by||'',
      createdAt:r.created_at,
      updatedAt:r.updated_at,
      ingredients:[...(r.ingredients||[])].sort((a,b)=>(a.position||0)-(b.position||0)).map(i=>({amount:i.amount,amountText:i.amount_text,unit:i.unit,ingredient:i.ingredient,note:i.note})),
      instructions:[...(r.instructions||[])].sort((a,b)=>(a.position||0)-(b.position||0)).map(i=>({instruction:i.instruction})),
      tags:(r.recipe_tags||[]).map(rt=>rt.tags?.name).filter(Boolean).sort(),
      cookCount:(cookMap.get(r.id)?.dates||[]).length,
      lastCookedAt:(cookMap.get(r.id)?.dates||[]).filter(Boolean).sort().slice(-1)[0]||null,
      cookBy:cookMap.get(r.id)?.by||{Achi:0,Maria:0,Christos:0,Unbekannt:0}
    }));
    shopping.rememberIngredients(recipes);
    $('#errorState').classList.add('hidden');
  }catch(e){
    try{
      const node=$('#recipe-data');
      recipes=node?JSON.parse(node.textContent||'[]'):[];
    }catch(_){recipes=[]}
    $('#errorMessage').textContent='Live-Daten konnten nicht geladen werden. Es wird der letzte gespeicherte Stand angezeigt.';
    $('#errorState').classList.toggle('hidden',recipes.length>0);
  }
  $('#loadingState').classList.add('hidden');
  render();
}
function allTags(){return [...new Set(recipes.flatMap(r=>r.tags||[]).filter(t=>!CUISINE_TAGS.includes(t)))].sort((a,b)=>a.localeCompare(b,'de'))}
function allCuisines(){return CUISINE_TAGS.filter(c=>recipes.some(r=>(r.tags||[]).includes(c)))}
function allContributors(){return [...new Set(recipes.map(r=>r.addedBy).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'))}
function ingredientRole(r,kind){
 const patterns={pasta:/nudel|pasta|spaghetti|penne|fusilli|rigatoni|tagliatelle|linguine|lasagne|gnocchi/i,rice:/reis|basmati|risotto/i,potato:/kartoffel|erdäpfel|pommes|gnocchi/i};
 const re=patterns[kind];if(!re)return null;
 const title=r.title||'', ingredients=(r.ingredients||[]).map(x=>x.ingredient||'');
 if(!re.test(title)&&!ingredients.some(x=>re.test(x)))return null;
 const primary=/nudelauflauf|nudelsalat|pastasalat|spaghetti|penne|fusilli|rigatoni|tagliatelle|lasagne|risotto|reispfanne|reisauflauf|reissalat|kartoffelgratin|kartoffelsalat|kartoffelauflauf|kartoffelpuffer|bratkartoffeln|gnocchi/i;
 if(primary.test(title))return 'main';
 if(re.test(title)){const first=title.split(/\bmit\b|\bdazu\b/i)[0];return re.test(first)?'main':/\bmit\b|\bdazu\b|beilage/i.test(title)?'side':'main';}
 return /beilage|dazu servieren/i.test(r.description||'')?'side':'main';
}
function filter(){
  const q=$('#searchInput').value.trim().toLowerCase();
  const base=$('#baseIngredient').value;
  const maxC=n($('#maxCalories').value), minP=n($('#minProtein').value), maxT=n($('#maxTime').value);
  let out=recipes.filter(r=>{
    const hay=[r.title,r.description,r.category,...(r.tags||[]),...(r.ingredients||[]).map(i=>i.ingredient)].join(' ').toLowerCase();
    return (base==='all'||ingredientRole(r,base)!==null)&&(!favoriteOnly||favorites.has(r.id))&&(!q||hay.includes(q))&&(category==='Alle'||r.category===category)&&(contributor==='Alle'||r.addedBy===contributor)&&(cuisine==='Alle'||(r.tags||[]).includes(cuisine))&&(sourceFilter==='Alle'||r.sourceType===sourceFilter)&&[...tags].every(t=>(r.tags||[]).includes(t))&&(maxC==null||r.calories==null||r.calories<=maxC)&&(minP==null||r.proteinG==null||r.proteinG>=minP)&&(maxT==null||r.totalMinutes==null||r.totalMinutes<=maxT);
  });
  const s=$('#sortSelect').value;
  out.sort((a,b)=>s==='az'?a.title.localeCompare(b.title,'de'):s==='za'?b.title.localeCompare(a.title,'de'):s==='protein'?(b.proteinG||-1)-(a.proteinG||-1):s==='calories'?(a.calories??Infinity)-(b.calories??Infinity):s==='time'?(a.totalMinutes??Infinity)-(b.totalMinutes??Infinity):s==='cooked'?(b.cookCount||0)-(a.cookCount||0)||new Date(b.lastCookedAt||0)-new Date(a.lastCookedAt||0):s==='leastcooked'?(a.cookCount||0)-(b.cookCount||0)||new Date(a.lastCookedAt||0)-new Date(b.lastCookedAt||0):s==='recentlycooked'?new Date(b.lastCookedAt||0)-new Date(a.lastCookedAt||0):s==='longago'?(a.lastCookedAt?1:0)-(b.lastCookedAt?1:0)||(a.lastCookedAt&&b.lastCookedAt?new Date(a.lastCookedAt)-new Date(b.lastCookedAt):0):new Date(b.createdAt||0)-new Date(a.createdAt||0));
  return out;
}
function render(){
  $('#recipeCount').textContent=recipes.length+' '+(recipes.length===1?'Rezept':'Rezepte');
  const usedCats=cats.filter(c=>recipes.some(r=>r.category===c));
  $('#categoryChips').innerHTML=['Alle',...usedCats].map(c=>'<button class="chip '+(category===c?'active':'')+'" data-c="'+esc(c)+'">'+esc(c)+'</button>').join('');
  [...document.querySelectorAll('#categoryChips [data-c]')].forEach(b=>b.onclick=()=>{category=b.dataset.c;render()});
  const contributorSelect=$('#contributorSelect');
  if(contributorSelect){
    const names=allContributors();
    contributorSelect.innerHTML=['Alle',...names].map(n=>'<option value="'+esc(n)+'" '+(contributor===n?'selected':'')+'>'+esc(n)+'</option>').join('');
  }
  const cuisineSelect=$('#cuisineSelect');
  if(cuisineSelect){
    cuisineSelect.innerHTML=['Alle',...allCuisines()].map(c=>'<option value="'+esc(c)+'" '+(cuisine===c?'selected':'')+'>'+esc(c)+'</option>').join('');
  }
  const sourceSelect=$('#sourceSelect');
  if(sourceSelect){
    const sourceOrder=['Rezeptseite','Instagram','YouTube'];
    const present=sourceOrder.filter(s=>recipes.some(r=>r.sourceType===s));
    sourceSelect.innerHTML=['Alle',...present].map(s=>'<option value="'+esc(s)+'" '+(sourceFilter===s?'selected':'')+'>'+esc(s)+'</option>').join('');
  }
  $('#tagChips').innerHTML=allTags().map(t=>'<button class="chip '+(tags.has(t)?'active':'')+'" data-t="'+esc(t)+'">#'+esc(t)+'</button>').join('');
  $$('#tagChips [data-t]').forEach(b=>b.onclick=()=>{tags.has(b.dataset.t)?tags.delete(b.dataset.t):tags.add(b.dataset.t);render()});
  const rows=filter();
  $('#resultTitle').textContent=favoriteOnly?'Favoriten':(category==='Alle'?'Alle Rezepte':category);
  $('#resultMeta').textContent=rows.length+' von '+recipes.length+' Rezepten';
  const favFilter=$('#favoriteFilter');
  if(favFilter){favFilter.classList.toggle('active',favoriteOnly);favFilter.innerHTML=(favoriteOnly?'★':'☆')+' <span>Favoriten</span>';favFilter.setAttribute('aria-pressed',String(favoriteOnly))}
  $('#recipeGrid').innerHTML=rows.map(card).join('');

  $('#emptyState').classList.toggle('hidden',rows.length>0);
  if(favoriteOnly&&rows.length===0){$('#emptyTitle').textContent='Noch keine Favoriten';$('#emptyText').textContent='Markiere ein Rezept mit dem Stern, dann erscheint es hier.'}
  else if(!recipes.length){$('#emptyTitle').textContent='Noch keine Rezepte';$('#emptyText').textContent='Sobald das erste Rezept gespeichert ist, erscheint es hier automatisch.'}
}
function card(r){
  const img=r.imageUrl?'<img src="'+esc(r.imageUrl)+'" alt="'+esc(r.title)+'">':'<div class="placeholder">'+esc(initials(r.title))+'</div>';
  const cooked='<div class="cook-meta"><span class="cook-count-badge">🍳 '+(r.cookCount||0)+'× gekocht</span><span>'+(r.lastCookedAt?'zuletzt '+new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(r.lastCookedAt)):'noch nie gekocht')+'</span><div class="cook-by">'+cookBreakdown(r)+'</div></div>';
  const added=r.addedBy?'<div class="added-by">Hinzugefügt von <b>'+esc(r.addedBy)+'</b></div>':'';
  const fav=favorites.has(r.id);
  return '<article class="recipe-card" data-id="'+esc(r.id)+'"><div class="media">'+img+'<span>'+esc(r.category||'')+'</span><button class="favorite-btn '+(fav?'active':'')+'" data-favorite="'+esc(r.id)+'" type="button" aria-label="'+(fav?'Aus Favoriten entfernen':'Als Favorit markieren')+'" title="'+(fav?'Aus Favoriten entfernen':'Als Favorit markieren')+'">'+(fav?'★':'☆')+'</button></div><div class="body"><small>'+(r.totalMinutes?fmt(r.totalMinutes,0)+' Min.':'')+'</small><h3>'+esc(r.title)+'</h3><p>'+esc(r.description||'')+'</p>'+added+cooked+'<div class="stats"><b>'+fmt(r.calories,0)+'<small>kcal</small></b><b>'+(r.proteinG==null?'–':fmt(r.proteinG)+' g')+'<small>Protein</small></b><b>'+fmt(r.servings,1)+'<small>Portionen</small></b></div><div class="tags">'+(r.tags||[]).slice(0,3).map(t=>'<i>#'+esc(t)+'</i>').join('')+'</div></div></article>';
}
function openDetail(id){
  const r=recipes.find(x=>x.id===id); if(!r)return; current=r; servings=r.servings||1; cooking=false; cookPerson=''; detail(); $('#recipeDialog').showModal();
}

function cookBreakdown(r){
  const by=r.cookBy||{};
  return ['Achi','Maria','Christos'].map(n=>'<span><b>'+esc(n)+'</b> '+(by[n]||0)+'×</span>').join('');
}
function cookedLabel(r){
  if(!r.lastCookedAt)return 'Noch nie gekocht';
  return 'Zuletzt gekocht am '+new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(r.lastCookedAt));
}
async function requestWakeLock(){
  const status=$('#wakeStatus');
  if(!('wakeLock' in navigator)){
    if(status)status.textContent='Bildschirm-Wachhalten wird von diesem Browser nicht unterstützt.';
    return;
  }
  try{
    if(wakeLock&&!wakeLock.released)return;
    wakeLock=await navigator.wakeLock.request('screen');
    if(status)status.textContent='Bildschirm bleibt während des Kochens aktiv.';
    wakeLock.addEventListener('release',()=>{const s=$('#wakeStatus');if(s&&cooking)s.textContent='Bildschirm-Wachhalten wurde unterbrochen.'});
  }catch(e){
    if(status)status.textContent='Bildschirm konnte nicht dauerhaft wach gehalten werden.';
  }
}
async function releaseWakeLock(){
  if(wakeLock&&!wakeLock.released){try{await wakeLock.release()}catch(e){}}
  wakeLock=null;
}
async function startCooking(){
  if(cookSaving)return;
  cookPerson='';
  cooking=true;
  detail();
  await requestWakeLock();
}
async function endCooking({closeDialog=false,requirePerson=false}={}){
  if(cookSaving)return;
  const person=$('#cookPerson')?.value||cookPerson;
  const recipe=current,msg=$('#cookMessage');
  if(cooking&&requirePerson&&!person){
    if(msg)msg.textContent='Bitte zuerst Achi, Maria oder Christos auswählen.';
    return;
  }
  cookSaving=true;
  const controls=[...$$('[data-close-dialog]'),$('#cookPerson'),$('#finishCooking'),$('#cancelCooking')].filter(Boolean);
  controls.forEach(b=>b.disabled=true);
  let saved=false;
  try{
    if(cooking&&recipe&&person){
      if(msg)msg.textContent='Wird gespeichert …';
      const res=await fetch(SUPABASE_URL+'/rest/v1/recipe_cooks',{
        method:'POST',
        headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json',Prefer:'return=minimal'},
        body:JSON.stringify([{recipe_id:recipe.id,cooked_by:person}])
      });
      if(!res.ok)throw new Error('Supabase '+res.status);
      recipe.cookCount=(recipe.cookCount||0)+1;
      recipe.lastCookedAt=new Date().toISOString();
      recipe.cookBy=recipe.cookBy||{Achi:0,Maria:0,Christos:0,Unbekannt:0};
      recipe.cookBy[person]=(recipe.cookBy[person]||0)+1;
      saved=true;
    }
  }catch(e){
    if(msg)msg.textContent='Kochvorgang konnte nicht gespeichert werden. Bitte erneut versuchen.';
    controls.forEach(b=>b.disabled=false);cookSaving=false;
    return;
  }
  cooking=false;
  cookPerson='';
  try{
    await releaseWakeLock();
    if(closeDialog){$('#recipeDialog').close();if(saved)render();}
    else{
      detail();
      if(saved){render();const done=$('#cookMessage');if(done)done.textContent='Gespeichert – guten Appetit!';}
    }
  }finally{controls.forEach(b=>b.disabled=false);cookSaving=false;}
}
function cancelCooking(){return endCooking()}
function finishCooking(){return endCooking({requirePerson:true})}
function detail(){
  const r=current, factor=servings/(r.servings||1);
  $('#recipeDialog').classList.toggle('cooking',cooking);
  const ing=(r.ingredients||[]).map(i=>'<li><b>'+((n(i.amount)!=null?fmt(n(i.amount)*factor,2):esc(i.amountText||''))+(i.unit?' '+esc(i.unit):''))+'</b><span>'+esc(i.ingredient||'')+(i.note?'<small>'+esc(i.note)+'</small>':'')+'</span></li>').join('');
  const steps=(r.instructions||[]).map((s,i)=>cooking?'<li class="cook-step"><label><input type="checkbox"><span><b>Schritt '+(i+1)+'</b>'+esc(typeof s==='string'?s:s.instruction||'')+'</span></label></li>':'<li>'+esc(typeof s==='string'?s:s.instruction||'')+'</li>').join('');
  const addedInfo=r.addedBy?'<div class="detail-added">Hinzugefügt von <b>'+esc(r.addedBy)+'</b></div>':'';
  const cookInfo='<div class="cook-history"><b class="cook-count-large">🍳 '+(r.cookCount||0)+'× gekocht</b><span>'+cookedLabel(r)+'</span><div class="cook-by detail">'+cookBreakdown(r)+'</div></div>';
  const cookActions=cooking
    ?'<div class="cook-panel"><div><strong>Kochmodus aktiv</strong><span id="wakeStatus">Bildschirm-Wachhalten wird aktiviert …</span><span>Mit ausgewählter Person wird der Kochvorgang beim Schließen automatisch gespeichert.</span></div><label class="cook-person-label">Wer hat gekocht?<select id="cookPerson"><option value="">Bitte auswählen</option><option value="Achi">Achi</option><option value="Maria">Maria</option><option value="Christos">Christos</option></select></label><div class="cook-actions"><button id="cancelCooking" class="secondary-btn" type="button">Kochmodus beenden</button><button id="finishCooking" class="primary-btn" type="button">✓ Fertig gekocht</button></div><small id="cookMessage"></small></div>'
    :'<div class="cook-panel start"><div><strong>Bereit zum Kochen?</strong><span>Im Kochmodus bleibt der Bildschirm auf unterstützten Geräten an.</span></div><button id="startCooking" class="cook-btn" type="button">🍳 Kochen starten</button><small id="cookMessage"></small></div>';
  $('#recipeDetail').innerHTML='<div class="detailHead"><h2>'+esc(r.title)+'</h2><p>'+esc(r.description||'')+'</p>'+addedInfo+'</div><div class="detailBody">'+cookInfo+cookActions+'<div class="macro"><span><b>'+fmt(r.calories,0)+'</b> kcal</span><span><b>'+fmt(r.proteinG)+'</b> g Protein</span><span><b>'+fmt(r.carbsG)+'</b> g KH</span><span><b>'+fmt(r.fatG)+'</b> g Fett</span></div><div class="serv"><button data-s="-">−</button><strong>'+fmt(servings,2)+' Portionen</strong><button data-s="+">+</button></div><div class="cols"><section><h3>Zutaten</h3><ul class="ingredients">'+ing+'</ul></section><section><h3>Zubereitung</h3><ol class="'+(cooking?'cook-steps':'')+'">'+steps+'</ol></section></div>'+(r.sourceUrl?'<a class="source" href="'+esc(r.sourceUrl)+'" target="_blank" rel="noopener">Originalquelle öffnen ↗</a>':'')+'</div>';
  [...document.querySelectorAll('[data-s]')].forEach(b=>b.onclick=()=>{servings=Math.max(.25,servings+(b.dataset.s==='+'?1:-1));detail();if(cooking)requestWakeLock()});
  if(!cooking && r.ingredients?.length){
    const box=document.createElement('div');
    box.className='shop-action';
    const target=document.createElement('select');
    target.setAttribute('aria-label','Einkaufsliste auswählen');
    target.add(new Option('Nächster Einkauf','soon'));
    target.add(new Option('Bei Gelegenheit','later'));
    target.value=r.shoppingTarget || 'soon';
    target.onchange=()=>{
      r.shoppingTarget=target.value;
      btn.disabled=false;
      btn.textContent='＋ Zur Einkaufsliste';
    };
    const btn=document.createElement('button');
    btn.className='shop-btn';
    btn.textContent='＋ Zur Einkaufsliste';
    const link=document.createElement('a');
    link.href='shopping.html';
    link.textContent='Liste öffnen →';
    btn.onclick=()=>{
      const items=r.ingredients.map(i=>({
        name:i.ingredient, note:i.note,
        qty:[n(i.amount)==null?i.amountText:fmt(n(i.amount)*factor,2),i.unit].filter(Boolean).join(' '),
        bought:0
      }));
      if(shopping.add(r.id,r.title,fmt(servings,2),items,target.value)){
        btn.textContent='✓ Hinzugefügt';
        btn.disabled=true;
      }
    };
    box.append(target,btn,link);
    $('#recipeDetail .serv').after(box);
  }
  const personSelect=$('#cookPerson');if(personSelect){personSelect.value=cookPerson;personSelect.onchange=()=>{cookPerson=personSelect.value;};}
  const start=$('#startCooking');if(start)start.onclick=startCooking;
  const cancel=$('#cancelCooking');if(cancel)cancel.onclick=cancelCooking;
  const finish=$('#finishCooking');if(finish)finish.onclick=finishCooking;
}
document.addEventListener('visibilitychange',()=>{if(cooking&&document.visibilityState==='visible')requestWakeLock()});

$('#recipeGrid').addEventListener('click', e=>{
  const star=e.target.closest('button[data-favorite]');
  if(star){e.preventDefault();e.stopPropagation();toggleFavorite(star.dataset.favorite);return;}
  const recipe=e.target.closest('.recipe-card[data-id]');
  if(recipe)openDetail(recipe.dataset.id);
});
$('#searchInput').oninput=render; if($('#favoriteFilter'))$('#favoriteFilter').onclick=()=>{favoriteOnly=!favoriteOnly;render()}; ['maxCalories','minProtein','maxTime'].forEach(id=>$('#'+id).oninput=render); $('#sortSelect').onchange=render; $('#baseIngredient').onchange=render; $('#contributorSelect').onchange=e=>{contributor=e.target.value;render()}; $('#cuisineSelect').onchange=e=>{cuisine=e.target.value;render()}; $('#sourceSelect').onchange=e=>{sourceFilter=e.target.value;render()};
$('#resetFilters').onclick=()=>{category='Alle';contributor='Alle';cuisine='Alle';sourceFilter='Alle';favoriteOnly=false;tags.clear();$('#baseIngredient').value='all';$('#searchInput').value='';$('#maxCalories').value='';$('#minProtein').value='';$('#maxTime').value='';$('#contributorSelect').value='Alle';$('#cuisineSelect').value='Alle';$('#sourceSelect').value='Alle';render()};
$('#filterToggle').onclick=()=>$('#filters').classList.toggle('open');
$('#randomBtn').onclick=()=>{const r=filter();if(r.length)openDetail(r[Math.floor(Math.random()*r.length)].id)};
[...document.querySelectorAll('[data-close-dialog]')].forEach(b=>b.onclick=()=>endCooking({closeDialog:true}));
$('#recipeDialog').addEventListener('cancel',e=>{e.preventDefault();endCooking({closeDialog:true})});
$('#recipeDialog').addEventListener('close',()=>{cooking=false;cookPerson='';releaseWakeLock()});
$('#retryBtn').onclick=load;
const th=localStorage.getItem('rezeptbuch.theme')||'light';document.documentElement.dataset.theme=th;$('#themeToggle').textContent=th==='dark'?'☀':'☾';
$('#themeToggle').onclick=()=>{const x=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=x;localStorage.setItem('rezeptbuch.theme',x);$('#themeToggle').textContent=x==='dark'?'☀':'☾'};
load();
