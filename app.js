const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const pic=(id,p='f',lazy=false)=>'<img alt="" '+(lazy?'loading="lazy" ':'')+'src="assets/'+p+(p==='f'?menu[id].art:id)+'.webp">'
const key='dinner-lab-v2'
let state={mood:[],taste:[50,50,50,50],cart:{},after:[],note:'',touched:[],fish:false,raw:false,quiet:matchMedia('(prefers-reduced-motion: reduce)').matches,avoid:{},sweet:[],places:[],anywhere:false,drawn:[],last:null,order:[],tiers:{},champ:''}
try{
 const data=JSON.parse(localStorage.getItem(key)||'null')
 if(data)Object.assign(state,data)
 else{
  const old=JSON.parse(localStorage.getItem('dinner-lab-v1')||'null')
  if(old){
   state.mood=old.mood.filter(i=>i!==4)
   state.touched=old.touched
   old.touched.forEach(i=>state.taste[i]=old.taste[i])
   state.quiet=old.quiet;state.note=old.note;state.after=old.after.map(s=>s==='你来安排'?'到时再说':s)
   for(const [id,entry] of Object.entries(old.cart)){
    if(entry.want===78){entry.want=50;entry.rated=false}else entry.rated=true
    if(!entry.dishes.length&&![1,16].includes(+id)&&visible(menu[id]))state.cart[id]={...entry}
    for(const name of entry.dishes){
     const f=menu.find(f=>f.dishes.includes(name))
     if(!f||!visible(f))continue
     state.cart[f.id]??={want:entry.want,dishes:[],rated:entry.rated}
     state.cart[f.id].dishes.push(name)
    }
   }
  }
 }
}catch{}
const today=()=>new Date().toDateString()
function expireToday(){
 if(state.day&&state.day!==today()){
  Object.keys(state.avoid).filter(k=>state.avoid[k]===1).forEach(k=>delete state.avoid[k])
 }
 state.day=today()
}
expireToday()
const save=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function motion(){
 document.documentElement.classList.toggle('quiet',state.quiet)
 document.documentElement.classList.toggle('motion',!state.quiet)
 const btn=$('#motion')
 if(state.quiet)$$('.burst').forEach(b=>b.remove())
 btn.title=state.quiet?'开启动画':'暂停动画'
 btn.setAttribute('aria-label',btn.title)
 btn.innerHTML=icon(state.quiet?'play':'pause')
}
motion()
$('#motion').onclick=()=>{state.quiet=!state.quiet;motion();save()}
const modal=$('#modal'),panel=$('#panel'),toast=$('#toast')
let timeout
function say(text){
 ;(modal.open?modal:document.body).append(toast)
 toast.textContent=text
 toast.className='show'
 clearTimeout(timeout)
 timeout=setTimeout(()=>toast.className='',2300)
}
function hearts(target){
 if(state.quiet)return
 const {x,y,width,height}=target.getBoundingClientRect()
 for(let i=0;i<6;i++){
  const el=document.createElementNS('http://www.w3.org/2000/svg','svg')
  el.innerHTML='<use href="#heart"/>'
  el.setAttribute('class','burst')
  el.style.cssText='left:'+(x+width/2-10)+'px;top:'+(y+height*.42)+'px;--x:'+(i-2.5)*28+'px;animation-delay:'+Math.random()*.12+'s'
  document.body.append(el)
  setTimeout(()=>el.remove(),1100)
 }
}
let hello=0
$('#chef').onclick=e=>{
 hearts(e.currentTarget)
 say(['想吃什么？小猫来记！','今天也要好好吃饭。','再戳两下，看看小猫藏了什么。','还有一下……','恭喜解锁隐藏菜单：饭后再来一份甜点！'][hello++%5])
}
const curtain=$('.awning')
try{
 if(sessionStorage.getItem('opened')||state.quiet)curtain.hidden=true
 sessionStorage.setItem('opened','1')
}catch{}
curtain.addEventListener('animationend',e=>{if(e.target===curtain)curtain.hidden=true})
const scene=$('.scene')
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||state.quiet||scrollY>800)return
 scene.style.setProperty('--dx',((e.clientX/innerWidth-.5)*14)+'px')
 scene.style.setProperty('--dy',((e.clientY/innerHeight-.5)*10)+'px')
},{passive:true})
function onScroll(){
 scene.style.setProperty('--scroll',Math.min(scrollY*.065,32)+'px')
 $('.dock').hidden=$('.listBtn .count').textContent==='0'||scrollY<$('#taste').offsetTop-300
 const active=['menu','taste','mood'].find(id=>$('#'+id).getBoundingClientRect().top<innerHeight*.42)
 $$('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+active))
}
addEventListener('scroll',onScroll,{passive:true})
const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>{
 if(entry.isIntersecting){
  if(!state.quiet&&entry.boundingClientRect.top>120)entry.target.animate([{opacity:0,translate:'0 18px'},{opacity:1,translate:'0 0'}],{duration:480,easing:'ease-out'})
  reveal.unobserve(entry.target)
 }
}))
$$('.step').forEach(el=>reveal.observe(el))
const strip=[38,32,2,9,7,3,18,4,15,14,30,6]
$('#ticker').innerHTML=[0,1].map(copy=>'<div class="run" '+(copy?'aria-hidden="true"':'')+'>'+strip.map(i=>'<button '+(copy?'tabindex="-1"':'')+' data-food="'+i+'">'+pic(i)+menu[i].name+'</button>'+icon('heart')).join('')+'</div>').join('')
let page=0,offset=0,group=0,limit=12,pickId=-1
function toggle(arr,value){
 const index=arr.indexOf(value)
 if(index===-1)arr.push(value)
 else arr.splice(index,1)
}
function cats(n){
 page=n
 $('#cats').innerHTML=moods.map(([name],i)=>Math.floor(i/6)!==n?'':'<button class="cat" style="--bg:'+['#ffeab7','#e5eedb','#ffdfd8','#ffe7c8','#f7dfe6','#e6ebf5'][i%6]+'" data-mood="'+i+'" aria-pressed="'+state.mood.includes(i)+'">'+pic(i,'m')+name+'</button>').join('')
 $$('.pages button').forEach((el,i)=>{el.classList.toggle('active',page===i);el.setAttribute('aria-pressed',page===i)})
 if(!state.quiet)$$('.cat img').forEach((el,i)=>el.animate([{scale:.65,rotate:'-9deg'},{scale:1.08},{scale:1}],{duration:350,delay:i*40,fill:'backwards'}))
 feedback()
}
function feedback(){
 const hidden=state.mood.filter(i=>Math.floor(i/6)!==page)
 const here=state.mood.filter(i=>Math.floor(i/6)===page)
 $('#response').textContent=here.length?moods[here.at(-1)][2]:''
 $('#elsewhere').hidden=!hidden.length
 $('#elsewhere').textContent='另一组还选了「'+hidden.map(i=>moods[i][0]).join('、')+'」'
}
$('#elsewhere').onclick=()=>cats(1-page)
function dance(b,i){
 if(state.quiet)return
 const img=b.querySelector('img')
 const dances=[
 ['translateY(-20%) rotate(10deg)','scale(1.13,.89)'],
 ['rotate(-18deg) translateY(7%)','rotate(10deg)'],
 ['scale(1.23)','scale(.92)'],
 ['translateY(7%) scale(1.12,.86)','translateY(-29%) rotate(-8deg)'],
 ['rotate(17deg) scale(1.16)','rotate(-16deg) scale(1.14)'],
 ['translateY(-12%)','translateY(-13%) rotate(9deg)'],
 ['translateX(-14%) rotate(-14deg)','translateX(14%) rotate(14deg)'],
 ['translateY(-10%) scale(1.15)','scale(1.14,.82)'],
 ['translateY(14%) rotate(12deg)','translateY(4%) rotate(-10deg)'],
 ['rotate(-23deg)','rotate(23deg)'],
 ['scale(.92) rotate(-7deg)','scale(1.1) rotate(5deg)'],
 ['translateY(-24%) rotate(-18deg)','translateY(-8%) rotate(19deg)']
 ]
 img.animate(['none',...dances[i],'none'].map(transform=>({transform})),{duration:570,easing:'ease-in-out'})
}
$('#cats').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 const i=+b.dataset.mood
 toggle(state.mood,i)
 b.setAttribute('aria-pressed',state.mood.includes(i))
 if(state.mood.includes(i)){hearts(b);dance(b,i)}
 feedback();refresh()
}
$('#moreCat').onclick=()=>cats(1-page)
$$('.pages button').forEach((b,i)=>b.onclick=()=>cats(i))
let swipe
$('#cats').addEventListener('touchstart',e=>swipe=e.touches[0],{passive:true})
$('#cats').addEventListener('touchend',e=>{
 const finger=e.changedTouches[0]
 if(swipe&&Math.abs(swipe.clientX-finger.clientX)>65&&Math.abs(swipe.clientY-finger.clientY)<40)cats(1-page)
},{passive:true})
function track(left,right,val,accent='var(--red)'){
 return '<label class="track" style="--accent:'+accent+'"><span>'+left+'</span><output></output><span>'+right+'</span><input aria-label="'+left+' 到 '+right+'" type="range" min="0" max="100" value="'+val+'"></label>'
}
function updateTrack(input,label){
 input.style.setProperty('--pos',input.value+'%')
 input.parentElement.querySelector('output').textContent=label
 input.setAttribute('aria-valuetext',label)
}
const level=(i,v)=>axes[i][2][i===2&&v>0?Math.max(1,Math.round(v/25)):Math.round(v/25)]
$('#sliders').innerHTML=axes.map(([l,r,,color],i)=>track(l,r,state.taste[i],color)).join('')
$$('#sliders input').forEach((input,i)=>{
 const show=()=>updateTrack(input,level(i,+input.value)+' '+input.value)
 show()
 input.oninput=()=>{
  state.taste[i]=+input.value
  if(!state.touched.includes(i))state.touched.push(i)
  show();offset=0;recommend()
 }
 input.onchange=refresh
})
function score(item){
 if(!state.mood.length&&!state.touched.length&&!state.sweet.length)return 0
 const affinity=state.mood.reduce((v,i)=>v+(moods[i][1].includes(item.id)?1:0),0)
 return item.profile.reduce((v,n,i)=>{
  if(!state.touched.includes(i))return v
  const diff=n-state.taste[i]/10
  return v+diff*diff*1.3*(i===2&&diff>0?1.8:1)
 },0)-affinity*23-(state.sweet.length&&flavored(item)?55:0)
}
const family=id=>'@'+id
const available=f=>!visible(f)||state.avoid[family(f.id)]?[]:f.dishes.filter(d=>!state.avoid[d])
const flavored=f=>sweetTags[f.id]?.some(i=>state.sweet.includes(i))
function eligible(){
 return menu.filter(f=>available(f).length&&!(state.taste[2]===0&&f.profile[2]>0))
}
function recommend(){
 const pool=eligible().sort((a,b)=>score(a)-score(b))
 const item=pool[offset%pool.length]
 $('#change').disabled=pool.length<2
 $('#choice').disabled=!item
 if(!item){pickId=-1;$('#choice').textContent='没有合适的了，试试调整避雷清单';return}
 if(pickId===item.id)return
 pickId=item.id
 $('#choice').innerHTML=pic(item.id)+'<span>'+item.name+' '+icon('arrow')+'</span>'
}
$('#choice').onclick=()=>food(pickId)
$('#change').onclick=()=>{offset++;recommend()}

