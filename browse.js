// Recommendations and menu browsing deliberately keep separate ordering.
const family=id=>'@'+id
const available=f=>!visible(f)||state.avoid[family(f.id)]?[]:f.dishes.filter(d=>!state.avoid[d])
const flavored=f=>sweetTags[f.id]?.some(i=>state.sweet.includes(i))
const heatOK=name=>state.taste[2]!==0||profiles[name][2]==='0'
function eligible(){return menu.filter(f=>available(f).some(heatOK))}
let scope=0,batch=[],seen=new Set(),recent=[],requestTimer
const suggestions=$('#suggestions')
function candidates(){
 const out=[]
 for(const f of menu){
  if(scope===1&&f.group>=6||scope===2&&f.group!==6||scope===3&&f.group!==7)continue
  for(const name of available(f)){
   if(!heatOK(name))continue
   const tags=[...profiles[name]].map(Number)
   const loss=state.touched.reduce((sum,i)=>{
    const delta=tags[i]-state.taste[i]*.09
    return sum+delta*delta*(i===2&&delta>0?1.7:1)
   },0)/Math.max(1,state.touched.length)
   const mood=state.mood.filter(i=>moods[i][1].includes(f.id)).length
   const bonus=Math.min(4,mood*2.5)+(state.sweet.length&&flavored(f)?6:0)
   const side=['糖蒜','冻豆腐','麻酱烧饼','烤韭菜','烤馒头片','杏鲍菇','烤香菇','烤鸡翅根','洋葱圈','粗薯条','烤年糕','蒜香烤饼','烤茄子','烤生蚝','芝士球','烤板筋'].includes(name)
   const cost=loss-bonus+(state.cart[f.id]?.dishes.includes(name)?4:0)+(side?6:0)
   out.push({id:f.id,group:f.group,name,tags,cost})
  }
 }
 return out
}
function nextBatch(){
 const all=candidates()
 if(!all.length)return []
 const best=Math.min(...all.map(p=>p.cost))
 // A short run of recent cuisines is downweighted, never permanently excluded.
 const pool=all.filter(p=>p.cost<=best+10)
 if(pool.every(p=>seen.has(p.name)))seen.clear()
 const result=[]
 for(let slot=0;slot<3;slot++){
  let remaining=pool.filter(p=>!result.some(x=>x.id===p.id))
  if(!remaining.length)remaining=pool.filter(p=>!result.some(x=>x.name===p.name))
  if(!remaining.length)break
  const fresh=remaining.filter(p=>!seen.has(p.name))
  if(fresh.length)remaining=fresh
  const rank=p=>p.cost+(recent.includes(p.id)?4:0)+(result.some(x=>x.group===p.group)?3:0)+(batch.some(x=>x.id===p.id)?5:0)
  const weights=remaining.map(p=>Math.exp((best-rank(p))/(slot===0?1.35:2.5)))
  let t=Math.random()*weights.reduce((a,b)=>a+b,0)
  const win=remaining.find((p,i)=>(t-=weights[i])<=0)||remaining.at(-1)
  result.push(win);seen.add(win.name)
 }
 recent=[...result.map(p=>p.id),...recent].slice(0,9)
 return result
}
function recommend(){
 clearTimeout(requestTimer);requestTimer=0
 batch=nextBatch()
 suggestions.innerHTML=batch.map((p,i)=>{
  const labels=state.touched.slice(-2).map(axis=>level(axis,Math.round(p.tags[axis]*100/9)))
  return '<button class="idea" data-idea="'+i+'">'+dishArt(p,true)+'<span><b>'+p.name+'</b><small>'+[menu[p.id].name,...labels].join(' · ')+'</small></span>'+icon('arrow')+'</button>'
 }).join('')||'<p>这个口味暂时没有合适的，换个分类试试吧。</p>'
 $('#change').disabled=!batch.length
}
suggestions.onclick=e=>{
 const button=e.target.closest('[data-idea]')
 if(button){const p=batch[button.dataset.idea];food(p.id,'menu',p.name)}
}
$('#change').onclick=recommend
$('#scope').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 scope=+b.dataset.scope
 $$('#scope button').forEach(el=>el.setAttribute('aria-pressed',el===b))
 recommend()
}
$('#resetTaste').onclick=()=>{
 state.taste.fill(50);state.touched=[]
 $$('#sliders input').forEach((b,i)=>{b.value=50;updateTrack(b,level(i,50)+' 50')})
 seen.clear();refresh()
}

