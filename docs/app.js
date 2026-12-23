'use strict';
const $ = id => document.getElementById(id);
const codes = ['zh','nl','en'], params = new URLSearchParams(location.search);
let lang = codes.indexOf(params.get('lang'));
if (lang < 0) {
  try { lang = codes.indexOf(localStorage.getItem('language')); } catch {}
  lang = Math.max(0, lang);
}
const t = s => s.split('|')[lang];
const local = v => Array.isArray(v) ? v[lang] : v;
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt = s => esc(local(s)).replace(/(\d)\.(\d)/g, lang === 1 ? '$1,$2' : '$1.$2');
const euros = n => '€' + fmt((Math.round((n+1e-9)*100)/100).toFixed(2));
const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam'}).format(new Date());
const add = (day,n) => new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
const monday = add(today,-((new Date(today).getUTCDay()+6)%7));
const date = day => new Date(day).toLocaleDateString(['zh-CN','nl-NL','en-GB'][lang],{month:'short',day:'numeric',timeZone:'UTC'});
const range = (start,end) => date(start)+(end===start?'':' – '+date(end));
const passes = ['','Jumbo Extra’s','Lidl Plus','AH Bonuskaart'];
const shops = () => ['Jumbo','Lidl','ALDI','Albert Heijn',t('东方行 Amazing Oriental|Amazing Oriental|Amazing Oriental'),'Nettorama'];
const cats = () => ['冷藏纯牛奶|Verse melk|Fresh milk','冷藏原味酸奶|Naturel yoghurt|Plain yoghurt','面包|Brood|Bread','新鲜肉类|Vers vlees|Fresh meat','蔬菜|Groente|Vegetables','水果|Fruit|Fruit'].map(t);
const kinds = () => ['同类比价|Vergelijkbaar|Like for like','相似商品|Alternatieven|Similar items','规格不同|Andere maten|Different units'].map(t);
const unit = u => ({pc:t('个|stuk|pc'),loaf:t('条|brood|loaf')})[u] || u;
const price = p => p === '1+1' ? t('买一送一|1+1 gratis|Buy 1 get 1 free') :
  p.includes('%') ? esc(p.replace('减','−')) : (p.startsWith('减')?'−':p.startsWith('约')?'≈':'')+'€'+fmt(p.replace(/^[约减]/,''));
