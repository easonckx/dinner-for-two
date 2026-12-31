// A single dish is one candidate. Unspecified dishes use the cuisine as a wildcard.
const tierNames=['夯','顶尖','人上人','NPC','拉完了']
function picks(){
 const entries=[]
 for(const [id,v] of Object.entries(state.cart)){
  const f=menu[id]
  if(!visible(f))continue
  for(const name of v.dishes.length?v.dishes:[f.name]){
   entries.push({id:+id,name,key:id+'/'+name,want:v.want,rated:v.rated})
  }
 }
 const pos=p=>state.order.includes(p.key)?state.order.indexOf(p.key):Infinity
 return entries.sort((a,b)=>pos(a)-pos(b)||b.want-a.want)
}
function syncOrder(){
 const keys=picks().map(p=>p.key)
 state.order=state.order.filter(k=>keys.includes(k))
 for(const k of Object.keys(state.tiers))if(!keys.includes(k))delete state.tiers[k]
 if(!keys.includes(state.champ))state.champ=''
 if(state.order.length)keys.forEach(k=>{if(!state.order.includes(k)){state.order.push(k)}})
}
function dishArt(p){
 const drawings={'白切鸡':67,'三鲜锅贴':4,'炙子烤肉':9,'北京烤鸭':13,'蛋包饭':21,'京酱肉丝':33,'东坡肉':34,'蜜汁叉烧':32,'烤馒头片':14,'烧肉拼盘':32,'牛丼':49,'虾饺':61,'手抓羊肉':36,'烤鸡翅':39,'芋泥鲜奶':7,'拿铁':29,'柠檬挞':45,'草莓千层':2,'椰子鸡':40,'鲜虾云吞':24,'香辣虾':10,'牛肉塔可':23,'炸鸡块定食':22,'鲜虾肠粉':61}
 const art=drawings[p.name]
 return art==null?pic(p.id):'<img alt="" src="assets/f'+art+'.webp">'
}
function tier(p){return tierNames[state.tiers[p.key]]||''}
function areaSummary(){
 if(state.anywhere)return '去哪儿都行'
 return state.places.map(i=>areas[i][0]).join('、')||'挑个商圈，或直接跳过'
}
function receiptLines(lines){
 if(state.sweet.length)lines.push('甜口偏好 · '+state.sweet.map(i=>flavors[i]).join('、'))
 const hidden=[!state.fish&&'鱼类',!state.raw&&'生食'].filter(Boolean)
 if(hidden.length)lines.push('先避开 · '+hidden.join('、'))
 const list=picks()
 if(state.champ)lines.push('对战冠军 · '+list.find(p=>p.key===state.champ)?.name)
 lines.push(list.map((p,i)=>(i+1)+'. '+p.name+(tier(p)?'  ['+tier(p)+']':'')+(p.rated?'  '+p.want+'%':'')).join('\n'))
 for(const n of [1,2]){
  const avoids=Object.keys(state.avoid).filter(k=>state.avoid[k]===n).map(avoidText)
  if(avoids.length)lines.push((n===1?'今天不吃':'特别不想吃')+' · '+avoids.join('、'))
 }
 if(state.anywhere)lines.push('商圈 · 去哪儿都行')
 if(state.places.length)lines.push('首选 · '+areas[state.places[0]][0]+(state.places.length>1?'\n备选 · '+state.places.slice(1).map(i=>areas[i][0]).join('、'):''))
}
function places(){
 let selected=state.places.slice(),any=state.anywhere
 openPanel('<h2 id="modalTitle">北京，去哪儿吃？</h2><p>先选的是首选，点星星可以换首选。</p><button class="chip" id="anywhere">去哪儿都行</button><div id="places"></div><div class="stickySave"><button class="btn primary" id="savePlace">选好啦</button><button id="skipPlace">跳过</button></div>')
 function paint(){
  $('#anywhere').setAttribute('aria-pressed',any)
  $('#places').innerHTML=areas.map(([name,desc,tag],i)=>{
   const at=selected.indexOf(i)
   return '<div class="place" data-selected="'+(at>=0)+'"><button data-area="'+i+'" aria-pressed="'+(at>=0)+'"><b>'+name+'</b><span>'+(at===0?'首选':at>0?'备选':tag)+'</span><small>'+desc+'</small></button><button aria-label="把'+name+'设为首选" data-first="'+i+'">'+(at===0?'★':'☆')+'</button></div>'
  }).join('')
  $('#savePlace').textContent=selected.length?'选好啦 · '+selected.length:any?'都可以':'暂不选择'
 }
 $('#places').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  any=false
  if(b.hasAttribute('data-first')){
   const id=+b.dataset.first
   selected=[id,...selected.filter(i=>i!==id)]
  }else toggle(selected,+b.dataset.area)
  paint()
 }
 $('#anywhere').onclick=()=>{any=!any;selected=[];paint()}
 $('#savePlace').onclick=()=>{state.places=selected;state.anywhere=any;save();cart()}
 $('#skipPlace').onclick=cart
 paint()
}
function battle(list){
 const queue=list.slice()
 for(let i=queue.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[queue[i],queue[j]]=[queue[j],queue[i]]
 }
 const history=[]
 function round(){
  const win=queue.length===1
  const card=p=>'<button class="fighter" data-side="'+queue.indexOf(p)+'">'+dishArt(p)+'<b>'+p.name+'</b></button>'
  openPanel('<h2 id="modalTitle">'+(win?'今天的冠军':'只能选一道？')+'</h2><p>'+(win?'其他候选也会留在清单里。':'第 '+(history.length+1)+' / '+(list.length-1)+' 场 · 点更想吃的那张')+'</p>'+
   (win?'<div class="winner">'+dishArt(queue[0])+'<b>'+queue[0].name+'</b></div><button class="btn primary" id="winner">放到清单第一位</button>':'<div class="versus">'+card(queue[0])+'<em>VS</em>'+card(queue[1])+'</div>')+
   (history.length?'<button id="undoBattle" class="change">撤回上一场</button>':'')+'<button class="change" id="quit">返回清单</button>')
  if(win){
   $('#winner').onclick=()=>{
    const best=queue[0]
    state.champ=best.key
    state.order=[best,...list.filter(p=>p!==best)].map(p=>p.key)
    if(Object.keys(state.tiers).length)state.tiers[best.key]=0
    save();cart()
   }
  }else $$('.fighter').forEach((b,i)=>b.onclick=async()=>{
   $$('.fighter').forEach(el=>el.disabled=true)
   if(!state.quiet){
    b.animate([{scale:1},{scale:1.08,rotate:'0deg'}],{duration:250,fill:'forwards'})
    await $$('.fighter')[1-i].animate([{opacity:1},{opacity:0,translate:'0 22px',scale:.7}],{duration:250}).finished
   }
   if(!modal.open||!b.isConnected)return
   history.push(queue.slice())
   const chosen=queue[i]
   queue.splice(0,2);queue.push(chosen)
   round()
  })
  if(history.length)$('#undoBattle').onclick=()=>{queue.splice(0,queue.length,...history.pop());round()}
  $('#quit').onclick=cart
 }
 round()
}
function rankBoard(){
 const list=picks()
 const labels=[...tierNames,'待排']
 let rows=labels.map(()=>[]),chosen=null,drag=null
 list.forEach((p,i)=>rows[state.tiers[p.key]??5].push(i))
 openPanel('<h2 id="modalTitle">从夯到拉</h2><p>拖动换档排序，或先点菜再点档名。</p><div id="board"></div><div class="stickySave"><button class="btn primary" id="saveRank">按这个顺序</button><button id="cancelRank">取消</button></div><button id="resetRank" class="change">恢复按想吃程度排序</button>')
 const board=$('#board')
 function paint(){
  board.innerHTML=[5,0,1,2,3,4].map(r=>'<div class="tierRow" data-row="'+r+'"><button class="tierName">'+labels[r]+'</button><div>'+rows[r].map(i=>'<button data-card="'+i+'" class="piece" aria-pressed="'+(chosen===i)+'">'+dishArt(list[i])+'<span>'+list[i].name+'</span></button>').join('')+'</div></div>').join('')
 }
 function move(id,row,target,after){
  if(id===target)return
  rows=rows.map(row=>row.filter(i=>i!==id))
  const pos=rows[row].indexOf(target)
  rows[row].splice(pos<0?rows[row].length:pos+Number(after),0,id)
  chosen=null;paint()
 }
 function place(el,x){
  const r=el?.closest('[data-row]')
  if(!r||chosen===null)return
  const target=el.closest('[data-card]'),box=target?.getBoundingClientRect()
  move(chosen,+r.dataset.row,target?+target.dataset.card:-1,box&&x>box.left+box.width/2)
 }
 board.onpointerdown=e=>{
  const el=e.target.closest('[data-card]')
  if(!el||e.button!==0)return
  drag={el,id:+el.dataset.card,x:e.clientX,y:e.clientY}
  el.setPointerCapture(e.pointerId)
 }
 board.onpointermove=e=>{
  if(!drag)return
  const {el,x,y}=drag
  if(!drag.ghost&&Math.hypot(x-e.clientX,y-e.clientY)<6)return
  if(!drag.ghost){
   chosen=drag.id
   const ghost=drag.ghost=el.cloneNode(true)
   ghost.classList.add('ghost')
   ghost.removeAttribute('data-card')
   modal.append(ghost);el.style.opacity=.35
  }
  const bounds=modal.getBoundingClientRect()
  drag.ghost.style.left=(e.clientX-bounds.left+modal.scrollLeft-35)+'px'
  drag.ghost.style.top=(e.clientY-bounds.top+modal.scrollTop-33)+'px'
  if(e.clientY>bounds.bottom-70)modal.scrollTop+=14
  if(e.clientY<bounds.top+64)modal.scrollTop-=14
  const aim=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-row]')
  $$('.tierRow').forEach(row=>row.classList.toggle('target',row===aim))
 }
 board.onpointerup=e=>{
  if(!drag)return
  if(drag.ghost){
   drag.ghost.remove()
   const aim=document.elementFromPoint(e.clientX,e.clientY)
   place(aim,e.clientX);chosen=null;paint()
  }
  drag=null
 }
 board.onpointercancel=()=>{drag?.ghost?.remove();drag=null;chosen=null;paint()}
 board.onclick=e=>{
  const card=e.target.closest('[data-card]')
  if(card&&(chosen===null||chosen===+card.dataset.card)){
   chosen=chosen===null?+card.dataset.card:null;paint()
  }else if(chosen!==null)place(e.target,0)
 }
 $('#saveRank').onclick=()=>{
  state.tiers={};state.order=[]
  ;[0,1,2,5,3,4].forEach(r=>rows[r].forEach(i=>{if(r<5)state.tiers[list[i].key]=r;state.order.push(list[i].key)}))
  if(state.order[0]!==state.champ||state.tiers[state.champ]>2)state.champ=''
  save();cart()
 }
 $('#cancelRank').onclick=cart
 $('#resetRank').onclick=()=>{state.order=[];state.tiers={};state.champ='';save();cart()}
 paint()
}
cats(0);recommend();renderMenu();syncOrder();counts()