$('#filters').innerHTML=groups.map((name,i)=>'<button class="chip" data-group="'+i+'">'+name+'</button>').join('')
$('#filters button').insertAdjacentHTML('afterend','<label class="extra"><input type="checkbox" id="fish">鱼类</label><label class="extra"><input type="checkbox" id="raw">生食</label>')
$('#filters').insertAdjacentHTML('afterend','<div class="remember"><span id="remember"></span></div>')
for(const k of ['fish','raw']){
 const input=$('#'+k)
 input.checked=state[k]
 input.onchange=()=>{
  state[k]=input.checked
  group=0;limit=12;$('#query').value=''
  syncOrder();counts();refresh()
  if(!state[k]&&Object.keys(state.cart).some(i=>!visible(menu[i])))say('相关选择已收起，重新勾选就能恢复。')
 }
}
$('#filters').onclick=e=>{
 if(!e.target.hasAttribute('data-group'))return
 group=+e.target.dataset.group;limit=12;$('#query').value='';renderMenu()
}
$('#query').oninput=()=>{group=0;limit=12;renderMenu()}
$('#flavors').innerHTML=flavors.map((s,i)=>'<button class="chip" data-taste="'+i+'">'+s+'</button>').join('')
$('#flavors').onclick=e=>{
 if(!e.target.matches('[data-taste]'))return
 toggle(state.sweet,+e.target.dataset.taste);refresh()
}
$('#skipSweet').onclick=()=>{state.sweet=[];refresh()}
function renderMenu(){
 const show=menu.filter(visible)
 $('#inventory').textContent=show.length+' 类 · '+show.flatMap(f=>f.dishes).length+' 道'
 const omit=[!state.fish&&'鱼',!state.raw&&'生食'].filter(Boolean)
 $('#remember').textContent=omit.length?'我记得你不太爱吃'+omit.join('和')+'，先帮你收起来了。':'都放回菜单啦，今天想试什么？'
 const q=$('#query').value.trim()
 const sweet=group===6||group===7
 $('#sweet').hidden=!sweet
 $$('#flavors button').forEach((b,i)=>{
  b.hidden=!menu.some(f=>f.group===group&&sweetTags[f.id]?.includes(i))&&!state.sweet.includes(i)
  b.setAttribute('aria-pressed',state.sweet.includes(i))
 })
 $$('#filters button').forEach((b,i)=>{b.classList.toggle('active',i===group);b.setAttribute('aria-pressed',group===i)})
 let items=show.filter(f=>(!group||f.group===group)&&(!q||[f.name,...f.dishes].some(s=>s.includes(q))))
 if(sweet&&state.sweet.length)items.sort((a,b)=>Number(!!flavored(b))-Number(!!flavored(a)))
 else if(group===1)items.sort((a,b)=>[32,8,33,34,48,49,50,59].includes(b.id)-[32,8,33,34,48,49,50,59].includes(a.id))
 else if(!group&&!q)items.sort((a,b)=>score(a)-score(b))
 if(!q&&(state.fish||state.raw))items.sort((a,b)=>(extras[b.id]?.length||0)-(extras[a.id]?.length||0))
 $('#match').textContent=!items.length?'没找到，试试别的菜名':sweet&&state.sweet.length?'喜欢的口味排在前面':q?'找到 '+items.length+' 类相关美食':''
 $('#grid').innerHTML=items.slice(0,limit).map(f=>{
  const matches=q?f.dishes.filter(d=>d.includes(q)):[]
  const off=!available(f).length
  return '<button class="dish'+(off?' excluded':'')+'" data-food="'+f.id+'">'+pic(f.id,'f',true)+(state.cart[f.id]?icon('heart'):'')+f.name+'<small>'+(off?'已避开 · 点开可修改':(matches.length?matches:available(f)).slice(0,2).join(' · '))+'</small></button>'
 }).join('')
 $('#moreFood').hidden=items.length<=limit
 $('#moreFood').textContent='再看 '+Math.min(12,items.length-limit)+' 类'
}
$('#moreFood').onclick=()=>{limit+=12;renderMenu()}
function refresh(){offset=0;recommend();renderMenu();save()}
function counts(){
 const count=picks().length
 $$('.count').forEach(el=>el.textContent=count)
 $('#avoid').textContent='避雷清单 '+Object.keys(state.avoid).length
 $$('.dish').forEach(b=>{
  if(state.cart[b.dataset.food]&&!b.querySelector('svg'))b.insertAdjacentHTML('beforeend',icon('heart'))
  else if(!state.cart[b.dataset.food])b.querySelector('svg')?.remove()
 })
 $$('.run button').forEach(b=>b.disabled=!available(menu[b.dataset.food]).length)
 onScroll();save()
}