let data, week, compare;
const quantities = new Map();
const span = () => [data.weeks[week], add(data.weeks[week],6)];
function options(id,items,label) {
  const select=$(id), value=select.value;
  select.setAttribute('aria-label',label);
  select.innerHTML=[label,...items].map((s,i)=>'<option value="'+(i?i-1:'')+'">'+esc(s)+'</option>').join('');
  select.value=value;
  if(select.selectedIndex<0) select.selectedIndex=0;
}
function draw(){
  document.documentElement.lang=lang===0?'zh-Hans':codes[lang];
  $('title').textContent=t('荷兰超市门店优惠|Aanbiedingen in de winkel|Dutch supermarket deals');
  document.title=$('title').textContent+' · Marktmand';
  $('subtitle').textContent=t('只看门店 · 冷藏原味乳品、面包、鲜肉和果蔬|Alleen in de winkel · Verse naturel zuivel, brood, vlees, groente en fruit|In store only · Plain chilled dairy, bread, fresh meat, fruit and veg');
  document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.lang===lang));
  $('weeks').innerHTML=data.weeks.map((start,i)=>{
    const label=start===monday?t('本周|Deze week|This week'):start===add(monday,7)?t('下周|Volgende week|Next week'):t('往期|Archief|Archive');
    return '<button data-week="'+i+'" aria-pressed="'+(week===i)+'">'+label+'<small>'+range(start,add(start,6))+'</small></button>';
  }).join('');
  const [start,end]=span();
  const outdated=monday!==data.weeks[0];
  $('stamp').classList.toggle('warning',week===1 || outdated);
  $('stamp').textContent=[
    t('更新于 |Bijgewerkt op |Updated ')+data.updated,
    t('荷兰时间周一、周三 08:00 刷新|Ma en wo om 08.00 uur (NL)|Mon & Wed at 08:00 (NL)'),
    outdated?t('等待新一期更新，请核对有效日期。|Nieuwe editie volgt. Controleer de datums.|New edition pending. Check validity dates.'):'',
    week===1?local(data.preview):local(data.coverage||'')
  ].filter(Boolean).join(' · ');
  $('compare').textContent=t('跨店比价|Vergelijken|Compare');
  $('all').textContent=t('全部优惠|Alle acties|All deals');
  $('compare').setAttribute('aria-pressed',compare);
  $('all').setAttribute('aria-pressed',!compare);
  const days=Array.from({length:7},(_,i)=>add(start,i));
  options('date',days.map(day=>date(day)+' '+new Date(day).toLocaleDateString(['zh-CN','nl-NL','en-GB'][lang],{weekday:'short',timeZone:'UTC'})),t('整周|Hele week|All week'));
  options('shop',shops(),t('所有超市|Alle winkels|All stores'));
  options('cat',cats(),t('所有品类|Alle categorieën|All categories'));
  options('kind',kinds(),t('所有比价|Alle vergelijkingen|All comparisons'));
  $('kind').hidden=!compare;
  $('q').placeholder=t('搜索商品|Zoek een product|Search products');
  $('q').setAttribute('aria-label',$('q').placeholder);
  $('reset').textContent=t('重置|Herstel|Reset');
  $('netLabel').textContent=t('纳入 Nettorama 比价|Nettorama meetellen|Rank Nettorama');
  $('guide').hidden=compare;
  $('guide').textContent=t('点击商品查看超市页面。乳品只收录冷藏纯牛奶和原味酸奶。|Klik voor de winkelpagina. Zuivel omvat alleen verse melk en gekoelde naturel yoghurt.|Tap a product for its store page. Dairy includes only chilled plain milk and yoghurt.');
  $('credit').textContent=t('来源包括超市官网及|Bronnen zijn onder andere de winkels en|Sources include supermarket websites and');
  $('disclaimer').textContent=t('仅比较已核实的促销。图片供识别，库存、分店及会员条件以门店为准。|Alleen bekende acties zijn vergeleken. Afbeeldingen zijn indicatief. Voorraad en voorwaarden kunnen per filiaal verschillen.|Only verified offers are compared. Images are indicative. Stock and conditions may differ by store.');
  const url=new URL(location.href);
  url.searchParams.set('lang',codes[lang]);
  url.searchParams.set('week',start===add(monday,7)?'next':start===monday?'this':start);
  history.replaceState(null,'',url);
  render();
}
function link(r,cls){
  return '<a class="'+cls+'" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer"><img loading="lazy" class="photo" src="img/'+encodeURIComponent(r.img)+'" alt="">';
}
const small = content => '<small class="sub">'+content+'</small>';
const valid = r => {
  const phase=r.end<today?t('已结束|Afgelopen|Ended'):r.start>today?t('即将开始|Binnenkort|Upcoming'):'';
  return [phase?'<b>'+phase+'</b>':'',passes[r.passId],range(r.start,r.end)].filter(Boolean).join(' · ');
};
const rankable = r => r.shop!==5 || $('net').checked;
const countShops = items => new Set(items.map(i=>i.r.shop)).size;
function group(g,index,rows) {
  const items=g.items.filter(([id])=>rows.has(id)).map(([id,q,override,name,pack])=>{
    const r=rows.get(id);
    const total=override??Number(r.price.replace('约',''));
    const rate=g.kind===2 || q===null ? null : total/(q||1);
    return {r,id,q,total,rate,name:name||r.name,pack:pack||r.pack};
  });
  const eligible=items.filter(i=>rankable(i.r)&&i.rate!==null);
  const starts=eligible.map(i=>i.r.start).sort(),ends=eligible.map(i=>i.r.end).sort();
  const canRank=countShops(eligible)>1 && starts.at(-1)<=ends[0];
  const best=canRank?Math.min(...eligible.map(i=>i.rate)):null;
  const winners=eligible.filter(i=>canRank&&Math.abs(i.rate-best)<1e-7);
  items.sort((a,b)=>a.r.shop===5 && !rankable(a.r)?1:b.r.shop===5&&!rankable(b.r)?-1:(a.rate??Infinity)-(b.rate??Infinity));
  return {g,index,items,eligible,canRank,best,winners,extra:countShops(items.filter(i=>i.r.shop!==5))<2};
}
function calculator({index,g,canRank,eligible}){
  if (!canRank || !eligible.every(i=>i.q>0)) return '';
  const choices=['kg','L'].includes(g.unit)?[.25,.5,.75,1,1.5,2,2.5,3,4,5]:[1,2,3,4,5,6,8,10,12,16,20];
  const target=quantities.get(index);
  const costs=eligible.map(i=>({shop:i.r.shop,cost:Math.ceil(target/i.q-1e-8)*i.total,amount:Math.ceil(target/i.q-1e-8)*i.q})).sort((a,b)=>a.cost-b.cost);
  return '<label class="calc">'+t('至少买（按整组优惠估算）|Minstens (hele actiecombinaties)|At least (full deal bundles)')+
    ' <select data-quantity="'+index+'"><option value="">'+t('选数量|Kies aantal|Quantity')+'</option>'+
    choices.map(n=>'<option value="'+n+'" '+(n===target?'selected':'')+'>'+fmt(n)+' '+unit(g.unit)+'</option>').join('')+
    '</select><b>'+(target?costs.map(c=>shops()[c.shop]+' '+euros(c.cost)+' ('+fmt(+c.amount.toFixed(3))+' '+unit(g.unit)+')').join(' · '):'')+'</b></label>';
}
let byStore=true, modelsById=new Map();
const dialog=$('prices');
const icon = (path,size=16) => '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
const arrow=icon('M9 5l7 7-7 7',14);
const medal=icon('M4 6l4 4 4-6 4 6 4-4-2 11H6L4 6zm3 14h10',18);
const closeIcon=icon('M6 6l12 12M6 18L18 6',22);
const storeName=s=>s===4?t('东方行|Amazing Oriental|Amazing Oriental'):shops()[s];
const tied = m=>countShops(m.winners)>1;
const tieLabel=()=>t('并列|Gelijk|Tie');
const bestPrice=m=>euros(m.best)+'<span class="per">/'+unit(m.g.unit)+'</span>';
function pick(m,offer){
  const r=offer.r;
  const conditions=[];
  if(tied(m))conditions.push('<em>'+tieLabel()+'</em>');
  const [start,end]=span();
  if($('date').value===''&&(r.start>start||r.end<end)){
    conditions.push(range(r.start>start?r.start:start,r.end<end?r.end:end));
  }
  if(r.passId)conditions.push(['','Extra’s','Lidl Plus','Bonus'][r.passId]);
  const pack=fmt(offer.pack);
  if((offer.q>0 && offer.q!==1) || pack.includes('×')) conditions.push(pack);
  if(!offer.q)conditions.push(t('称重|Per gewicht|By weight'));
  return '<button class="pick" data-pick="'+m.index+'" aria-haspopup="dialog">'+
    '<img class="photo" src="img/'+encodeURIComponent(r.img)+'" alt="">'+
    '<span class="product"><b>'+esc(local(m.g.name))+'</b>'+
    (conditions.length?'<small>'+conditions.join(' · ')+'</small>':'')+'</span>'+
    '<span class="rate">'+bestPrice(m)+'</span>'+arrow+'</button>';
}
function overview(ranked){
  const stores=shops().map((_,s)=>{
    const entries=ranked.filter(m=>m.winners.some(i=>i.r.shop===s));
    return {s,entries};
  }).filter(x=>x.entries.length).sort((a,b)=>(a.s===5)-(b.s===5)||b.entries.length-a.entries.length);
  const title=t('去哪买最划算|Beste prijzen|Best buys');
  const subtitle=t('各店单价最低的同类商品。点商品查看其他超市的价格。|Laagste prijs per eenheid. Tik voor alle prijzen.|Lowest unit prices for comparable items. Tap to see all prices.');
  const buttons=['按超市|Per winkel|By store','看明细|Details|Details'].map((v,n)=>
    '<button data-layout="'+n+'" aria-pressed="'+(byStore===(n===0))+'">'+t(v)+'</button>').join('');
  const head='<div class="summary-head"><h2>'+title+'<small>'+ranked.length+t(' 种| st.| items')+'</small></h2><div class="switch">'+buttons+'</div></div>';
  if(!byStore)return head+'<div class="grid">'+ranked.map(m=>card(m)).join('')+'</div>';
  const content=stores.map(({s,entries})=>{
    return '<section class="shop-box shop-'+s+'"><h3><span class="dot"></span>'+esc(storeName(s))+
      '<small>'+entries.length+t(' 种| st.| items')+'</small></h3>'+
      entries.map(m=>pick(m,m.winners.find(i=>i.r.shop===s))).join('')+'</section>';
  }).join('');
  return head+'<p class="hint">'+subtitle+'</p><div class="stores">'+content+'</div>';
}
function showPrices(m){
  if(!m)return;
  dialog.innerHTML=card(m,true);
  for(const image of dialog.querySelectorAll('img'))image.loading='eager';
  dialog.showModal();
  dialog.scrollTop=0;
}
dialog.addEventListener('click',e=>{
  if(e.target.closest('[data-dismiss]')||e.target===dialog)dialog.close();
});
dialog.addEventListener('close',()=>{if(!dialog.open)dialog.replaceChildren();});
function filterCaption(){
  const n=['shop','cat',...(compare?['kind']:[])].filter(id=>$(id).value!=='').length+
    ['p1','p2','p3'].filter(id=>!$(id).checked).length+Number($('net').checked);
  $('filterToggle').innerHTML=icon('M3 7h6m4 0h8M3 17h11m4 0h3M9 4v6m9 4v6')+t('筛选|Filters|Filters')+(n?' ('+n+')':'');
}

