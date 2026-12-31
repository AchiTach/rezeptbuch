const shopping = (() => {
  const key = 'rezeptbuch.shopping.v1';
  const byId = id => document.getElementById(id);
  const root = byId('groups');
  function read() {
    try {
      const list = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(list) && list.every(i => typeof i.name === "string" && names[i.target])) return list;
    } catch {}
    alert('Die Einkaufsliste konnte nicht geladen werden. Bitte prüfe den Browserspeicher.');
    return null;
  }
  const names = {soon:'Nächster Einkauf', later:'Bei Gelegenheit'};
  function save(list, message) {
    try {
      localStorage.setItem(key,JSON.stringify(list.map(i=>i.uid ? i : {...i,uid:crypto.randomUUID()})));
    } catch {
      alert('Speichern fehlgeschlagen. Bitte prüfe den Browserspeicher.');
      return false;
    }
    listSync.changed();
    if (root) {
      render();
      byId('feedback').textContent = message || '';
    }
    return true;
  }
  function add(id, title, portions, items, target) {
    const list = read();
    if (!list) return false;
    const matches = i => i.recipe === id && !i.bought;
    if (list.some(matches) && !confirm(title + ' hat noch offene Zutaten. Alle offenen Zutaten dieses Rezepts in beiden Listen durch die neue Auswahl ersetzen?')) return false;
    return save([...list.filter(i => !matches(i)), ...items.map(i => ({
      ...i, recipe:id, title, portions, target
    }))]);
  }
  const catalogKey = 'rezeptbuch.ingredientNames';
  function rememberIngredients(recipes) {
    const labels = recipes.flatMap(r => r.ingredients.map(i => i.ingredient)).filter(Boolean);
    try { localStorage.setItem(catalogKey, JSON.stringify([...new Set(labels)])); } catch {}
  }
  listSync.init(read,root ? render : null);
  if (!root) return {add,rememberIngredients};

  const theme = document.documentElement.dataset;
  const toggle = byId('themeToggle');
  theme.theme = localStorage.getItem('rezeptbuch.theme') || 'light';
  const updateIcon = () => toggle.textContent = theme.theme === 'dark' ? '☀' : '☾';
  updateIcon();
  toggle.onclick = () => {
    theme.theme = theme.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('rezeptbuch.theme', theme.theme);
    updateIcon();
  };
  const name = byId('itemName'), qty = byId('itemQty');
  const panel = byId('suggestions');
  const basics = ('Käse|Geriebener Käse|Frischkäse|Kräuterfrischkäse|Streukäse|Reibekäse|Schafskäse|Körniger Frischkäse|Gouda|Feta|Mozzarella|Parmesan|Butter|Schmand|Sahne|Milch|Hafermilch|Kaffee|Joghurt|Eier|Quark|Brot|Brötchen|Toast|Mehl|Zucker|Salz|Pfeffer|Olivenöl|Reis|Nudeln|Zwiebeln|Knoblauch|Tomaten|Karotten|Kartoffeln|Gurke|Zucchini|Brokkoli|Paprika|Salat|Äpfel|Bananen|Zitronen|Orangen|Wasser|Apfelsaft|Toilettenpapier|Küchenrolle|Waschmittel|Spülmittel|Zahnpasta|Seife|Müllbeutel').split('|');
  let catalog = [];
  try { catalog = JSON.parse(localStorage.getItem(catalogKey) || '[]'); } catch {}
  const norm = s => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/([aou])e/g,'$1').replace(/ß/g,'ss');
  function suggest() {
    const q = norm(name.value);
    const list = read() || [];
    const recent = list.filter(i => i.bought).sort((a,b) => b.bought-a.bought);
    const counts = new Map();
    for (const i of recent) counts.set(norm(i.name),(counts.get(norm(i.name))||0)+1);
    const seen = new Set();
    const matches = [];
    const sources = [...recent.map(i => i.name),...(q ? [...basics,...catalog] : [])];
    for (const title of sources) {
      const k = norm(title);
      if (seen.has(k) || !q.split(/\s+/).every(word => k.includes(word))) continue;
      seen.add(k);
      const frequency = counts.get(k) || 0;
      const rank = (frequency ? 100 : 0) + Math.min(frequency,10) + (k === q ? 20 : k.startsWith(q) ? 5 : 0);
      matches.push({title,frequency,rank});
    }
    if (q) matches.sort((a,b) => b.rank-a.rank);
    panel.replaceChildren();
    panel.hidden = !matches.length;
    for (const {title,frequency} of matches.slice(0,q ? 9 : 6)) {
      const button = element('button',title);
      button.type = 'button';
      if (frequency) {
        button.className = 'repeat-buy';
        button.title = 'Schon gekauft · ' + frequency + '×';
      }
      button.onclick = () => {
        name.value = title;
        byId('itemForm').requestSubmit();
      };
      panel.append(button);
    }
  }
  name.oninput = name.onfocus = suggest;
  name.onkeydown = e => { if (e.key === 'Escape') panel.hidden=true; };
  document.addEventListener('click',e => {
    if (e.target !== name && !panel.contains(e.target)) panel.hidden = true;
  });
  byId('itemForm').onsubmit = e => {
    e.preventDefault();
    const list = read();
    if (!list || !name.value.trim()) return;
    const target = byId('target').value;
    if (list.some(i => !i.bought && i.target===target && norm(i.name)===norm(name.value) && i.qty===qty.value.trim())
        && !confirm('Schon auf dieser Liste. Noch einmal hinzufügen?')) return;
    list.unshift({name:name.value.trim(),qty:qty.value.trim(),target,bought:0});
    if (save(list,'Hinzugefügt · ' + names[target])) {
      name.value = qty.value = '';
      name.focus();
      panel.hidden = true;
    }
  };
  function element(tag, text, cls) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function removeButton(label, action) {
    const button = element('button','×','shop-remove');
    button.setAttribute('aria-label',label);
    button.title = label;
    button.onclick = action;
    return button;
  }
  function render() {
    const list = read();
    if (!list) return;
    const open = list.filter(i => !i.bought);
    const history = list.filter(i => i.bought).sort((a,b) => b.bought-a.bought);
    byId('remaining').textContent = open.length + ' offen';
    function action(text, fn) {
      const btn = element('button',text,'shop-link');
      btn.onclick = fn;
      return btn;
    }
    function rowFor(item) {
      const row = element('div',null,'shop-row');
      const label = element('label');
      const check = element('input');
      check.type = 'checkbox';
      check.checked = !!item.bought;
      check.onchange = () => {
        const bought = check.checked ? Date.now() : 0;
        if (!save(list.map(i => i === item ? {...i,bought} : i),
          item.name + (bought ? ' abgehakt' : ' wieder auf der Liste'))) check.checked = !check.checked;
      };
      const copy = element('span',item.name);
      if (item.note) copy.append(element('small',item.note));
      if (item.bought) {
        const date = new Date(item.bought).toLocaleDateString('de-DE',{day:'numeric',month:'short',year:'numeric'});
        copy.append(element('small',[date,item.title].filter(Boolean).join(' · ')));
      }
      label.append(check,copy,element('b',item.qty));
      row.append(label,removeButton(item.name + ' entfernen',() => {
        save(list.filter(i => i !== item),item.name + ' entfernt');
      }));
      const actions = element('div',null,'row-actions');
      if (item.bought) {
        for (const target of Object.keys(names)) {
          actions.append(action('+ ' + names[target],() => {
            const duplicate = open.some(i => i.target === target && i.name === item.name && i.qty === item.qty);
            if (duplicate && !confirm('Der Artikel steht bereits auf dieser Liste. Noch einmal hinzufügen?')) return;
            save([{name:item.name,qty:item.qty,note:item.note,target,bought:0},...list],item.name + ' hinzugefügt');
          }));
        }
      } else {
        const target = item.target === 'soon' ? 'later' : 'soon';
        actions.append(action('→ ' + names[target],() =>
          save(list.map(i => i === item ? {...i,target} : i),item.name + ' verschoben')));
      }
      row.append(actions);
      return row;
    }
    for (const target of Object.keys(names)) {
      const section = byId(target);
      const items = open.filter(i => i.target === target);
      byId(target+'Count').textContent = items.length;
      const title = element('div',null,'shop-head');
      title.append(element('h2',names[target]),element('b',String(items.length)));
      section.replaceChildren(title);
      if (!items.length) section.append(element('p',target === 'soon'
        ? 'Füge oben Artikel hinzu oder übernimm Zutaten direkt aus einem Rezept.'
        : 'Hier ist Platz für seltene Zutaten und alles, was Zeit hat.','muted'));
      const groups = new Map();
      for (const item of items) {
        const id = item.recipe || 'manual';
        if (!groups.has(id)) groups.set(id,[]);
        groups.get(id).push(item);
      }
      for (const group of groups.values()) {
        const first = group[0];
        const header = element('div',null,'shop-head group-title');
        header.append(element('h3',first.title || 'Eigene Artikel'));
        if (first.recipe) {
          header.append(element('small',first.portions + (first.portions === '1' ? ' Portion' : ' Portionen')),
            removeButton(first.title+' entfernen',() => {
              if (confirm('Alle offenen Zutaten für „'+first.title+'“ aus „'+names[target]+'“ entfernen?'))
                save(list.filter(i => !group.includes(i)));
            }));
        }
        section.append(header,...group.map(rowFor));
      }
    }
    const recent = byId('history');
    const heading = element('div',null,'shop-head');
    heading.append(element('h2','Kürzlich gekauft'));
    recent.replaceChildren(heading);
    if (!history.length) recent.append(element('p','Abgehakte Artikel erscheinen hier.','muted'));
    else {
      heading.append(action('Verlauf leeren',() => {
        if (confirm('Den gesamten Kaufverlauf löschen?')) save(open);
      }));
      recent.append(...history.slice(0,10).map(rowFor));
      if (history.length > 10) {
        const more = action('Alle anzeigen ('+history.length+')',() => {
          more.replaceWith(...history.slice(10).map(rowFor));
        });
        recent.append(more);
      }
    }
  }
  window.addEventListener('storage',e => { if (e.key === key || !e.key) render(); });
  window.addEventListener('pageshow',render);
  return {add};
})();
