/* =========================================================================
   יוסף חסוך לי — לוגיקת האפליקציה
   -------------------------------------------------------------------------
   PriceModel (בהמשך הקובץ) מייצר מחירים ומבצעים קבועים לכל רשת/מוצר/יום.
   כדי לחבר מחירים אמיתיים מחליפים את PriceModel.offerAt ואת branchesAround
   בקריאה לשרת שקורא את קובצי שקיפות המחירים של הרשתות (ראו README).
   ========================================================================= */

// ---------- helpers ----------
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function hash(str){ let h=2166136261; for(const c of String(str)){ h^=c.charCodeAt(0); h=Math.imul(h,16777619);} return h>>>0; }
function rng(seed){ let s=seed||1; return ()=>{ s=Math.imul(s^(s>>>15),2246822507); s=Math.imul(s^(s>>>13),3266489909); s^=s>>>16; return (s>>>0)/4294967296; }; }
const ils = n => "₪" + (Math.round(n*100)/100).toFixed(2).replace(/\.00$/,"");
const round90 = n => Math.max(0.9, Math.floor(n) + (n%1 < 0.5 ? 0.5 : 0.9));
const sum = a => a.reduce((s,x)=>s+x,0);
function km(a,b){ const R=6371,t=x=>x*Math.PI/180, dLat=t(b.lat-a.lat), dLon=t(b.lon-a.lon);
  const h=Math.sin(dLat/2)**2+Math.cos(t(a.lat))*Math.cos(t(b.lat))*Math.sin(dLon/2)**2; return 2*R*Math.asin(Math.sqrt(h)); }
const fmtDist = d => d < 1 ? Math.max(10, Math.round(d*100)*10) + " מ׳" : d.toFixed(1) + " ק״מ";
const howFar = d => d < 1.2 ? `${Math.max(1,Math.round(d*13))} דק׳ הליכה` : `${Math.max(3,Math.round(d*2.3+3))} דק׳ נסיעה`;
function toast(msg, ms=2600){ const t=document.createElement("div"); t.className="toast"; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(), ms); }
const store = {
  get(k,d){ try{ const v=JSON.parse(localStorage.getItem("yosef-"+k)); return v ?? d; }catch{ return d; } },
  set(k,v){ try{ localStorage.setItem("yosef-"+k, JSON.stringify(v)); }catch{} },
};

// ---------- state ----------
const DEFAULT_LOC = {lat:32.0853, lon:34.7818, label:"תל אביב (ברירת מחדל)", source:"default"};
let settings = Object.assign({clubs:[], travel:false, perKm:1.0, bigBasket:true, radius:5}, store.get("settings",{}));
let list = store.get("list", []);              // [{code, qty}]
let here = store.get("loc", null) || {...DEFAULT_LOC};
let current = null, curQty = 1, viewMode = "list", sortBy = "effective", showAll = false, openOnly = false;
const saveSettings = () => store.set("settings", settings);
const productByCode = code => CATALOG.find(p=>p.code===code) || (store.get("extra",{})[code]) || null;
const chainById = id => CHAINS.find(c=>c.id===id);

// ---------- days & weeks ----------
const DAY = 864e5;
const today = Math.floor((Date.now() - new Date().getTimezoneOffset()*60000)/DAY);
const weekOf = d => Math.floor((d-3)/7);                 // שבוע מבצעים: ראשון–שבת
const weekEnd = d => weekOf(d)*7 + 3 + 6;
const dayStr = d => { const t=new Date(d*DAY); return `${t.getUTCDate()}.${t.getUTCMonth()+1}`; };

/* ======================= LOCATION ======================= */
function setLoc(l, {silent=false}={}){
  here = {...l};
  store.set("loc", here);
  $("#locLabel").textContent = here.label;
  $("#setLoc").textContent = `${here.label}${here.acc ? ` · דיוק ${Math.round(here.acc)} מ׳` : ""}`;
  updateBanner();
  if(!silent) refresh();
}
function updateBanner(msg){
  const show = here.source==="default" || !!msg;
  $("#locBanner").classList.toggle("hidden", !show);
  $("#locBannerText").textContent = msg || "המיקום שלך לא זמין, לכן המרחקים מחושבים ממרכז תל אביב.";
}
function getPos(opts){ return new Promise((ok,fail)=>navigator.geolocation.getCurrentPosition(ok, fail, opts)); }