function card(model,modal=false){
  const {g,index,items,canRank,best,winners,eligible}=model;
  const bestStores=new Set(winners.map(i=>i.r.shop));
  const next=eligible.filter(i=>!bestStores.has(i.r.shop)).sort((a,b)=>a.rate-b.rate)[0];
  const comparison=canRank&&g.kind===0;
  let leader=g.kind===2?kinds()[2]:t('仅供参考|Ter informatie|Reference only');
  if(comparison)leader=[...bestStores].map(storeName).join(' / ')+' · '+bestPrice(model);
  const close=modal?'<button data-dismiss aria-label="'+t('关闭|Sluiten|Close')+'" autofocus>'+closeIcon+'</button>':'';
  let saving='';
  if(comparison && next && !tied(model) && next.rate-best>=.005){
    const other=esc(storeName(next.r.shop));
    const gap=euros(next.rate-best)+'/'+unit(g.unit);
    saving='<div class="saving">'+local(['比 '+other+' 省 '+gap,gap+' goedkoper dan '+other,'Save '+gap+' vs '+other])+'</div>';
  }
  const head='<div class="cap"><h3 '+(modal?'id="priceTitle"':'')+'>'+esc(local(g.name))+'</h3>'+
    (modal?close:'<span>'+leader+'</span>')+'</div>';
  return '<article '+(modal?'':'id="g'+index+'" ')+'class="deal '+['','similar','mixed'][g.kind]+'">'+head+
    items.map(i=>{
      const {r,rate}=i;
      const win=comparison&&winners.includes(i);
      const comparable=rate!==null&&canRank&&rankable(r);
      const badge=!rankable(r)?t('补充参考|Extra|Reference'):win?(tied(model)?t('并列最低|Gedeeld laagste|Joint lowest'):t('最低单价|Laagste prijs|Best unit price')):comparable&&rate>best?'+'+euros(rate-best)+'/'+unit(g.unit):'';
      return link(r,'offer'+(win?' win':'')+(!rankable(r)?' net':''))+'<div><strong class="retailer">'+esc(storeName(r.shop))+' ↗</strong><br>'+esc(local(i.name))+
        small(fmt(i.pack)+' · '+(i.q===0||!Number.isFinite(i.total)||r.price.startsWith('约')?price(r.price):euros(i.total)))+small(valid(r))+
        small(esc(local(r.terms)))+'</div><div class="money"><strong>'+(rate===null?price(r.price):euros(rate)+'/'+unit(g.unit))+'</strong>'+(win?'<span class="best-tag">'+medal+badge+'</span>'+saving:small(badge))+'</div></a>';
    }).join('')+'<div class="tail">'+esc(local(g.note))+calculator(model)+'</div></article>';
}
function item(id,r,models){
  const jumps=models.filter(m=>m.items.some(i=>i.id===id)).map(m=>'<button data-jump="'+m.index+'" aria-haspopup="dialog">'+t('比价|Vergelijk|Compare')+' · '+esc(local(m.g.name))+'</button>').join(' ');
  return '<div class="item">'+link(r,'desc')+'<div><strong>'+esc(local(r.name))+' ↗</strong>'+
    (lang===1?'':small(esc(r.name[1])))+small(cats()[r.cat])+'</div></a><div><strong class="price">'+price(r.price)+'</strong>'+small(fmt(r.pack))+'</div><div>'+
    (r.unit==='—'?'':'€'+fmt(r.unit))+(r.old==='—'?'':small(t('原价 |Van |Was ')+fmt(r.old)))+'</div><div>'+valid(r)+small(esc(local(r.terms)))+jumps+'</div></div>';
}
const norm = v=>String(v).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
function render(){
  const [start,end]=span(), day=$('date').value===''?'':add(start,+$('date').value);
  const shop=$('shop').value, cat=$('cat').value, kind=$('kind').value, q=norm($('q').value.trim());
  const rows=new Map(Object.entries(data.rows).filter(([,r])=>r.start<=(day||end)&&r.end>=(day||start)&&(!r.passId||$('p'+r.passId).checked)));
  const matches=r=>(cat===''||r.cat===+cat)&&(shop===''||r.shop===+shop);
  // Keep expired items in the weekly archive. Specific dates can replay earlier comparisons.
  const comparisonRows=day?rows:new Map([...rows].filter(([,r])=>r.end>=today));
  const models=data.groups.map((g,i)=>group(g,i,comparisonRows)).filter(m=>countShops(m.items)>1);
  modelsById=new Map(models.map(m=>[m.index,m]));
  filterCaption();
  let html='',count=0;
  if(compare){
    const visible=models.filter(m=>(kind===''||m.g.kind===+kind)&&m.items.some(i=>matches(i.r))&&norm([m.g.name,...m.items.map(i=>[i.name,i.r.name])]).includes(q));
    count=visible.length;
    const ranked=visible.filter(m=>m.canRank && m.g.kind===0);
    if(ranked.length)html=overview(ranked);
    for(const k of [0,1,2,3]){
      const section=visible.filter(m=>!ranked.includes(m)&&(m.extra?3:m.g.kind)===k);
      if(section.length)html+='<h2>'+(k===3?t('补充比价 · Nettorama|Extra met Nettorama|Extra with Nettorama'):kinds()[k])+'<small>'+section.length+'</small></h2><div class="grid">'+section.map(m=>card(m)).join('')+'</div>';
    }
  } else {
    shops().forEach((name,s)=>{
      const section=[...rows].filter(([,r])=>r.shop===s&&matches(r)&&norm(r.name).includes(q)).sort((a,b)=>(a[1].end<today)-(b[1].end<today)||a[1].cat-b[1].cat);
      count+=section.length;
      if(section.length)html+='<h2>'+name+(s===5?t(' · 补充| · Extra| · Supplementary'):'')+'<small>'+section.length+'</small></h2><div class="list">'+section.map(([id,r])=>item(id,r,models)).join('')+'</div>';
    });
  }
  $('counter').textContent=count+(compare?t(' 组| groepen| groups'):t(' 条| acties| deals'));
  $('result').innerHTML=html||'<div class="empty">'+t('当前筛选下暂无结果。|Geen resultaten voor deze filters.|No results for these filters.')+'<button data-clear>'+t('查看本期全部优惠|Bekijk alle acties|See all deals')+'</button></div>';
}
function reset(){
  for(const id of ['date','shop','cat','kind','q'])$(id).value='';
  for(const id of ['p1','p2','p3'])$(id).checked=true;
  $('net').checked=false;
  quantities.clear();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!data||!b)return;
  const d=b.dataset;
  if(b.id==='filterToggle'){
    b.setAttribute('aria-expanded',b.getAttribute('aria-expanded')!=='true');
    return;
  }
  if('pick' in d || 'jump' in d){
    showPrices(modelsById.get(Number(d.pick??d.jump)));
    return;
  }
  if('layout' in d){
    byStore=d.layout==='0';
    render();
    document.querySelector('[data-layout="'+d.layout+'"]').focus({preventScroll:true});
    return;
  }
  if('dismiss' in d)return;
  if('lang' in d){
    lang=+d.lang;
    try{localStorage.setItem('language',codes[lang]);}catch{}
  }else if('week' in d){
    if(week===+d.week)return;
    week=+d.week; $('date').value='';
    const [from,to]=span();
    const available=data.groups.some(g=>g.kind===0 && new Set(g.items.map(([id])=>data.rows[id])
      .filter(r=>r.start<=to&&r.end>=from).map(r=>r.shop)).size>1);
    if(!available) compare=false;
  }else if(b.id==='all'||b.id==='compare')compare=b.id==='compare';
  else if(b.id==='reset'||'clear' in d){reset();if('clear' in d)compare=false;}
  else return;
  draw();

});
document.addEventListener('change',e=>{
  if(!data)return;
  if('quantity' in e.target.dataset){
    const index=+e.target.dataset.quantity;
    quantities.set(index,+e.target.value);
    const calc=e.target.closest('.calc');
    const template=document.createElement('template');
    template.innerHTML=calculator(modelsById.get(index));
    calc.querySelector('b').replaceWith(template.content.querySelector('b'));
  }else if(e.target.id!=='q')render();
});
$('q').oninput=()=>{if(data)render();};
fetch('data.json',{cache:'no-store'}).then(res=>{
  if(!res.ok)throw Error(res.status);
  return res.json();
}).then(d=>{
  data=d;
  const requested=params.get('week');
  const start=requested==='next'?add(monday,7):requested==='this'||!requested?monday:requested;
  week=data.weeks.includes(start)?data.weeks.indexOf(start):1;
  compare=week===0;
  draw();
}).catch(err=>{
  $('result').textContent=t('数据加载失败，请刷新页面。|Laden mislukt. Vernieuw de pagina.|Unable to load deals. Please refresh.');
  console.error(err);
});
