const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const pic=(id,p='f',lazy=false)=>'<img alt="" '+(lazy?'loading="lazy" decoding="async" fetchpriority="low" ':'')+'src="assets/'+p+(p==='f'?menu[id].art:id)+'.webp">'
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
// The fifth tap opens a little letter. Keep the artwork out of the initial load.
function openWish(){
 clearTimeout(timeout)
 toast.className=''
 const box=document.createElement('dialog')
 box.id='wish'
 box.setAttribute('aria-label','恭喜获得许愿卡一张！')
 box.innerHTML=`
 <button class="round wishClose" aria-label="关闭许愿卡" autofocus>${icon('close')}</button>
 <div class="wishStage">
  <div class="wishGlow"></div>
  <div class="wishMail" aria-hidden="true">
   <img class="postCat" src="assets/m7.webp" alt="">
   <div class="mailBack"></div>
   <div class="mailLid"></div>
  </div>
  <div class="wishMail wishFace" aria-hidden="true">
   <div class="mailPocket"></div>
   <div class="mailSeal">${icon('paw')}</div>
  </div>
  <article class="wishCard">
   <div class="wishFrame">
    <div class="wishLab">和你吃饭研究所</div>
    <div class="wishCat"><img src="assets/m11.webp" alt=""></div>
    <h2>${icon('spark')}许愿卡${icon('spark')}</h2>
    <p>愿望可以慢慢想，<br>想好了再告诉我吧。</p>
    <div class="wishStub"><span>NO. 001</span><span>WISH TICKET</span></div>
    <div class="pawStamp" aria-hidden="true">${icon('paw')}</div>
   </div>
  </article>
  <div class="wishStars" aria-hidden="true"></div>
 </div>
 <div class="wishActions">
  <button class="btn primary wishKeep">${icon('paw')}收下许愿卡</button>
  <button class="wishReplay">${icon('swap')}再看一次</button>
 </div>`
 document.body.append(box)
 const stage=box.querySelector('.wishStage')
 const stars=box.querySelector('.wishStars')
 for(let i=0;i<24;i++){
  const angle=(i+.5)*Math.PI/12, radius=55+(i%5)*4
  const spark=document.createElement('i')
  spark.style.setProperty('--x',Math.cos(angle)*radius+'%')
  spark.style.setProperty('--y',Math.sin(angle)*radius+'%')
  spark.style.setProperty('--delay',1.28+i%4*.065+'s')
  spark.style.setProperty('--turn',i%2?'105deg':'-78deg')
  spark.innerHTML=icon(i%3?'spark':'heart')
  stars.append(spark)
 }
 function anchor(){
  const from=$('#chef').getBoundingClientRect(),to=stage.getBoundingClientRect()
  stage.style.setProperty('--fromX',from.left+from.width*.5-to.left-to.width*.5+'px')
  stage.style.setProperty('--fromY',from.top+from.height*.46-to.top-to.height*.5+'px')
 }
 box.onclose=()=>box.remove()
 box.querySelector('.wishClose').onclick=()=>box.close()
 box.onclick=e=>{if(e.target===box&&!box.classList.contains('collected')&&(state.quiet||getComputedStyle(box.querySelector('.wishActions')).visibility==='visible'))box.close()}
 box.querySelector('.wishReplay').onclick=()=>{
  anchor()
  box.classList.add('restarting')
  void box.offsetWidth
  box.classList.remove('restarting')
 }
 box.querySelector('.wishKeep').onclick=async()=>{
  if(box.classList.contains('collected'))return
  box.classList.add('collected')
  anchor()
  if(!state.quiet){
   const fly=stage.animate([{transform:'scale(1.06) rotate(4deg)',offset:.23},
    {transform:'translate(var(--fromX),var(--fromY)) scale(.08) rotate(-14deg)',opacity:0}],
    {duration:510,easing:'cubic-bezier(.5,0,.76,.36)',fill:'forwards'})
   await fly.finished.catch(()=>{})
  }
  if(!box.open)return
  box.close()
  hearts($('#chef'))
  say('恭喜获得许愿卡一张！')
 }
 box.showModal()
 anchor()
}
let hello=0
$('#chef').onclick=e=>{
 const step=hello++%5
 if(step===4)return openWish()
 if(step===2&&!state.quiet)(new Image()).src='assets/m11.webp'
 hearts(e.currentTarget)
 say(['想吃什么？小猫来记！','今天也要好好吃饭。','再戳两下，看看小猫藏了什么。','还有一下……'][step])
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
const strip=[38,32,2,9,7,3,18,4,15,14,30,6]
$('#ticker').innerHTML=[0,1].map(copy=>'<div class="run" '+(copy?'aria-hidden="true"':'')+'>'+strip.map(i=>'<button '+(copy?'tabindex="-1"':'')+' data-food="'+i+'">'+pic(i,'ribbon',true)+menu[i].name+'</button>'+icon('heart')).join('')+'</div>').join('')
let page=0
function toggle(arr,value){
 const index=arr.indexOf(value)
 if(index===-1)arr.push(value)
 else arr.splice(index,1)
}
function catsHTML(n){
 return moods.map(([name],i)=>Math.floor(i/6)!==n?'':'<button class="cat" style="--bg:'+['#ffeab7','#e5eedb','#ffdfd8','#ffe7c8','#f7dfe6','#e6ebf5'][i%6]+'" data-mood="'+i+'" aria-pressed="'+state.mood.includes(i)+'">'+pic(i,'m',true)+name+'</button>').join('')
}
function cats(n,slide=false){
 page=n
 $('#cats').innerHTML=catsHTML(n)
 $$('.pages button').forEach((el,i)=>{el.classList.toggle('active',page===i);el.setAttribute('aria-pressed',page===i)})
 if(!state.quiet&&!slide)$$('#cats .cat img').forEach((el,i)=>el.animate([{scale:.65,rotate:'-9deg'},{scale:1.08},{scale:1}],{duration:350,delay:i*40,fill:'backwards'}))
 feedback()
}
function feedback(){
 const hidden=state.mood.filter(i=>Math.floor(i/6)!==page)
 const here=state.mood.filter(i=>Math.floor(i/6)===page)
 $('#response').textContent=here.length?moods[here.at(-1)][2]:''
 $('#elsewhere').hidden=!hidden.length
 $('#elsewhere').textContent='另一组还选了「'+hidden.map(i=>moods[i][0]).join('、')+'」'
}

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
const moodRail=swipeRail($('#cats'),()=>catsHTML(1-page),()=>cats(1-page,true))
$('#moreCat').onclick=()=>moodRail.turn(1)
$('#elsewhere').onclick=()=>moodRail.turn(page?-1:1)
$$('.pages button').forEach((b,i)=>b.onclick=()=>{if(i!==page)moodRail.turn(i-page)})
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
  show();if(!requestTimer)requestTimer=setTimeout(()=>{requestTimer=0;recommend()},220)
 }
 input.onchange=()=>{if(requestTimer){clearTimeout(requestTimer);requestTimer=0;recommend()}save()}
})

function counts(){
 updateCards()
 const count=picks().length
 $$('.count').forEach(el=>el.textContent=count)
 $('#avoid').textContent='避雷清单 '+Object.keys(state.avoid).length

 $$('.run button').forEach(b=>b.disabled=!available(menu[b.dataset.food]).length)
 onScroll();save()
}

let timer
function openPanel(html){
 modal.className=""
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
function food(id,source='menu',suggested=''){
 if(!visible(menu[id]))return
 const f=menu[id],old=state.cart[id],dishes=[...(old?.dishes||[])]
 if(suggested&&available(f).includes(suggested)&&!dishes.includes(suggested))dishes.push(suggested)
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


document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.hasAttribute('data-cart'))cart()
 if(b.hasAttribute('data-roll'))roll()
 if(b.hasAttribute('data-food'))food(+b.dataset.food)
})
