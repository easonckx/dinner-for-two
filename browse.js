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
  return '<button class="idea" data-idea="'+i+'">'+dishArt(p)+'<span><b>'+p.name+'</b><small>'+[menu[p.id].name,...labels].join(' · ')+'</small></span>'+icon('arrow')+'</button>'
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

let group=0,chapter=[],leaf=0
const qBox=$('#query')
const shelf=$('#shelf')
$('#filters').innerHTML='<div class="gate"><button class="chip" data-group="0">全部</button><label class="extra"><input type="checkbox" id="fish">鱼类</label><label class="extra"><input type="checkbox" id="raw">生食</label><button id="indexBtn">目录 ☰</button></div><div class="chapters">'+groups.slice(1).map((name,i)=>'<button data-group="'+(i+1)+'">'+name+'</button>').join('')+'</div>'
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
 if(group)b.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'})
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
 const sweet=group>=6
 $('#sweet').hidden=!sweet
 $$('#flavors button').forEach((b,i)=>{
  b.hidden=!menu.some(f=>f.group===group&&sweetTags[f.id]?.includes(i))&&!state.sweet.includes(i)
  b.setAttribute('aria-pressed',state.sweet.includes(i))
 })
 $$('#filters [data-group]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.group===group))
 chapter=show.filter(f=>(!group||f.group===group)&&(!q||[f.name,...f.dishes].some(s=>s.includes(q))))
 if(sweet&&state.sweet.length)chapter.sort((a,b)=>Number(!!flavored(b))-Number(!!flavored(a)))
 if(group===1)chapter.sort((a,b)=>[32,8,33,34,48,49,50,59].includes(b.id)-[32,8,33,34,48,49,50,59].includes(a.id))
 if(!q&&!group)chapter.sort((a,b)=>(extras[b.id]?.length||0)-(extras[a.id]?.length||0))
 if(q)chapter.sort((a,b)=>Number(b.dishes.includes(q))-Number(a.dishes.includes(q)))
 if(leaf>=chapter.length)leaf=0
 $('#match').textContent=!chapter.length?'没找到，试试其他菜名':sweet&&state.sweet.length?'喜欢的口味排在前面':q?'找到 '+chapter.length+' 类相关美食':''
 shelf.hidden=!chapter.length
 $('#indexBtn').disabled=!chapter.length
 if(!chapter.length){$('#spread').innerHTML='';return}
 paintPage()
}
function pageHTML(index){
 const f=chapter[index],q=qBox.value.trim()
 const names=f.dishes.slice().sort((a,b)=>Number(!!q&&b.includes(q))-Number(!!q&&a.includes(q))||Number(!!state.avoid[a])-Number(!!state.avoid[b]))

 const off=!available(f).length
 return '<button class="plate" data-food="'+f.id+'">'+pic(f.id)+'<small>'+groups[f.group]+'</small><b>'+f.name+'</b></button><div class="specials">'+names.slice(0,3).map(name=>'<button data-sample="'+f.dishes.indexOf(name)+'"><span>'+name+'</span><i></i>'+(state.avoid[name]||off?'已避开':state.cart[f.id]?.dishes.includes(name)?icon('heart'):'+')+'</button>').join('')+'<button class="btn primary" data-food="'+f.id+'">'+(off?'调整避雷':'看全部 '+f.dishes.length+' 道')+'</button></div>'

}
function paintPage(){
 $('#spread').innerHTML=pageHTML(leaf)
 $('#counter').textContent=(leaf+1)+' / '+chapter.length
 $('#prev').disabled=$('#next').disabled=chapter.length<2
}
const nextIndex=dir=>(leaf+dir+chapter.length)%chapter.length
const rail=swipeRail($('#spread'),dir=>pageHTML(nextIndex(dir)),dir=>{leaf=nextIndex(dir);paintPage()},()=>chapter.length>1)
$('#prev').onclick=()=>rail.turn(-1)
$('#next').onclick=()=>rail.turn(1)
$('#spread').onclick=e=>{
 const b=e.target.closest('[data-sample]')
 if(!b)return
 const f=chapter[leaf];food(f.id,'menu',f.dishes[b.dataset.sample])
}

shelf.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();rail.turn(e.key==='ArrowLeft'?-1:1)}}
$('#indexBtn').onclick=$('#counter').onclick=()=>{
 openPanel('<h2 id="modalTitle">菜单目录</h2><p>点菜名，直接翻到那一页</p><div id="toc"></div>')
 const toc=$('#toc')
 for(let g=1;g<groups.length;g++){
  const ids=chapter.map((f,i)=>f.group===g?i:-1).filter(i=>i!==-1)
  if(!ids.length)continue
  toc.insertAdjacentHTML('beforeend','<details '+(chapter[leaf].group===g?'open':'')+'><summary>'+groups[g]+' · '+ids.length+'</summary>'+ids.map(i=>'<button data-page="'+i+'">'+chapter[i].name+'</button>').join('')+'</details>')
 }
 toc.onclick=e=>{
  if(!e.target.hasAttribute('data-page'))return
  leaf=+e.target.dataset.page;modal.close();rail.reset();paintPage();shelf.scrollIntoView({block:'nearest'})
 }
}
function refresh(){recommend();renderMenu();save()}