let gpsBusy = false;
async function requestGPS(userInitiated){
  const help = $("#gpsHelp");
  if(!window.isSecureContext){ return gpsFail("insecure", userInitiated); }
  if(!("geolocation" in navigator)){ return gpsFail("unsupported", userInitiated); }
  if(gpsBusy) return; gpsBusy = true;
  $("#locLabel").textContent = "מאתר מיקום…";
  help.classList.add("hidden");
  try{
    let pos;
    try{
      // ניסיון מהיר: מיקום מרשת/Wi-Fi, מקובל גם מיקום מהדקות האחרונות
      pos = await getPos({enableHighAccuracy:false, timeout:12000, maximumAge:300000});
    }catch(e){
      if(e.code===1) throw e;               // אין הרשאה: אין טעם לנסות שוב
      pos = await getPos({enableHighAccuracy:true, timeout:25000, maximumAge:0});
    }
    const {latitude:lat, longitude:lon, accuracy:acc} = pos.coords;
    setLoc({lat, lon, acc, label:"המיקום שלך", source:"gps"});
    if(userInitiated){ closeSheet(); toast("המיקום עודכן"); }
    reverseGeocode(lat, lon).then(name=>{ if(name && here.source==="gps" && here.lat===lat){ setLoc({...here, label:name}, {silent:true}); } });
  }catch(e){
    gpsFail(e.code===1 ? "denied" : e.code===3 ? "timeout" : "unavailable", userInitiated);
  }finally{ gpsBusy = false; }
}
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
function gpsFail(kind, userInitiated){
  $("#locLabel").textContent = here.label;
  const help = $("#gpsHelp");
  let html = "";
  if(kind==="denied"){
    html = isIOS ? `<b>אין הרשאת מיקום.</b> כך מפעילים באייפון:
      <ol><li>הגדרות ← פרטיות ואבטחה ← <b>שירותי מיקום</b>: לוודא שמופעל.</li>
      <li>באותו מסך, לגלול אל <b>אתרי Safari</b> ולבחור <b>״בזמן השימוש באפליקציה״</b>.</li>
      <li>ב-Safari, ליד כתובת האתר: לחיצה על <b>aA</b> (או ⋯) ← <b>הגדרות אתר</b> ← מיקום ← <b>״אפשר״</b>.</li>
      <li>לחזור לכאן וללחוץ שוב ״שימוש במיקום הנוכחי שלי״.</li></ol>`
      : `<b>אין הרשאת מיקום.</b> לחצו על סמל המנעול ליד כתובת האתר ← הרשאות ← מיקום ← ״אפשר״, ואז נסו שוב.`;
    html += `<div style="margin-top:6px">בינתיים אפשר לבחור מיקום ידנית למטה.</div>`;
  } else if(kind==="timeout" || kind==="unavailable"){
    html = `<b>לא הצלחנו לקבל מיקום מהמכשיר.</b> כדאי לוודא ששירותי המיקום מופעלים, לצאת למקום פתוח או להתחבר ל-Wi-Fi ולנסות שוב, או לבחור מיקום ידנית למטה.`;
  } else if(kind==="insecure"){
    html = `<b>שירותי מיקום ומצלמה עובדים רק בכתובת מאובטחת (https).</b> פתחו את האפליקציה דרך הכתובת https://kashiamit.github.io/yosef-chasoch-li/`;
  } else {
    html = `הדפדפן הזה לא תומך באיתור מיקום. בחרו מיקום ידנית למטה.`;
  }
  help.innerHTML = html; help.classList.remove("hidden");
  if(here.source==="default") updateBanner(kind==="denied" ? "אין הרשאת מיקום, לכן המרחקים מחושבים ממרכז תל אביב." : undefined);
  if(userInitiated || here.source==="default") openSheet();
}
async function reverseGeocode(lat, lon){
  try{
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=he&lat=${lat}&lon=${lon}`, {signal:AbortSignal.timeout(6000)});
    const j = await r.json(); const a = j.address || {};
    const area = a.neighbourhood || a.suburb || a.quarter || a.road;
    const city = a.city || a.town || a.village || a.municipality;
    return [area, city].filter(Boolean).join(", ") || null;
  }catch{ return null; }
}
async function searchPlaces(q){
  const out = CITIES.filter(c=>c[0].includes(q)).map(c=>({label:c[0], lat:c[1], lon:c[2]}));
  try{
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=il&accept-language=he&limit=6&q=${encodeURIComponent(q)}`, {signal:AbortSignal.timeout(7000)});
    const j = await r.json();
    j.forEach(x=>out.push({label: x.display_name.split(",").slice(0,3).join(","), lat:+x.lat, lon:+x.lon}));
  }catch{}
  return out;
}
function openSheet(){ $("#locSheet").classList.remove("hidden"); }
function closeSheet(){ $("#locSheet").classList.add("hidden"); }
$("#locBtn").onclick = openSheet;
$$("[data-open-loc]").forEach(b=>b.onclick=openSheet);
$("[data-close-sheet]").onclick = closeSheet;
$("#locSheet").onclick = e=>{ if(e.target.id==="locSheet") closeSheet(); };
$("#useGps").onclick = ()=>requestGPS(true);
$("#locSearch").onsubmit = async e=>{
  e.preventDefault(); const q=$("#locQ").value.trim(); if(q.length<2) return;
  const box=$("#locResults"); box.innerHTML='<div class="spinner"></div>';
  const res = await searchPlaces(q);
  box.innerHTML = res.length ? "" : '<p class="muted">לא נמצאו מקומות. נסו ניסוח אחר.</p>';
  res.forEach(p=>{ const b=document.createElement("button"); b.innerHTML=`<span class="e">📍</span><span>${esc(p.label)}</span>`;
    b.onclick=()=>{ setLoc({lat:p.lat, lon:p.lon, label:p.label.split(",")[0], source:"manual"}); closeSheet(); toast("המיקום עודכן"); };
    box.appendChild(b); });
};
CITIES.forEach(c=>{ const b=document.createElement("button"); b.className="chip"; b.textContent=c[0];
  b.onclick=()=>{ setLoc({lat:c[1], lon:c[2], label:c[0], source:"manual"}); closeSheet(); toast("המיקום עודכן: "+c[0]); };
  $("#cityChips").appendChild(b); });

async function initLocation(){
  setLoc(here, {silent:true});
  if(here.source==="manual") return;                  // המשתמש בחר מיקום ידנית: לא לדרוס
  let state = "prompt";
  try{ state = (await navigator.permissions.query({name:"geolocation"})).state; }catch{}
  if(state==="denied"){ gpsFail("denied", false); return; }
  requestGPS(false);
}

/* ======================= STORES & PRICES ======================= */
const CELL = 0.03;   // ~3 ק״מ: הסניפים קבועים במרחב, כך שהמרחקים עקביים כשזזים
function branchesAround(loc, maxKm){
  const ci0 = Math.floor(loc.lat/CELL), cj0 = Math.floor(loc.lon/CELL);
  const di = Math.ceil(maxKm/(111*CELL)) + 1, dj = Math.ceil(maxKm/(111*CELL*Math.cos(loc.lat*Math.PI/180))) + 1;
  const out = [];
  for(let ci=ci0-di; ci<=ci0+di; ci++) for(let cj=cj0-dj; cj<=cj0+dj; cj++){
    const r = rng(hash(`cell${ci},${cj}`));
    for(const c of CHAINS){
      if(r() > c.density){ r(); r(); r(); continue; }
      const lat=(ci+r())*CELL, lon=(cj+r())*CELL;
      const b = {id:`${c.id}@${ci}_${cj}`, chain:c, lat, lon,
        address:`${STREETS[Math.floor(r()*STREETS.length)]} ${1+Math.floor(r()*140)}`,
        hours: c.id==="mini" ? [0,24] : [7 + (hash(c.id+ci+cj)%2), 21 + (hash(cj+c.id+ci)%3)]};
      b.distance = km(loc, b);
      if(b.distance <= maxKm) out.push(b);
    }
  }
  return out;
}
const fridayShort = () => new Date().getDay()===5;     // שישי: נסגר מוקדם
const isSaturday = () => new Date().getDay()===6;
function openInfo(b){
  const now = new Date(), h = now.getHours() + now.getMinutes()/60;
  if(b.hours[1]===24) return {open:true, text:"פתוח 24/7"};
  let [o,c] = b.hours;
  if(fridayShort()) c = 14 + (hash(b.id)%2);
  if(isSaturday()) return {open:false, text:"סגור בשבת"};
  if(h>=o && h<c) return {open:true, text:`פתוח עד ${c}:00`};
  return {open:false, text: h<o ? `סגור · נפתח ב-${o}:00` : "סגור · נפתח מחר"};
}