let timer
function openPanel(html){
 clearInterval(timer)
 toast.className=''
 panel.innerHTML=html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 $('#closeBtn').focus({preventScroll:true})
}
$('#closeBtn').onclick=()=>modal.close()
modal.onclose=()=>{clearInterval(timer);toast.className='';save()}
modal.onclick=e=>{
 if(e.target===modal){
  const box=modal.getBoundingClientRect()
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close()
 }
}
function chip(name,selected){return '<button class="chip" aria-pressed="'+selected+'">'+name+'</button>'}
function chips(selector,arr,onchange=()=>{}){
 $$(selector+' button').forEach(b=>b.onclick=()=>{
  toggle(arr,b.textContent)
  b.setAttribute('aria-pressed',arr.includes(b.textContent))
  onchange()
 })
}
function food(id,source='menu'){
 if(!visible(menu[id]))return
 const f=menu[id],old=state.cart[id],dishes=[...(old?.dishes||[])]
 const cat=family(id),draft={...state.avoid}
 let want=old?.want??50,mode=0
 let rated=old?.rated??(!!old&&old.want!==78)
 const prior=!!draft[cat]||!available(f).length
 if(prior)mode=draft[cat]||1
 openPanel('<div class="foodHead">'+pic(id)+'<h2 id="modalTitle">'+f.name+'</h2></div>'+
 '<div class="modes"><button>想吃</button><button>今天不吃</button><button>特别不想吃</button></div>'+
 '<p id="guide"></p><button id="allOut" class="chip">整类避开</button><div class="chips" id="variants"></div><div id="want">'+track('有点想吃','特别想吃',want)+'</div><button class="btn primary" id="add"></button>'+
 (source==='roll'?'<button class="change" data-roll>'+icon('die')+'再抽一张</button>':'')+(old?'<button class="change" id="remove">从清单移除</button>':'')+
 (source==='cart'?'<button class="change" id="cancel">返回清单</button>':''))
 const mark=key=>draft[key]===mode?delete draft[key]:draft[key]=mode
 const update=()=>{
  const blocked=!!draft[cat]||f.dishes.every(d=>draft[d])
  $$('.modes button').forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
  $('#allOut').hidden=!mode
  $('#allOut').textContent=draft[cat]?'整类已避开 · 点击恢复':'整类避开'
  $('#allOut').setAttribute('aria-pressed',!!draft[cat])
  $('#guide').textContent=mode?'点菜名盖章，再点一次撤销。也可以避开整类。':blocked?'已避开，切到对应标签可以恢复。':'可多选，留空就到店再选'
  $('#variants').innerHTML=f.dishes.map((d,i)=>{
   const flag=draft[d],liked=dishes.includes(d)
   return '<button data-index="'+i+'" class="chip stamp s'+(flag||0)+'" aria-pressed="'+(flag?true:liked)+'" '+(draft[cat]?'disabled':'')+'>'+d+(flag?'<small>'+(flag===1?'今天不吃':'避雷')+'</small>':'')+'</button>'
  }).join('')
  const change=JSON.stringify(draft)!==JSON.stringify(state.avoid)
  $('#want').hidden=!!mode||blocked
  $('#add').disabled=mode?!change:blocked&&!change
  $('#add').innerHTML=mode||blocked?(dishes.length&&!blocked?'保存选择和避雷':'保存避雷选择'):icon('heart')+(old?'保存修改':'加入想吃清单')
 }
 $$('.modes button').forEach((b,i)=>b.onclick=()=>{mode=i;update()})
 $('#allOut').onclick=()=>{if(draft[cat])delete draft[cat];else draft[cat]=mode;update()}
 $('#variants').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=f.dishes[+b.dataset.index]
  if(mode){mark(d);if(draft[d]&&dishes.includes(d))toggle(dishes,d)}
  else{delete draft[d];toggle(dishes,d)}
  update()
  const tag=$('#variants').children[b.dataset.index]
  if(!state.quiet)tag.animate([{transform:'scale(1.13) rotate(-5deg)'},{transform:'scale(.95)'},{transform:'none'}],{duration:300})
 }
 const input=$('#want input')
 input.oninput=()=>{rated=true;want=+input.value;updateTrack(input,want+'%')}
 updateTrack(input,want+'%');update()
 $('#add').onclick=()=>{
  state.avoid=draft
  const ok=available(f).length&&(!mode||dishes.length)
  if(ok)state.cart[id]={dishes:dishes.filter(d=>!draft[d]),want,rated}
  else if(old){
   const kept=old.dishes.filter(d=>!draft[d])
   if(!available(f).length||(!kept.length&&old.dishes.length))delete state.cart[id]
   else old.dishes=kept
  }
  syncOrder();counts();refresh()
  if(source==='cart')return cart()
  modal.close()
  if(ok)hearts($('.listBtn'))
  say(ok?(old?'已更新':'已收好')+' · '+f.name:'避雷清单已更新')
 }
 if($('#remove'))$('#remove').onclick=()=>{delete state.cart[id];syncOrder();counts();if(source==='cart')cart();else modal.close()}
 if($('#cancel'))$('#cancel').onclick=cart
}
function avoidText(k){return k.startsWith('@')?menu[+k.slice(1)].name+'（整类）':k}
function avoidPanel(back=false){
 const list=Object.keys(state.avoid)
 openPanel('<h2 id="modalTitle">避雷清单</h2><p>点菜卡可以标记整类或单道。两种都会从抽取和推荐里避开，点 × 恢复。</p>'+
 [1,2].map((n,i)=>'<h3>'+['今天不吃','特别不想吃'][i]+'</h3><div class="chips">'+(list.map((k,j)=>state.avoid[k]===n?'<button class="chip s'+n+'" data-undo="'+j+'">'+avoidText(k)+' ×</button>':'').join('')||'还没有')+'</div>').join('')+
 '<p>“今天不吃”隔天重开就会清空，“特别不想吃”会保留。</p><button class="change" id="clearOnce">清空「今天不吃」</button><button id="done" class="btn primary">'+(back?'返回清单':'继续选菜')+'</button>')
 const repaint=()=>{counts();refresh();avoidPanel(back)}
 $$('[data-undo]').forEach(b=>b.onclick=()=>{delete state.avoid[list[b.dataset.undo]];repaint()})
 $('#clearOnce').onclick=()=>{list.filter(k=>state.avoid[k]===1).forEach(k=>delete state.avoid[k]);repaint()}
 $('#done').onclick=()=>back?cart():modal.close()
}
$('#avoid').onclick=()=>avoidPanel()
function draw(pool){
 let fresh=pool.filter(f=>!state.drawn.includes(f.id))
 if(!fresh.length){state.drawn=[];fresh=pool}
 if(fresh.length>1)fresh=fresh.filter(f=>f.id!==state.last)
 const result=fresh[Math.floor(Math.random()*fresh.length)]
 state.drawn.push(result.id);state.last=result.id;save()
 return result
}
function roll(){
 const pool=eligible()
 if(!pool.length){say('没有可抽的菜了，试试调整避雷或辣度。');return}
 const item=draw(pool)
 if(state.quiet)return food(item.id,'roll')
 openPanel('<div class="lottery"><div id="roulette"></div><h2 id="modalTitle">小猫正在抽签…</h2><p>整池等概率 · 一轮不重样</p></div>')
 let i=0
 function spin(){
  if(!modal.open)return clearInterval(timer)
  if(++i===10)return food(item.id,'roll')
  $('#roulette').innerHTML=pic(pool[Math.floor(Math.random()*pool.length)].id)
 }
 spin();timer=setInterval(spin,85)
}
function cart(){
 const list=picks()
 if(!list.length){
  openPanel('<img class="modalPic" alt="" src="assets/m7.webp"><h2 id="modalTitle">想吃清单还是空的</h2><p>挑一道想吃的，或者让小猫帮你选。</p><a class="btn primary" href="#menu" id="browse">去逛菜单</a><button class="change" data-roll>'+icon('die')+'随机抽一张</button><button class="change" id="avoidCart">避雷清单</button>')
  $('#browse').onclick=()=>modal.close()
  $('#avoidCart').onclick=()=>avoidPanel(true)
  return
 }
 openPanel('<h2 id="modalTitle">我的想吃清单</h2><p>点菜名可以改，选了两道就能对战</p>'+
 '<div class="games"><button id="battle" '+(list.length<2?'disabled':'')+'>卡牌 VS</button><button id="rank">从夯到拉</button></div>'+
 list.map((p,i)=>'<div class="row">'+dishArt(p)+'<button data-edit="'+p.id+'">'+(state.champ===p.key?'🏆 ':i+1+'. ')+p.name+'<small>'+(p.name===menu[p.id].name?'到店再选':menu[p.id].name)+(p.rated?' · '+p.want+'%':'')+(tier(p)?' · '+tier(p):'')+'</small></button><button aria-label="移除'+p.name+'" data-remove="'+i+'">'+icon('close')+'</button></div>').join('')+
 '<button class="change" id="avoidCart">避雷清单 · '+Object.keys(state.avoid).length+'</button>'+
 '<button class="placeLink" id="districts"><b>北京 · 去哪儿吃？</b><span>'+areaSummary()+'</span>'+icon('arrow')+'</button>'+
 '<h3>吃饱了，还想…</h3><div id="afters" class="chips">'+afters.map(name=>chip(name,state.after.includes(name))).join('')+'</div><textarea class="note" maxlength="160" placeholder="其他忌口，或想补充的话（选填）" aria-label="忌口或留言"></textarea><button class="btn primary" id="finish">生成双人小票 '+icon('arrow')+'</button>')
 $('#avoidCart').onclick=()=>avoidPanel(true)
 $('#battle').onclick=()=>battle(list)
 $('#rank').onclick=()=>rankBoard()
 $('#districts').onclick=()=>places()
 chips('#afters',state.after,save)
 $('.note').value=state.note
 $('.note').oninput=e=>{state.note=e.target.value;save()}
 $$('[data-edit]').forEach(b=>b.onclick=()=>food(+b.dataset.edit,'cart'))
 $$('[data-remove]').forEach(b=>b.onclick=()=>{
  const {id,name}=list[+b.dataset.remove],v=state.cart[id]
  if(v.dishes.length>1)toggle(v.dishes,name)
  else delete state.cart[id]
  syncOrder();counts();cart()
 })
 $('#finish').onclick=ticket
}

