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
    week===1?local(data.preview):''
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
  $('q').placeholder=t('搜索商品或荷兰语名称|Zoek een product|Search products');
  $('q').setAttribute('aria-label',$('q').placeholder);
  $('reset').textContent=t('重置|Herstel|Reset');
  $('netLabel').textContent=t('纳入 Nettorama 比价|Nettorama meetellen|Rank Nettorama');
  $('guide').textContent=(compare?t('按优惠所需购买量折算单价。可选择购物日，或按需购买量比较整包总价和实际份量。Nettorama 默认仅供参考。|Prijs per eenheid bij de vereiste afname. Kies een dag of bereken het totaal voor hele verpakkingen. Nettorama telt standaard niet mee.|Unit prices assume the required purchase. Pick a day or compare whole-pack totals for a target quantity. Nettorama is excluded from rankings by default.'):t('点击商品查看超市页面。乳品只收录冷藏纯牛奶和原味酸奶。|Klik voor de winkelpagina. Zuivel omvat alleen verse melk en gekoelde naturel yoghurt.|Tap a product for its store page. Dairy includes only chilled plain milk and yoghurt.'));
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
const valid = r => [passes[r.passId],range(r.start,r.end)].filter(Boolean).join(' · ');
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
  const choices=g.unit==='kg'?[.25,.5,.75,1,1.5,2,2.5,3,4,5]:[1,2,3,4,5,6,8,10,12,16,20];
  const target=quantities.get(index);
  const costs=eligible.map(i=>({shop:i.r.shop,cost:Math.ceil(target/i.q-1e-8)*i.total,amount:Math.ceil(target/i.q-1e-8)*i.q})).sort((a,b)=>a.cost-b.cost);
  return '<label class="calc">'+t('至少买|Minstens|At least')+
    ' <select data-quantity="'+index+'"><option value="">'+t('选数量|Kies aantal|Quantity')+'</option>'+
    choices.map(n=>'<option value="'+n+'" '+(n===target?'selected':'')+'>'+fmt(n)+' '+unit(g.unit)+'</option>').join('')+
    '</select><b>'+(target?costs.map(c=>shops()[c.shop]+' '+euros(c.cost)+' ('+fmt(+c.amount.toFixed(3))+' '+unit(g.unit)+')').join(' · '):'')+'</b></label>';
}
function card(model){
  const {g,index,items,canRank,best,winners}=model;
  const leader=canRank?[...new Set(winners.map(i=>shops()[i.r.shop]))].join(' / ')+' · '+euros(best)+'/'+unit(g.unit):g.kind===2?kinds()[2]:t('仅供参考|Ter informatie|Reference only');
  return '<article id="g'+index+'" class="deal '+['','similar','mixed'][g.kind]+'"><div class="cap"><h3>'+esc(local(g.name))+'</h3><span>'+leader+'</span></div>'+
    items.map(i=>{
      const {r,rate}=i;
      const win=winners.includes(i);
      const comparable=rate!==null&&canRank&&rankable(r);
      const badge=!rankable(r)?t('补充参考|Extra|Reference'):win?(winners.length>1?t('并列最低|Gedeeld laagste|Joint lowest'):t('最低单价|Laagste prijs|Best unit price')):comparable?'+'+euros(rate-best)+'/'+unit(g.unit):'';
      return link(r,'offer'+(win?' win':'')+(!rankable(r)?' net':''))+'<div><strong>'+shops()[r.shop]+' ↗</strong><br>'+esc(local(i.name))+
        small(fmt(i.pack)+' · '+(i.q===0||!Number.isFinite(i.total)?price(r.price):euros(i.total)))+small(valid(r))+
        small(esc(local(r.terms)))+'</div><div class="money"><strong>'+(rate===null?price(r.price):euros(rate)+'/'+unit(g.unit))+'</strong>'+small(badge)+'</div></a>';
    }).join('')+'<div class="tail">'+esc(local(g.note))+calculator(model)+'</div></article>';
}
function item(id,r,models){
  const jumps=models.filter(m=>m.items.some(i=>i.id===id)).map(m=>'<button data-jump="'+m.index+'">'+t('比价|Vergelijk|Compare')+' · '+esc(local(m.g.name))+'</button>').join(' ');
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
  const models=data.groups.map((g,i)=>group(g,i,rows)).filter(m=>countShops(m.items)>1);
  let html='',count=0;
  if(compare){
    const visible=models.filter(m=>(kind===''||m.g.kind===+kind)&&m.items.some(i=>matches(i.r))&&norm([m.g.name,...m.items.map(i=>[i.name,i.r.name])]).includes(q));
    count=visible.length;
    for(const k of [0,1,2,3]){
      const section=visible.filter(m=>(m.extra?3:m.g.kind)===k);
      if(section.length)html+='<h2>'+(k===3?t('补充比价 · Nettorama|Extra met Nettorama|Extra with Nettorama'):kinds()[k])+'<small>'+section.length+'</small></h2><div class="grid">'+section.map(card).join('')+'</div>';
    }
  } else {
    shops().forEach((name,s)=>{
      const section=[...rows].filter(([,r])=>r.shop===s&&matches(r)&&norm(r.name).includes(q)).sort((a,b)=>a[1].cat-b[1].cat);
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
  if('lang' in d){
    lang=+d.lang;
    try{localStorage.setItem('language',codes[lang]);}catch{}
  }else if('week' in d){
    if(week===+d.week)return;
    week=+d.week; $('date').value=''; compare=false;
  }else if('jump' in d){
    compare=true;$('kind').value='';$('q').value='';
  }else if(b.id==='all'||b.id==='compare')compare=b.id==='compare';
  else if(b.id==='reset'||'clear' in d){reset();if('clear' in d)compare=false;}
  else return;
  draw();
  if('jump' in d)$('g'+d.jump)?.scrollIntoView({block:'start'});
});
document.addEventListener('change',e=>{
  if(!data)return;
  if('quantity' in e.target.dataset){
    const index=+e.target.dataset.quantity;
    quantities.set(index,+e.target.value);
    render();
    document.querySelector('[data-quantity="'+index+'"]')?.focus({preventScroll:true});
  }else render();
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