const PriceModel = {
  regular(p, chain, day){
    const period = Math.floor((day + hash(p.code+chain.id)%21)/21);     // שינוי מחיר כל ~3 שבועות
    const r = rng(hash(`reg|${p.code}|${chain.id}|${period}`));
    return round90(p.base * chain.level * (0.95 + r()*0.12));
  },
  deal(p, chain, day, regular){
    const w = weekOf(day), r = rng(hash(`deal|${p.code}|${chain.id}|${w}`));
    if(r() > chain.dealRate) return null;
    const until = `עד ${dayStr(weekEnd(day))}`;
    const kinds = [
      () => { const q=2+Math.floor(r()*2), total=round90(regular*q*(0.72+r()*0.1));
              return {kind:"multi", title:`${q} ב-${ils(total)}`, qty:q, total, cond:`בקנייה של ${q} יחידות · ${until}`}; },
      () => ({kind:"half", title:"השני ב-50% הנחה", qty:2, total:regular*1.5, cond:`בקנייה של 2 יחידות · ${until}`}),
      () => { if(!chain.club) return null; const price=round90(regular*(0.78+r()*0.1));
              return {kind:"club", title:`${ils(price)} למחזיקי ${chain.club}`, qty:1, total:price, club:true, cond:`בהצגת כרטיס מועדון · ${until}`}; },
      () => { const min=[100,150,200][Math.floor(r()*3)], price=round90(regular*(0.75+r()*0.08));
              return {kind:"min", title:`${ils(price)} ליחידה`, qty:1, total:price, minBasket:min, cond:`בקנייה מעל ${ils(min)} בחשבונית · ${until}`}; },
      () => { const price=round90(regular*(0.85+r()*0.05));
              return {kind:"price", title:`מחיר מבצע ${ils(price)}`, qty:1, total:price, limit:6, cond:`${until} · עד 6 יחידות ללקוח`}; },
      () => ({kind:"bogo", title:"1+1 מתנה", qty:2, total:regular, cond:`בקנייה של 2 יחידות · ${until}`}),
    ];
    for(let i=0;i<4;i++){
      const d = kinds[Math.floor(r()*kinds.length)]();
      if(d){ d.perUnit = d.total/d.qty; if(d.perUnit < regular-0.01){ d.chainId = chain.id; return d; } }
    }
    return null;
  },
  offerAt(p, b, day=today){
    const rb = rng(hash(`br|${p.code}|${b.id}`));
    const regular = this.regular(p, b.chain, day) + (rb() < 0.25 ? 0.5 : 0);
    return {branch:b, regular, deal:this.deal(p, b.chain, day, regular), inStock: rb() > 0.06};
  },
};
// האם המבצע רלוונטי למשתמש (מועדון / סכום מינימום) במוצר בודד
function dealUsable(d){
  if(!d) return false;
  if(d.club && !settings.clubs.includes(d.chainId)) return false;
  if(d.minBasket && !settings.bigBasket) return false;
  return true;
}
const unitEffective = o => !o.inStock ? Infinity : dealUsable(o.deal) ? Math.min(o.regular, o.deal.perUnit) : o.regular;
const travelCost = d => (settings.travel && d >= 0.8) ? 2*d*settings.perKm : 0;
const unitLabel = p => p.unit.startsWith("100") ? `ל-${p.unit}` : `ל${p.unit}`;