function ticket(){
 const lines=[]
 if(state.mood.length)lines.push('今天的心情 · '+state.mood.map(i=>moods[i][0]).join('、'))
 if(state.touched.length)lines.push([...state.touched].sort().map(i=>['饭量','浓淡','辣度','尝鲜'][i]+' · '+level(i,state.taste[i])+'  '+state.taste[i]+'/100').join('\n'))
 receiptLines(lines)
 if(state.after.length)lines.push('饭后想一起 · '+state.after.join('、'))
 if(state.note.trim())lines.push('小备注 · '+state.note.trim())
 const text='今日点菜单\n\n'+lines.join('\n\n')+'\n\n选好啦，开饭吧！'
 openPanel('<div class="ticket"><img alt="" src="assets/m4.webp"><h2 id="modalTitle">今日点菜单</h2><pre></pre><b>选好啦，开饭吧！</b></div><p>小票只在本机，记得发给约你吃饭的人哦。</p><div class="ticketTools"><button class="btn primary" id="copy">复制小票</button><button class="btn" id="asPic">生成图片</button>'+(navigator.share?'<button class="change" id="share">分享</button>':'')+'</div><button class="change" id="back">返回修改</button>')
 $('.ticket pre').textContent=lines.join('\n\n')
 $('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(text);say('复制好了，去聊天框粘贴吧！')}
  catch{
   let area=$('#manual')
   if(!area){area=document.createElement('textarea');area.className='note';area.id='manual';area.readOnly=true;area.value=text;$('.ticketTools').before(area)}
   area.focus();area.select();area.setSelectionRange(0,text.length)
   say(document.execCommand('copy')?'已复制小票':'长按选中的小票文字即可复制')
  }
 }
 if($('#share'))$('#share').onclick=async()=>{try{await navigator.share({text})}catch(e){if(e.name!=='AbortError')say('请使用复制小票')}}
 $('#back').onclick=cart
 $('#asPic').onclick=()=>picture(lines)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.hasAttribute('data-cart'))cart()
 if(b.hasAttribute('data-roll'))roll()
 if(b.hasAttribute('data-food'))food(+b.dataset.food)
})