let group=0,chapter=[],pages=[],leaf=0
const course=f=>f.group<=4?1:f.group-3
const courses=['全部','正餐','简餐小吃','甜品','饮品']
const qBox=$('#query'),shelf=$('#shelf')
$('#filters').innerHTML='<div class="gate"><button class="chip" data-group="0">全部</button><label class="extra"><input type="checkbox" id="fish">鱼类</label><label class="extra"><input type="checkbox" id="raw">生食</label><button id="indexBtn">目录 ☰</button></div><div class="chapters">'+courses.slice(1).map((name,i)=>'<button data-group="'+(i+1)+'">'+name+'</button>').join('')+'</div>'
for(const k of ['fish','raw']){
 const b=$('#'+k)
 b.checked=state[k]
 b.onchange=()=>{
  state[k]=b.checked
  group=0;leaf=0;qBox.value=''
  syncOrder();counts();refresh()
 }
}
$('#filters').onclick=e=>{
 const b=e.target.closest('[data-group]')
 if(!b)return
 group=+b.dataset.group;leaf=0;qBox.value=''
 renderMenu()
}
qBox.oninput=()=>{group=0;leaf=0;renderMenu()}
$('#flavors').innerHTML=flavors.map((s,i)=>'<button class="chip" data-taste="'+i+'">'+s+'</button>').join('')
$('#flavors').onclick=e=>{
 if(!e.target.matches('[data-taste]'))return
 toggle(state.sweet,+e.target.dataset.taste);leaf=0;refresh()
}
$('#skipSweet').onclick=()=>{state.sweet=[];leaf=0;refresh()}
function renderMenu(){
 rail.reset()
 const show=menu.filter(visible),q=qBox.value.trim()
 $('#inventory').textContent=show.length+' 类 · '+show.flatMap(f=>f.dishes).length+' 道'
 const sweet=group>=3
 $('#sweet').hidden=!sweet
 $$('#flavors button').forEach((b,i)=>{
  b.hidden=!menu.some(f=>course(f)===group&&sweetTags[f.id]?.includes(i))&&!state.sweet.includes(i)
  b.setAttribute('aria-pressed',state.sweet.includes(i))
 })
 $$('#filters [data-group]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.group===group))
 chapter=show.filter(f=>(!group||course(f)===group)&&(!q||[f.name,groups[f.group],...f.dishes].some(s=>s.includes(q))))
 const first=[32,0,9,6,8,33,34,35,38,40,39,16,13,36,37,59]
 const priority=f=>extras[f.id]? -10-extras[f.id].length:first.includes(f.id)?first.indexOf(f.id):20+f.group
 chapter.sort((a,b)=>priority(a)-priority(b))
 if(sweet&&state.sweet.length)chapter.sort((a,b)=>Number(!!flavored(b))-Number(!!flavored(a)))
 if(q)chapter.sort((a,b)=>Number(b.dishes.includes(q))-Number(a.dishes.includes(q)))
 pages=[]
 for(const kind of new Set(chapter.map(course))){
  const items=chapter.filter(f=>course(f)===kind)
  for(let i=0;i<items.length;i+=4)pages.push(items.slice(i,i+4))
 }
 if(leaf>=pages.length)leaf=0
 $('#match').textContent=!chapter.length?'没找到，试试其他菜名':q?'找到 '+chapter.length+' 类相关美食':''
 shelf.hidden=!chapter.length
 $('#indexBtn').disabled=!chapter.length
 if(!chapter.length){$('#spread').innerHTML='';return}
 paintPage()
}
function pageHTML(index){
 const q=qBox.value.trim(),items=pages[index]
 return items.map(f=>{
  const names=f.dishes.slice().sort((a,b)=>Number(!!q&&b.includes(q))-Number(!!q&&a.includes(q))||Number(!!state.avoid[a])-Number(!!state.avoid[b]))
  const off=!available(f).length,added=!!state.cart[f.id]
  const sample=names.filter(name=>!state.avoid[name]).slice(0,2).join(' · ')
  return '<article class="courseBlock"><button class="illustration" data-food="'+f.id+'" aria-label="查看'+f.name+'详情">'+pic(f.id,'f',true)+'</button><div class="courseInfo"><b>'+f.name+'</b><small>'+(off?'已避开':sample)+'</small></div><button class="detailBtn" data-food="'+f.id+'">查看详情 · '+names.length+' 道 ›</button><button class="quickAdd" data-quick="'+f.id+'" aria-pressed="'+added+'">'+(off?'调整避雷':added?'✓ 已加入 · 修改':'+ 加入想吃清单')+'</button></article>'
 }).join('')
}
function paintPage(){
 $('#spread').innerHTML=pageHTML(leaf)
 $('#counter').textContent=courses[course(pages[leaf][0])]+'  '+(leaf+1)+' / '+pages.length
 $('#prev').disabled=$('#next').disabled=pages.length<2
}
const nextIndex=dir=>(leaf+dir+pages.length)%pages.length
const rail=swipeRail($('#spread'),dir=>pageHTML(nextIndex(dir)),dir=>{leaf=nextIndex(dir);paintPage()},()=>pages.length>1,1.5)
$('#prev').onclick=()=>rail.turn(-1)
$('#next').onclick=()=>rail.turn(1)
$('#spread').onclick=e=>{
 const b=e.target.closest('[data-quick]')
 if(!b)return
 const id=+b.dataset.quick,f=menu[id]
 if(state.cart[id]||!available(f).length)return food(id)
 const q=qBox.value.trim()
 const exact=available(f).find(name=>name===q)
 state.cart[id]={dishes:exact?[exact]:[],want:50,rated:false}
 syncOrder();counts();hearts(b);say('已加入 · '+(exact||f.name))
}
shelf.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();rail.turn(e.key==='ArrowLeft'?-1:1)}}
$('#indexBtn').onclick=$('#counter').onclick=()=>{
 openPanel('<h2 id="modalTitle">菜单目录</h2><p>点菜名，直接翻到那一页</p><div id="toc"></div>')
 const toc=$('#toc')
 for(let g=1;g<groups.length;g++){
  const items=chapter.filter(f=>f.group===g)
  if(!items.length)continue
  toc.insertAdjacentHTML('beforeend','<details '+(pages[leaf][0].group===g?'open':'')+'><summary>'+groups[g]+' · '+items.length+'</summary>'+items.map(f=>'<button data-page="'+pages.findIndex(pg=>pg.includes(f))+'" data-target="'+f.id+'">'+f.name+'</button>').join('')+'</details>')
 }
 toc.onclick=e=>{
  if(!e.target.hasAttribute('data-page'))return
  leaf=+e.target.dataset.page;modal.close();rail.reset();paintPage();shelf.scrollIntoView({block:'nearest'})
  const card=$('#spread [data-quick="'+e.target.dataset.target+'"]').closest('article')
  if(!state.quiet)card.animate([{background:'#ffe09f'},{background:'transparent'}],{duration:1200})
 }
}
function updateCards(){
 $$('#spread [data-quick]').forEach(b=>{
  const id=+b.dataset.quick,added=!!state.cart[id]
  b.setAttribute('aria-pressed',added)
  b.textContent=!available(menu[id]).length?'调整避雷':added?'✓ 已加入 · 修改':'+ 加入想吃清单'
 })
}
function refresh(){recommend();renderMenu();save()}