/* ======================= PRODUCT LOOKUP ======================= */
const norm = s => (s||"").replace(/[׳'"״\-]/g,"").replace(/\s+/g," ").trim().toLowerCase();
function searchCatalog(q){
  const words = norm(q).split(" ").filter(Boolean); if(!words.length) return [];
  return CATALOG.map(p=>{
      const hay = norm(`${p.name} ${p.brand} ${p.tags} ${CATEGORIES[p.cat]}`);
      const hits = words.filter(w=>hay.includes(w)).length;
      return {p, s: hits===words.length ? hits*2 + (norm(p.name).startsWith(words[0])?1:0) : hits};
    }).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).map(x=>x.p);
}
async function lookupBarcode(code){
  const known = productByCode(code); if(known) return known;
  let p = {code, name:"מוצר בברקוד " + code, brand:"", size:"", unit:"יחידה", qty:1, base: 6 + (hash(code)%3000)/100, emoji:"🛒", cat:"pantry", unknown:true};
  try{
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_he,brands,quantity,image_front_small_url`, {signal:AbortSignal.timeout(7000)});
    const j = await r.json();
    if(j.status===1 && j.product){
      const x=j.product;
      p = {...p, name: x.product_name_he || x.product_name || p.name, brand:(x.brands||"").split(",")[0], size:x.quantity||"", image:x.image_front_small_url||null, unknown:false, external:true};
    }
  }catch{}
  const extra = store.get("extra",{}); extra[code]=p; store.set("extra", extra);
  return p;
}

/* ======================= NAVIGATION ======================= */
const VIEWS = ["home","pick","product","list","settings"];
function go(id){
  VIEWS.forEach(v=>$("#"+v).classList.toggle("hidden", v!==id));
  const tab = id==="list" ? "list" : id==="settings" ? "settings" : "home";
  $$("[data-tab]").forEach(b=> b.dataset.tab===tab ? b.setAttribute("aria-current","page") : b.removeAttribute("aria-current"));
  window.scrollTo(0,0);
  if(id==="list") renderList();
  if(id==="settings") renderSettings();
}
$$("[data-tab]").forEach(b=>b.onclick=()=>go(b.dataset.tab));
$$("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go));
function refresh(){
  if(!$("#product").classList.contains("hidden")) renderProduct();
  if(!$("#list").classList.contains("hidden")) renderList();
}

/* ======================= HOME ======================= */
function chip(p, el){ const c=document.createElement("button"); c.className="chip"; c.textContent=`${p.emoji} ${p.name}${p.brand?" · "+p.brand:""}`; c.onclick=()=>openProduct(p); el.appendChild(c); }
POPULAR.forEach(code=>chip(productByCode(code), $("#popular")));
Object.entries(CATEGORIES).forEach(([id,label])=>{
  const c=document.createElement("button"); c.className="chip"; c.textContent=label;
  c.onclick=()=>showPick(CATALOG.filter(p=>p.cat===id), label); $("#cats").appendChild(c);
});
$("#suggest").innerHTML = CATALOG.map(p=>`<option value="${esc(p.name+" "+p.brand)}">`).join("");
function renderRecent(){
  const r = store.get("recent",[]).map(productByCode).filter(Boolean);
  $("#recentCard").classList.toggle("hidden", !r.length);
  $("#recent").innerHTML=""; r.forEach(p=>chip(p, $("#recent")));
}
function remember(p){ store.set("recent", [p.code, ...store.get("recent",[]).filter(c=>c!==p.code)].slice(0,10)); renderRecent(); }
renderRecent();

$("#searchForm").onsubmit = async e=>{
  e.preventDefault(); const q=$("#q").value.trim(); if(!q) return; $("#q").blur();
  if(/^\d{8,14}$/.test(q)) return openProduct(await lookupBarcode(q));
  const found = searchCatalog(q);
  const exact = found.find(p=>norm(p.name+" "+p.brand)===norm(q));
  if(exact || found.length===1) return openProduct(exact || found[0]);
  showPick(found, found.length ? `נמצאו ${found.length} מוצרים עבור "${q}"` : `לא נמצאו מוצרים עבור "${q}". אולי אחד מאלה?`);
};
function productButton(p, onClick, extra=""){
  const b=document.createElement("button");
  b.innerHTML=`<span class="e">${p.emoji}</span><span style="flex:1"><b>${esc(p.name)}</b><br><small>${esc([p.brand,p.size].filter(Boolean).join(" · "))}</small></span>${extra}`;
  b.onclick=onClick; return b;
}
function showPick(items, title, photoUrl){
  $("#pickTitle").textContent = title;
  $("#photoPreview").classList.toggle("hidden", !photoUrl);
  if(photoUrl) $("#photoPreview").src = photoUrl;
  const body=$("#pickBody"); body.innerHTML="";
  (items.length ? items : POPULAR.map(productByCode)).forEach(p=>body.appendChild(productButton(p, ()=>openProduct(p))));
  go("pick");
}

/* ======================= PRODUCT VIEW ======================= */
function openProduct(p){ current=p; curQty=1; showAll=false; $("#pQty").textContent="1"; remember(p); go("product"); renderProduct(); }
$$("[data-step]").forEach(b=>b.onclick=()=>{ curQty=Math.max(1, Math.min(99, curQty + +b.dataset.step)); $("#pQty").textContent=curQty; });
$("#addToList").onclick = ()=>{ addToList(current.code, curQty); toast(`נוסף לרשימה: ${current.name} ×${curQty}`); };
$("#sortSel").onchange = e=>{ sortBy=e.target.value; if(sortBy==="total" && !settings.travel) toast("כדי לחשב עלות נסיעה, הפעילו אותה בהגדרות. בינתיים מחושב לפי ₪1 לק״מ.", 3500); renderProduct(); };
$("#radiusSel").onchange = e=>{ settings.radius=+e.target.value; saveSettings(); showAll=false; renderProduct(); };
$("#openOnly").onchange = e=>{ openOnly=e.target.checked; renderProduct(); };
$$("[data-view]").forEach(b=>b.onclick=()=>{ viewMode=b.dataset.view; $$("[data-view]").forEach(x=>x.setAttribute("aria-pressed", x===b)); renderProduct(); });

function offersFor(p, radius){
  const branches = branchesAround(here, radius);
  return branches.map(b=>{ const o=PriceModel.offerAt(p,b); o.effective=unitEffective(o); o.open=openInfo(b);
    o.travel = settings.travel ? travelCost(b.distance) : (b.distance>=0.8 ? 2*b.distance*1.0 : 0); return o; });
}
function renderProduct(){
  const p=current; if(!p) return;
  $("#radiusSel").value = String(settings.radius);
  $("#pImg").innerHTML = p.image ? `<img src="${esc(p.image)}" alt="">` : p.emoji;
  $("#pName").textContent = p.name;
  $("#pMeta").textContent = [p.brand, p.size, CATEGORIES[p.cat], "ברקוד " + p.code].filter(Boolean).join(" · ");

  let offers = offersFor(p, settings.radius);
  const avail = offers.filter(o=>o.inStock && o.effective<Infinity);
  if(openOnly) offers = offers.filter(o=>o.open.open);
  const S = {
    effective:(a,b)=> (b.inStock-a.inStock) || a.effective-b.effective || a.branch.distance-b.branch.distance,
    total:(a,b)=> (b.inStock-a.inStock) || (a.effective+a.travel/Math.max(1,curQty)) - (b.effective+b.travel/Math.max(1,curQty)),
    distance:(a,b)=> (b.inStock-a.inStock) || a.branch.distance-b.branch.distance,
    deals:(a,b)=> (b.inStock-a.inStock) || (dealUsable(b.deal)-dealUsable(a.deal)) || (!!b.deal-!!a.deal) || a.effective-b.effective,
  };
  offers.sort(S[sortBy]);

  // summary
  let insight = "";
  if(avail.length){
    const min=Math.min(...avail.map(o=>o.effective)), max=Math.max(...avail.map(o=>o.regular));
    $("#sMin").textContent=ils(min); $("#sMax").textContent=ils(max);
    $("#sSave").textContent = `${ils(max-min)} (${Math.round((1-min/max)*100)}%)`;
    const cheapest = avail.reduce((a,b)=>a.effective<=b.effective?a:b);
    const nearest = avail.reduce((a,b)=>a.branch.distance<=b.branch.distance?a:b);
    if(cheapest!==nearest){
      const saving = (nearest.effective - cheapest.effective)*curQty;
      const extraTravel = Math.max(0, 2*(cheapest.branch.distance - nearest.branch.distance)*(settings.travel?settings.perKm:1));
      insight = saving > extraTravel + 1
        ? `💡 נסיעה ל${cheapest.branch.chain.name} (${fmtDist(cheapest.branch.distance)}) חוסכת ${ils(saving)} לעומת החנות הקרובה, ${nearest.branch.chain.name}.`
        : `💡 ההפרש קטן: לא כדאי לנסוע רחוק בשביל מוצר אחד. החנות הקרובה, ${nearest.branch.chain.name} (${fmtDist(nearest.branch.distance)}), מספיק טובה.`;
    } else insight = `💡 החנות הקרובה ביותר, ${cheapest.branch.chain.name}, היא גם הזולה ביותר. מצוין!`;
    const clubMissed = avail.filter(o=>o.deal && o.deal.club && !settings.clubs.includes(o.deal.chainId) && o.deal.perUnit < min);
    if(clubMissed.length) insight += ` עם ${clubMissed[0].branch.chain.club} המחיר יורד ל-${ils(clubMissed[0].deal.perUnit)}.`;
  } else { $("#sMin").textContent=$("#sMax").textContent=$("#sSave").textContent="—"; insight="אין חנויות עם המוצר במלאי ברדיוס הזה."; }
  $("#pInsight").textContent = insight;

  renderChart(p, offers.map(o=>o.branch.chain.id));
  renderAlternatives(p, avail);

  // list / map
  $("#storeList").classList.toggle("hidden", viewMode!=="list");
  $("#mapWrap").classList.toggle("hidden", viewMode!=="map");
  const bestId = avail.length ? [...avail].sort(S.effective)[0].branch.id : null;
  if(viewMode==="list"){
    const shown = showAll ? offers : offers.slice(0,12);
    $("#storeList").innerHTML = shown.length ? shown.map(o=>storeCard(o, p, o.branch.id===bestId)).join("") +
      (offers.length>shown.length ? `<button class="btn ghost more" id="moreBtn">הצגת עוד ${offers.length-shown.length} חנויות</button>` : "")
      : `<div class="card" style="text-align:center">אין חנויות שמתאימות לסינון. נסו להגדיל את הרדיוס.</div>`;
    const mb=$("#moreBtn"); if(mb) mb.onclick=()=>{ showAll=true; renderProduct(); };
  } else renderMap(offers, p, bestId);

  $("#dataNotice").textContent = (p.unknown ? "המוצר לא נמצא במאגר, לכן המחירים הם הערכה בלבד. " : "") +
    "גרסת הדגמה: שמות הרשתות, המחירים והמבצעים בדויים. המרחקים מחושבים מהמיקום שלך (" + here.label + ").";
}
function navLinks(b){
  const ll=`${b.lat.toFixed(5)},${b.lon.toFixed(5)}`;
  return `<a href="https://waze.com/ul?ll=${ll}&navigate=yes" target="_blank" rel="noopener">Waze</a> · <a href="https://www.google.com/maps/dir/?api=1&destination=${ll}" target="_blank" rel="noopener">מפות</a>`;
}
function storeCard(o, p, best){
  const b=o.branch, d=o.deal, usable=dealUsable(d), discounted = o.effective < o.regular - 0.001;
  let dealHtml = "";
  if(d && o.inStock){
    const why = d.club && !usable ? " · לא חבר/ה במועדון (אפשר לסמן בהגדרות)" : d.minBasket && !usable ? " · לא נכלל בחישוב (ראו הגדרות)" : "";
    dealHtml = `<div class="deal ${usable?"":"off"}">🏷️ <b>מבצע: ${esc(d.title)}</b>
      <span class="cond">תנאי: ${esc(d.cond)}${d.qty>1?` · יוצא ${ils(d.perUnit)} ליחידה`:""}${why}</span></div>`;
  }
  return `<div class="store ${best?"best":""} ${o.inStock?"":"out"}">
    ${best?'<span class="badge">הכי משתלם</span>':""}
    <div class="row">
      <div class="logo" style="background:${b.chain.color}">${b.chain.name[0]}</div>
      <div>
        <div class="name">${esc(b.chain.name)}</div>
        <div class="addr">${esc(b.address)}</div>
        <span class="dist">📍 ${fmtDist(b.distance)} · ${howFar(b.distance)}</span>
      </div>
      <div class="price">${o.inStock ? `
        <div class="now">${ils(o.effective)}</div>
        ${discounted ? `<div class="was">${ils(o.regular)}</div><div class="tag">${d.qty>1?"ליחידה במבצע":"במבצע"}</div>` : ""}
        <div class="unit">${ils(o.effective/p.qty)} ${unitLabel(p)}</div>
        ${sortBy==="total" && o.travel ? `<div class="unit">+ ${ils(o.travel)} נסיעה</div>` : ""}` : `<div class="unit">אזל במלאי</div>`}
      </div>
    </div>
    ${dealHtml}
    <div class="foot"><span class="${o.open.open?"open":"closed"}">${o.open.text}</span><span>${navLinks(b)}</span></div>
  </div>`;
}

// ---------- price history chart ----------
function renderChart(p, chainIds){
  const chains = [...new Set(chainIds)].map(chainById);
  const el=$("#chart");
  if(!chains.length){ el.innerHTML=""; $("#chartNote").textContent=""; return; }
  const days=[]; for(let d=today-59; d<=today; d++) days.push(d);
  const vals = days.map(d=>Math.min(...chains.map(c=>{
    const reg=PriceModel.regular(p,c,d), deal=PriceModel.deal(p,c,d,reg);
    return deal && !deal.club && !deal.minBasket ? Math.min(reg, deal.perUnit) : reg; })));
  const W=el.clientWidth||320, H=150, padL=38, padR=8, padT=14, padB=22;
  const lo=Math.min(...vals), hi=Math.max(...vals), span=(hi-lo)||1;
  const x=i=>padL + i*(W-padL-padR)/(days.length-1);
  const y=v=>padT + (1-(v-lo)/span)*(H-padT-padB);
  const pts=vals.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`);
  const last=vals.length-1;
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="מחיר זול ביותר באזור ב-60 הימים האחרונים">
    <line class="grid" x1="${padL}" x2="${W-padR}" y1="${y(hi)}" y2="${y(hi)}"/>
    <line class="grid" x1="${padL}" x2="${W-padR}" y1="${y(lo)}" y2="${y(lo)}"/>
    <text class="axis" x="${padL-6}" y="${y(hi)+4}" text-anchor="end">${ils(hi)}</text>
    <text class="axis" x="${padL-6}" y="${y(lo)+4}" text-anchor="end">${ils(lo)}</text>
    <text class="axis" x="${padL}" y="${H-4}" text-anchor="start">${dayStr(days[0])}</text>
    <text class="axis" x="${W-padR}" y="${H-4}" text-anchor="end">היום</text>
    <polygon class="area" points="${x(0)},${y(lo)} ${pts.join(" ")} ${x(last)},${y(lo)}"/>
    <polyline class="line" points="${pts.join(" ")}"/>
    <circle class="dot" cx="${x(last)}" cy="${y(vals[last])}" r="4.5"/>
    <line class="cross" id="cross" y1="${padT}" y2="${H-padB}" style="display:none"/>
    <circle class="dot" id="hdot" r="4.5" style="display:none"/>
    <rect id="hit" x="0" y="0" width="${W}" height="${H}" fill="transparent"/>
  </svg><div class="tip" id="tip" style="display:none"></div>`;
  const svg=el.querySelector("svg"), tip=$("#tip"), cross=$("#cross"), hdot=$("#hdot");
  const move = ev=>{
    const r=svg.getBoundingClientRect(), px=(ev.touches?ev.touches[0].clientX:ev.clientX)-r.left;
    const i=Math.max(0,Math.min(last, Math.round((px*W/r.width - padL)/((W-padL-padR)/last))));
    cross.setAttribute("x1",x(i)); cross.setAttribute("x2",x(i)); cross.style.display="";
    hdot.setAttribute("cx",x(i)); hdot.setAttribute("cy",y(vals[i])); hdot.style.display="";
    tip.style.display=""; tip.style.left=(x(i)*r.width/W)+"px"; tip.textContent=`${dayStr(days[i])} · ${ils(vals[i])}`;
  };
  const leave=()=>{ cross.style.display=hdot.style.display=tip.style.display="none"; };
  svg.addEventListener("pointermove", move); svg.addEventListener("pointerdown", move); svg.addEventListener("pointerleave", leave);
  svg.addEventListener("touchmove", move, {passive:true}); svg.addEventListener("touchend", leave);

  const avg=sum(vals)/vals.length, now=vals[last], pct=Math.round((now/avg-1)*100);
  let verdict;
  if(now <= lo + 0.01) verdict = "🟢 זה המחיר הנמוך ביותר ב-60 הימים האחרונים. זמן מצוין לקנות.";
  else if(pct <= -4) verdict = `🟢 המחיר נמוך ב-${-pct}% מהממוצע. זמן טוב לקנות.`;
  else if(pct >= 4) verdict = `🟠 המחיר גבוה ב-${pct}% מהממוצע. אם אפשר, כדאי לחכות למבצע (הנמוך ביותר היה ${ils(lo)}).`;
  else verdict = "⚪ המחיר קרוב לממוצע של התקופה.";
  $("#chartNote").textContent = `המחיר הזול ביותר באזור בכל יום (כולל מבצעים פתוחים לכולם). נמוך: ${ils(lo)} · ממוצע: ${ils(avg)} · גבוה: ${ils(hi)}. ${verdict}`;
}

// ---------- cheaper alternatives ----------
function renderAlternatives(p, avail){
  const box=$("#alts"); box.innerHTML="";
  if(!avail.length){ $("#altCard").classList.add("hidden"); return; }
  const myBest = Math.min(...avail.map(o=>o.effective))/p.qty;
  const branches = avail.map(o=>o.branch);
  const alts = CATALOG.filter(a=>a.cat===p.cat && a.code!==p.code && a.unit===p.unit).map(a=>{
    const best = Math.min(...branches.map(b=>unitEffective(PriceModel.offerAt(a,b))));
    return {a, unit: best/a.qty, best};
  }).filter(x=>x.unit < myBest*0.97 && isFinite(x.best)).sort((x,y)=>x.unit-y.unit).slice(0,3);
  $("#altCard").classList.toggle("hidden", !alts.length);
  alts.forEach(({a,unit,best})=>box.appendChild(productButton(a, ()=>openProduct(a),
    `<span style="text-align:left"><b>${ils(best)}</b><br><small>${ils(unit)} ${unitLabel(a)} · זול ב-${Math.round((1-unit/myBest)*100)}%</small></span>`)));
}

// ---------- map ----------
let L_ = null, map = null, layer = null;
function loadLeaflet(){
  if(window.L) return Promise.resolve(window.L);
  return new Promise((ok,fail)=>{
    const css=document.createElement("link"); css.rel="stylesheet"; css.href="vendor/leaflet.css"; document.head.appendChild(css);
    const s=document.createElement("script"); s.src="vendor/leaflet.js"; s.onload=()=>ok(window.L); s.onerror=fail; document.head.appendChild(s);
  });
}
async function renderMap(offers, p, bestId){
  try{ L_ = await loadLeaflet(); }catch{ $("#map").innerHTML='<p class="empty">לא ניתן לטעון את המפה. בדקו את החיבור לאינטרנט.</p>'; return; }
  if(!map){
    map = L_.map("map", {zoomControl:true, attributionControl:true});
    L_.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {maxZoom:19, attribution:"© OpenStreetMap"}).addTo(map);
    layer = L_.layerGroup().addTo(map);
  }
  layer.clearLayers();
  L_.marker([here.lat, here.lon], {icon:L_.divIcon({className:"", html:'<div class="me-dot"></div>', iconSize:[16,16], iconAnchor:[8,8]})}).addTo(layer).bindPopup("את/ה כאן");
  const pts=[[here.lat,here.lon]];
  offers.filter(o=>o.inStock).forEach(o=>{
    const b=o.branch; pts.push([b.lat,b.lon]);
    const icon=L_.divIcon({className:"pin"+(b.id===bestId?" best":""), html:`<span style="border-color:${b.chain.color}">${ils(o.effective)}</span>`, iconSize:null});
    L_.marker([b.lat,b.lon], {icon, zIndexOffset: b.id===bestId?1000:0}).addTo(layer)
      .bindPopup(`<div dir="rtl" style="font-family:inherit"><b>${esc(b.chain.name)}</b><br>${esc(b.address)} · ${fmtDist(b.distance)}<br>
        <b>${ils(o.effective)}</b>${o.deal?`<br>🏷️ ${esc(o.deal.title)}<br><small>${esc(o.deal.cond)}</small>`:""}<br>${o.open.text}<br>${navLinks(b)}</div>`);
  });
  setTimeout(()=>{ map.invalidateSize(); map.fitBounds(pts, {padding:[30,30], maxZoom:15}); }, 50);
}

/* ======================= SHOPPING LIST ======================= */
function saveList(){ store.set("list", list); const n=sum(list.map(i=>i.qty)); $("#listCount").textContent=n; $("#listCount").classList.toggle("hidden", !n); }
function addToList(code, qty=1){ const it=list.find(i=>i.code===code); if(it) it.qty=Math.min(99,it.qty+qty); else list.push({code, qty}); saveList(); }
saveList();
$("#listAdd").onsubmit = async e=>{
  e.preventDefault(); const q=$("#lq").value.trim(); if(!q) return;
  let p = /^\d{8,14}$/.test(q) ? await lookupBarcode(q) : null;
  if(!p){ const f=searchCatalog(q); p = f.find(x=>norm(x.name+" "+x.brand)===norm(q)) || f[0]; }
  if(!p) return toast("לא נמצא מוצר כזה");
  addToList(p.code); $("#lq").value=""; renderList(); toast("נוסף: "+p.name);
};
$("#clearList").onclick = ()=>{ if(list.length && confirm("לנקות את כל הרשימה?")){ list=[]; saveList(); renderList(); } };
$("#shareList").onclick = async ()=>{
  if(!list.length) return toast("הרשימה ריקה");
  const text = "רשימת קניות (יוסף חסוך לי):\n" + list.map(i=>{ const p=productByCode(i.code); return `• ${p.name} ${p.brand||""} ×${i.qty}`; }).join("\n");
  try{ if(navigator.share) await navigator.share({text}); else { await navigator.clipboard.writeText(text); toast("הרשימה הועתקה"); } }catch{}
};

function lineCost(o, qty, regularSubtotal){
  const reg=o.regular*qty, d=o.deal;
  if(!d) return {cost:reg};
  if(d.club && !settings.clubs.includes(d.chainId)) return {cost:reg, note:`מחיר מועדון ${ils(d.perUnit)} (למחזיקי ${chainById(d.chainId).club})`};
  if(d.minBasket && regularSubtotal < d.minBasket) return {cost:reg, note:`מבצע בקנייה מעל ${ils(d.minBasket)} · חסרים ${ils(d.minBasket-regularSubtotal)}`};
  if(d.qty>1){
    const sets=Math.floor(qty/d.qty);
    if(!sets) return {cost:reg, note:`${d.title}: הוסיפו עוד ${d.qty-qty} כדי ליהנות מהמבצע`};
    return {cost: sets*d.total + (qty-sets*d.qty)*o.regular, applied:d.title};
  }
  const n = Math.min(qty, d.limit||qty);
  return {cost: n*d.total + (qty-n)*o.regular, applied:d.title};
}
function basketAt(b, items){
  const lines=[], missing=[];
  items.forEach(({p,qty})=>{ const o=PriceModel.offerAt(p,b); if(!o.inStock) missing.push(p); else lines.push({p,qty,o}); });
  const regularSubtotal = sum(lines.map(l=>l.o.regular*l.qty));
  lines.forEach(l=>Object.assign(l, lineCost(l.o, l.qty, regularSubtotal)));
  const total = sum(lines.map(l=>l.cost));
  return {b, lines, missing, total, regularSubtotal, saved: regularSubtotal-total, travel: travelCost(b.distance), open: openInfo(b)};
}
function renderList(){
  const box=$("#listItems");
  const items = list.map(i=>({p:productByCode(i.code), qty:i.qty})).filter(i=>i.p);
  box.innerHTML = items.length ? "" : '<p class="empty">הרשימה ריקה. הוסיפו מוצרים מעמוד המוצר, בחיפוש למטה, או בסריקה רצופה של ברקודים.</p>';
  items.forEach(({p,qty})=>{
    const row=document.createElement("div"); row.className="item";
    row.innerHTML=`<span class="e">${p.emoji}</span><span class="t"><b>${esc(p.name)}</b><small>${esc([p.brand,p.size].filter(Boolean).join(" · "))}</small></span>
      <div class="stepper"><button data-d="1" aria-label="הוספה">+</button><span>${qty}</span><button data-d="-1" aria-label="הפחתה">−</button></div>
      <button class="x" aria-label="הסרה">✕</button>`;
    row.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{ const it=list.find(i=>i.code===p.code); it.qty=Math.max(1,Math.min(99,it.qty + +b.dataset.d)); saveList(); renderList(); });
    row.querySelector(".x").onclick=()=>{ list=list.filter(i=>i.code!==p.code); saveList(); renderList(); };
    row.querySelector(".t").onclick=()=>openProduct(p);
    box.appendChild(row);
  });
  renderBasket(items);
}
function renderBasket(items){
  const out=$("#basketResults");
  if(!items.length){ out.innerHTML=""; return; }
  const baskets = branchesAround(here, settings.radius).map(b=>basketAt(b, items));
  if(!baskets.length){ out.innerHTML=`<div class="card empty">אין חנויות ברדיוס ${settings.radius} ק״מ. אפשר להגדיל אותו בעמוד מוצר.</div>`; return; }
  const score = k => k.total + k.travel + k.missing.length*1000;
  baskets.sort((a,b)=>score(a)-score(b));
  const top = baskets.slice(0,5);
  const worstComplete = baskets.filter(k=>!k.missing.length).reduce((m,k)=>Math.max(m,k.total), 0);

  // הכי משתלם: פיצול בין שתי חנויות
  let split=null;
  const cand = baskets.slice(0,14);
  for(let i=0;i<cand.length;i++) for(let j=i+1;j<cand.length;j++){
    const A=cand[i], B=cand[j]; let total=0, ok=true; const pick=[];
    items.forEach(({p})=>{
      const la=A.lines.find(l=>l.p.code===p.code), lb=B.lines.find(l=>l.p.code===p.code);
      if(!la && !lb){ ok=false; return; }
      const use = !lb || (la && la.cost<=lb.cost) ? ["A",la] : ["B",lb];
      total += use[1].cost; pick.push({...use[1], at:use[0]});
    });
    if(!ok || pick.every(x=>x.at==="A") || pick.every(x=>x.at==="B")) continue;
    total += A.travel + B.travel;
    if(!split || total < split.total) split={A,B,total,pick};
  }
  const bestSingle = top[0];
  let html = `<h2 style="margin:4px 2px 10px">איפה הכי משתלם לקנות את כל הרשימה? (${settings.radius} ק״מ)</h2>`;
  top.forEach((k,idx)=>{
    const near = k.lines.filter(l=>l.note && l.note.startsWith("מבצע בקנייה מעל"));
    html += `<div class="store basket ${idx===0?"best":""}">
      ${idx===0?'<span class="badge">הסל הכי משתלם</span>':""}
      <div class="row">
        <div class="logo" style="background:${k.b.chain.color}">${k.b.chain.name[0]}</div>
        <div>
          <div class="name">${esc(k.b.chain.name)}</div>
          <div class="addr">${esc(k.b.address)}</div>
          <span class="dist">📍 ${fmtDist(k.b.distance)} · ${howFar(k.b.distance)}</span>
        </div>
        <div class="price"><div class="total">${ils(k.total)}</div>
          ${k.saved>0.01?`<div class="tag">חסכתם ${ils(k.saved)} במבצעים</div>`:""}
          ${k.travel?`<div class="unit">+ ${ils(k.travel)} נסיעה</div>`:""}
          ${worstComplete && !k.missing.length && worstComplete-k.total>0.5 ? `<div class="unit">זול ב-${ils(worstComplete-k.total)} מהיקר</div>`:""}
        </div>
      </div>
      ${k.missing.length?`<div class="warn" style="margin-top:8px">⚠️ חסר במלאי: ${k.missing.map(p=>esc(p.name)).join(", ")}</div>`:""}
      ${near.length?`<div class="deal" style="margin-top:8px">💡 ${esc(near[0].note)}: אם תוסיפו עוד מוצרים, המבצע על ${esc(near[0].p.name)} ייכנס לתוקף.</div>`:""}
      <details><summary>פירוט הסל</summary><table>
        ${k.lines.map(l=>`<tr><td>${esc(l.p.name)} ×${l.qty}${l.applied?`<span class="note">🏷️ ${esc(l.applied)}</span>`:""}${l.note?`<span class="note">${esc(l.note)}</span>`:""}</td><td class="num">${ils(l.cost)}</td></tr>`).join("")}
      </table></details>
      <div class="foot"><span class="${k.open.open?"open":"closed"}">${k.open.text}</span><span>${navLinks(k.b)}</span></div>
    </div>`;
  });
  if(split && split.total < score(bestSingle) - 3){
    const name = x => x==="A" ? split.A.b.chain.name : split.B.b.chain.name;
    html += `<div class="card split"><h2>✂️ חיסכון נוסף: פיצול בין שתי חנויות</h2>
      <p style="margin:0 0 6px">קנייה ב<b>${esc(split.A.b.chain.name)}</b> (${fmtDist(split.A.b.distance)}) וב<b>${esc(split.B.b.chain.name)}</b> (${fmtDist(split.B.b.distance)})
      תעלה <b>${ils(split.total)}</b>${settings.travel?" כולל נסיעה":""}, כלומר <b>${ils(score(bestSingle)-split.total)}</b> פחות מהסל הכי משתלם בחנות אחת.</p>
      <details><summary>מה לקנות איפה</summary><table>${split.pick.map(l=>`<tr><td>${esc(l.p.name)} ×${l.qty}</td><td>${esc(name(l.at))}</td><td class="num">${ils(l.cost)}</td></tr>`).join("")}</table></details>
      <p class="muted small" style="margin:8px 0 0">${settings.travel?"":"עלות הנסיעה לא נכללת. אפשר להפעיל אותה בהגדרות."}</p></div>`;
  }
  html += `<p class="notice">מבצעי מועדון נכללים רק ברשתות שסימנתם בהגדרות. מבצעים בתנאי סכום נבדקים מול סכום הסל בכל חנות.</p>`;
  out.innerHTML = html;
}

/* ======================= SETTINGS ======================= */
function renderSettings(){
  $("#setLoc").textContent = `${here.label}${here.acc?` · דיוק ${Math.round(here.acc)} מ׳`:""}`;
  $("#clubList").innerHTML = CHAINS.filter(c=>c.club).map(c=>`<label class="check"><input type="checkbox" value="${c.id}" ${settings.clubs.includes(c.id)?"checked":""}> ${esc(c.club)} <span class="muted small">(${esc(c.name)})</span></label>`).join("");
  $$("#clubList input").forEach(i=>i.onchange=()=>{ settings.clubs=$$("#clubList input").filter(x=>x.checked).map(x=>x.value); saveSettings(); });
  $("#travelOn").checked=settings.travel; $("#perKm").value=settings.perKm; $("#bigBasket").checked=settings.bigBasket;
}
$("#travelOn").onchange=e=>{ settings.travel=e.target.checked; saveSettings(); };
$("#perKm").onchange=e=>{ settings.perKm=Math.max(0, Math.min(5, +e.target.value||0)); saveSettings(); };
$("#bigBasket").onchange=e=>{ settings.bigBasket=e.target.checked; saveSettings(); };
$("#resetAll").onclick=()=>{ if(confirm("למחוק רשימה, היסטוריה, הגדרות ומיקום שמור?")){ Object.keys(localStorage).filter(k=>k.startsWith("yosef-")).forEach(k=>localStorage.removeItem(k)); location.reload(); } };

/* ======================= SCANNER ======================= */
const FORMATS = ["ean_13","ean_8","upc_a","upc_e","code_128"];
let stream=null, scanTimer=null, zxReader=null, scanTarget="view", lastCode="", lastAt=0, torchOn=false;
function loadZXing(){
  if(window.ZXing) return Promise.resolve(window.ZXing);
  return new Promise((ok,fail)=>{ const s=document.createElement("script"); s.src="vendor/zxing.min.js"; s.onload=()=>ok(window.ZXing); s.onerror=fail; document.head.appendChild(s); });
}
function decodeCanvas(reader, canvas){
  const ZX=window.ZXing;
  return reader.decodeBitmap(new ZX.BinaryBitmap(new ZX.HybridBinarizer(new ZX.HTMLCanvasElementLuminanceSource(canvas))));
}
async function nativeDetector(){
  if(!("BarcodeDetector" in window)) return null;
  try{ const sup=await BarcodeDetector.getSupportedFormats(); const f=FORMATS.filter(x=>sup.includes(x)); return f.length ? new BarcodeDetector({formats:f}) : null; }catch{ return null; }
}
async function onCode(code){
  const now=Date.now(); if(code===lastCode && now-lastAt<2500) return; lastCode=code; lastAt=now;
  if(navigator.vibrate) navigator.vibrate(60);
  if(scanTarget==="list"){
    const p=await lookupBarcode(code); addToList(p.code); $("#scanMsg").textContent=`✓ נוסף: ${p.name}. אפשר לסרוק את המוצר הבא`;
  } else { stopScan(); openProduct(await lookupBarcode(code)); }
}
async function startScan(target){
  scanTarget=target; lastCode="";
  if(!window.isSecureContext) return toast("המצלמה עובדת רק בכתובת https", 4000);
  $("#scanner").classList.remove("hidden");
  $("#scanMode").textContent = target==="list" ? "סריקה רצופה לרשימה" : "";
  $("#scanMsg").textContent="כוונו את המצלמה אל הברקוד";
  const video=$("#video");
  try{
    const det = await nativeDetector();
    stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment", width:{ideal:1280}, height:{ideal:720}}, audio:false});
    video.srcObject=stream; await video.play();
    const track=stream.getVideoTracks()[0], caps=track.getCapabilities ? track.getCapabilities() : {};
    $("#torchBtn").classList.toggle("hidden", !caps.torch);
    if(det){
      const tick=async()=>{ if(!stream) return; try{ const r=await det.detect(video); if(r.length) await onCode(r[0].rawValue); }catch{} if(stream) scanTimer=setTimeout(tick,160); };
      tick();
    } else {
      const ZX=await loadZXing();
      const hints=new Map(); hints.set(ZX.DecodeHintType.POSSIBLE_FORMATS,[ZX.BarcodeFormat.EAN_13,ZX.BarcodeFormat.EAN_8,ZX.BarcodeFormat.UPC_A,ZX.BarcodeFormat.UPC_E,ZX.BarcodeFormat.CODE_128]);
      zxReader=new ZX.BrowserMultiFormatReader(hints, 200);
      const canvas=document.createElement("canvas");
      const tick=async()=>{ if(!stream) return;
        try{
          if(video.videoWidth){ canvas.width=video.videoWidth; canvas.height=video.videoHeight; canvas.getContext("2d").drawImage(video,0,0);
            const res=decodeCanvas(zxReader, canvas); if(res) await onCode(res.getText()); }
        }catch{}
        if(stream) scanTimer=setTimeout(tick,220); };
      tick();
    }
  }catch(err){
    stopScan();
    toast(err && err.name==="NotAllowedError" ? "אין הרשאה למצלמה. אפשר לאשר אותה בהגדרות האתר, או לצלם תמונה / להקליד ברקוד." : "אין גישה למצלמה. אפשר לצלם תמונה או להקליד את מספר הברקוד.", 4500);
  }
}
function stopScan(){
  clearTimeout(scanTimer);
  if(zxReader){ try{ zxReader.reset(); }catch{} zxReader=null; }
  if(stream){ stream.getTracks().forEach(t=>t.stop()); stream=null; }
  $("#video").srcObject=null; torchOn=false; $("#torchBtn").setAttribute("aria-pressed","false");
  $("#scanner").classList.add("hidden");
  if(scanTarget==="list" && !$("#list").classList.contains("hidden")) renderList();
}
$$("[data-scan]").forEach(b=>b.onclick=()=>startScan(b.dataset.scan));
$("#scanClose").onclick=stopScan;
$("#torchBtn").onclick=async()=>{ try{ torchOn=!torchOn; await stream.getVideoTracks()[0].applyConstraints({advanced:[{torch:torchOn}]}); $("#torchBtn").setAttribute("aria-pressed", torchOn); }catch{} };

/* ======================= PHOTO ======================= */
$("#photoBtn").onclick=()=>$("#photoInput").click();
$("#photoInput").onchange=async e=>{
  const file=e.target.files[0]; e.target.value=""; if(!file) return;
  const url=URL.createObjectURL(file);
  $("#pickBody").innerHTML='<div class="spinner"></div>'; $("#pickTitle").textContent="מזהה את המוצר…";
  $("#photoPreview").src=url; $("#photoPreview").classList.remove("hidden"); go("pick");
  const code=await barcodeFromImage(url);
  if(code){ toast("זוהה ברקוד: "+code, 1500); return openProduct(await lookupBarcode(code)); }
  showPick([], "לא זוהה ברקוד בתמונה. נסו לצלם שוב כשהברקוד גלוי וממורכז, או בחרו מוצר:", url);
};
async function barcodeFromImage(url){
  const img=new Image(); img.src=url; try{ await img.decode(); }catch{ return null; }
  const det=await nativeDetector();
  if(det){ try{ const r=await det.detect(img); if(r.length) return r[0].rawValue; }catch{} }
  try{
    const ZX=await loadZXing();
    const hints=new Map(); hints.set(ZX.DecodeHintType.TRY_HARDER,true);
    const reader=new ZX.BrowserMultiFormatReader(hints);
    for(const size of [1600, 1000, 2400]){              // כמה גדלים משפרים זיהוי של ברקודים קטנים/גדולים
      const k=Math.min(1, size/Math.max(img.naturalWidth,img.naturalHeight));
      const c=document.createElement("canvas"); c.width=img.naturalWidth*k; c.height=img.naturalHeight*k; c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      try{ const res=decodeCanvas(reader, c); if(res) return res.getText(); }catch{}
    }
  }catch{}
  return null;
}

/* ======================= START ======================= */
initLocation();
if("serviceWorker" in navigator && location.protocol==="https:") navigator.serviceWorker.register("sw.js").catch(()=>{});