async function picture(lines){
 const btn=$('#asPic')
 btn.disabled=true
 try{
  const cat=$('.ticket img')
  await Promise.all([cat.decode(),document.fonts.ready])
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  const font='30px "PingFang SC","Microsoft YaHei",sans-serif'
  ctx.font=font
  const rows=[]
  for(const block of lines){
   for(const str of block.split('\n')){
    let row=''
    for(const c of str){
     if(ctx.measureText(row+c).width>578){rows.push(row);row=''}
     row+=c
    }
    rows.push(row)
   }
   rows.push('')
  }
  const height=420+rows.length*49
  canvas.width=1440;canvas.height=height*2
  ctx.scale(2,2)
  ctx.fillStyle='#fff2de';ctx.fillRect(0,0,720,height)
  ctx.fillStyle='#fffdf4';ctx.fillRect(35,35,650,height-70)
  ctx.fillStyle='#ffa898'
  for(let i=0;i<720;i+=48)for(const y of [0,height-22])ctx.fillRect(i,y,24,22)
  ctx.drawImage(cat,284,46,152,152)
  ctx.fillStyle='#522e20';ctx.font='54px Cookie,sans-serif';ctx.textAlign='center'
  ctx.fillText('今日点菜单',360,249)
  ctx.strokeStyle='#ddb994';ctx.lineWidth=3;ctx.setLineDash([10,8])
  for(const y of [285,height-139]){ctx.beginPath();ctx.moveTo(70,y);ctx.lineTo(650,y);ctx.stroke()}
  ctx.font=font;ctx.textAlign='left'
  rows.forEach((s,i)=>ctx.fillText(s,72,342+i*49))
  ctx.fillStyle='#c23d2b';ctx.textAlign='center';ctx.font='34px Cookie,sans-serif'
  ctx.fillText('选好啦，开饭吧！',360,height-77)
  const url=canvas.toDataURL('image/png')
  if(!modal.open||!btn.isConnected)return
  openPanel('<h2 id="modalTitle">双人小票</h2><p>长按图片保存，或下载后分享</p><img id="finished" alt="双人小票"><a class="btn primary saveImage" download="今日点菜单.png">下载小票</a><button class="change" id="toTicket">返回小票</button>')
  $('#finished').src=url;$('.saveImage').href=url;$('#toTicket').onclick=ticket
 }catch{say('当前浏览器无法生成图片，可以复制文字或截图。')}
 finally{btn.disabled=false}
}
