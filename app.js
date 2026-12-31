const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const pic=(id,p='f',lazy=false)=>'<img alt="" '+(lazy?'loading="lazy" ':'')+'src="assets/'+p+id+'.webp">'
const key='dinner-lab-v1'
let state={mood:[],taste:[65,50,26,40],cart:{},after:[],note:'',touched:[],quiet:matchMedia('(prefers-reduced-motion: reduce)').matches}
try{Object.assign(state,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function motion(){
 document.documentElement.classList.toggle('quiet',state.quiet)
 document.documentElement.classList.toggle('motion',!state.quiet)
 const btn=$('#motion')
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
 say(['今天想吃什么？我来记！','已经把最好吃的那口留给你啦。','再戳两下，告诉你一个秘密。','凑近一点……','其实，吃什么都可以。我只是想和你一起吃饭。'][hello++%5])
}
const scene=$('.scene')
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||state.quiet||scrollY>800)return
 scene.style.setProperty('--dx',((e.clientX/innerWidth-.5)*14)+'px')
 scene.style.setProperty('--dy',((e.clientY/innerHeight-.5)*10)+'px')
},{passive:true})
function onScroll(){
 scene.style.setProperty('--scroll',Math.min(scrollY*.065,32)+'px')
 $('.dock').hidden=!Object.keys(state.cart).length||scrollY<$('#taste').offsetTop-300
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
const strip=[0,1,2,9,7,3,18,4,15,14,30,6]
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
 $('#response').textContent=hidden.length?'另一组还选了「'+hidden.map(i=>moods[i][0]).join('、')+'」':state.mood.length?moods[state.mood.at(-1)][2]:''
}
$('#cats').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 const i=+b.dataset.mood
 toggle(state.mood,i)
 b.setAttribute('aria-pressed',state.mood.includes(i))
 if(state.mood.includes(i))hearts(b)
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
 const affinity=state.mood.reduce((v,i)=>v+(moods[i][1].includes(item.id)?1:0),0)
 return item.profile.reduce((v,n,i)=>{
  const diff=n-state.taste[i]/10
  return v+diff*diff*(state.touched.includes(i)?2.2:0.65)*(i===2&&diff>0?1.8:1)
 },0)-affinity*23
}
function ranked(){
 return menu.slice().sort((a,b)=>score(a)-score(b))
}
function recommend(){
 const pool=ranked().filter(f=>state.taste[2]!==0||!f.profile[2])
 const item=pool[offset%pool.length]
 if(pickId===item.id)return
 pickId=item.id
 $('#choice').innerHTML=pic(item.id)+'<span>'+item.name+' '+icon('arrow')+'</span>'
}
$('#choice').onclick=()=>food(pickId)
$('#change').onclick=()=>{offset++;recommend()}
$('#filters').innerHTML=groups.map((name,i)=>'<button class="chip" data-group="'+i+'">'+name+'</button>').join('')
$('#filters').onclick=e=>{
 if(!e.target.hasAttribute('data-group'))return
 group=+e.target.dataset.group;limit=12;renderMenu()
}
function renderMenu(){
 $$('#filters button').forEach((b,i)=>{b.classList.toggle('active',i===group);b.setAttribute('aria-pressed',group===i)})
 const items=ranked().filter(f=>!group||f.group===group)
 $('#grid').innerHTML=items.slice(0,limit).map(f=>'<button class="dish" data-food="'+f.id+'">'+pic(f.id,'f',true)+(state.cart[f.id]?icon('heart'):'')+f.name+'<small>'+f.dishes.slice(0,2).join(' · ')+'</small></button>').join('')
 $('#moreFood').hidden=items.length<=limit
}
$('#moreFood').onclick=()=>{limit+=12;renderMenu()}
function refresh(){offset=0;recommend();renderMenu();save()}
function counts(){
 const count=Object.keys(state.cart).length
 $$('.count').forEach(el=>el.textContent=count)
 $$('.dish').forEach(b=>{
  if(state.cart[b.dataset.food]&&!b.querySelector('svg'))b.insertAdjacentHTML('beforeend',icon('heart'))
  else if(!state.cart[b.dataset.food])b.querySelector('svg')?.remove()
 })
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
 const f=menu[id],old=state.cart[id],dishes=[...(old?.dishes||[])]
 let want=old?.want??78
 openPanel('<img class="modalPic" alt="" src="assets/f'+id+'.webp"><h2 id="modalTitle">'+f.name+'</h2><p>挑几道想吃的，留空就到店再选</p><div class="chips" id="variants">'+f.dishes.map(name=>chip(name,dishes.includes(name))).join('')+'</div>'+track('有点想吃','非它不可',want)+'<button class="btn primary" id="add">'+icon('heart')+(old?'保存修改':'加入想吃清单')+'</button>'+(source==='roll'?'<button class="change" data-roll>'+icon('die')+'再抽一次</button>':old?'<button class="change" id="remove">从清单移除</button>':''))
 chips('#variants',dishes)
 const input=$('#panel input')
 input.oninput=()=>{want=+input.value;updateTrack(input,want+'%')}
 input.oninput()
 $('#add').onclick=()=>{
  state.cart[id]={dishes,want};counts()
  if(source==='cart')return cart()
  modal.close();hearts($('.listBtn'));say((old?'已更新':'已收好')+' · '+f.name)
 }
 if($('#remove'))$('#remove').onclick=()=>{delete state.cart[id];counts();if(source==='cart')cart();else modal.close()}
}
let lastRoll
function roll(){
 const choices=ranked().filter(f=>f.id!==lastRoll&&(state.taste[2]!==0||!f.profile[2])&&(!group||group===f.group))
 const pool=choices.length?choices:ranked().filter(f=>f.id!==lastRoll&&(state.taste[2]!==0||!f.profile[2]))
 lastRoll=pool[Math.floor(Math.random()*Math.min(pool.length,10))].id
 if(state.quiet)return food(lastRoll,'roll')
 openPanel('<img alt="" class="modalPic" id="roulette" src="assets/f0.webp"><h2 id="modalTitle">小猫正在挑菜…</h2>')
 let i=0
 timer=setInterval(()=>{
  if(!modal.open)return clearInterval(timer)
  if(++i===10)return food(lastRoll,'roll')
  $('#roulette').src='assets/f'+pool[i%pool.length].id+'.webp'
 },90)
}
function ordered(){return Object.keys(state.cart).map(Number).sort((a,b)=>state.cart[b].want-state.cart[a].want)}
function details(i){const v=state.cart[i];return v.dishes.join('、')||'到店再选'}
function cart(){
 const items=ordered()
 if(!items.length){
  openPanel('<img class="modalPic" alt="" src="assets/m7.webp"><h2 id="modalTitle">想吃清单还是空的</h2><p>先挑一道心动的，或者让小猫帮你选。</p><a class="btn primary" href="#menu" id="browse">去逛菜单</a><button class="change" data-roll>'+icon('die')+'随机抽一道</button>')
  $('#browse').onclick=()=>modal.close()
  return
 }
 openPanel('<h2 id="modalTitle">我的想吃清单</h2><p>最想吃的放前面，点菜名可以改</p>'+items.map(i=>'<div class="row">'+pic(i)+'<button data-edit="'+i+'">'+menu[i].name+' · '+state.cart[i].want+'%<small>'+details(i)+'</small></button><button aria-label="移除'+menu[i].name+'" data-remove="'+i+'">'+icon('close')+'</button></div>').join('')+'<h3>吃饱了，还想一起…</h3><div id="afters" class="chips">'+afters.map(name=>chip(name,state.after.includes(name))).join('')+'</div><textarea class="note" maxlength="160" placeholder="忌口，或想悄悄说的话（选填）" aria-label="忌口或留言"></textarea><button class="btn primary" id="finish">生成双人小票 '+icon('arrow')+'</button>')
 chips('#afters',state.after,save)
 $('.note').value=state.note
 $('.note').oninput=e=>{state.note=e.target.value;save()}
 $$('[data-edit]').forEach(b=>b.onclick=()=>food(+b.dataset.edit,'cart'))
 $$('[data-remove]').forEach(b=>b.onclick=()=>{delete state.cart[b.dataset.remove];counts();cart()})
 $('#finish').onclick=ticket
}
function ticket(){
 const lines=[]
 if(state.mood.length)lines.push('今天的心情 · '+state.mood.map(i=>moods[i][0]).join('、'))
 if(state.touched.length)lines.push([...state.touched].sort().map(i=>['饭量','浓淡','辣度','尝鲜'][i]+' · '+level(i,state.taste[i])+'  '+state.taste[i]+'/100').join('\n'))
 lines.push(...ordered().map(i=>'♡ '+menu[i].name+'  '+state.cart[i].want+'%\n'+details(i)))
 if(state.after.length)lines.push('饭后想一起 · '+state.after.join('、'))
 if(state.note.trim())lines.push('小备注 · '+state.note.trim())
 const text='今天想和你吃\n\n'+lines.join('\n\n')+'\n\n选好啦，剩下的交给你 ♡'
 openPanel('<div class="ticket"><img alt="" src="assets/m4.webp"><h2 id="modalTitle">今天想和你吃</h2><pre></pre><b>选好啦，剩下的交给你 ♡</b></div><p>小票只在本机，记得发给约你吃饭的人哦。</p><div class="ticketTools"><button class="btn primary" id="copy">复制小票</button><button class="btn" id="asPic">生成图片</button>'+(navigator.share?'<button class="change" id="share">分享给他</button>':'')+'</div><button class="change" id="back">返回修改</button>')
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
cats(0);recommend();renderMenu();counts()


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
  ctx.fillText('今天想和你吃',360,249)
  ctx.strokeStyle='#ddb994';ctx.lineWidth=3;ctx.setLineDash([10,8])
  for(const y of [285,height-139]){ctx.beginPath();ctx.moveTo(70,y);ctx.lineTo(650,y);ctx.stroke()}
  ctx.font=font;ctx.textAlign='left'
  rows.forEach((s,i)=>ctx.fillText(s,72,342+i*49))
  ctx.fillStyle='#c23d2b';ctx.textAlign='center';ctx.font='34px Cookie,sans-serif'
  ctx.fillText('选好啦，剩下的交给你 ♡',360,height-77)
  const url=canvas.toDataURL('image/png')
  if(!modal.open||!btn.isConnected)return
  openPanel('<h2 id="modalTitle">双人小票</h2><p>长按图片保存，或下载后发给他</p><img id="finished" alt="双人小票"><a class="btn primary saveImage" download="今天想和你吃.png">下载小票</a><button class="change" id="toTicket">返回小票</button>')
  $('#finished').src=url;$('.saveImage').href=url;$('#toTicket').onclick=ticket
 }catch{say('当前浏览器无法生成图片，可以复制文字或截图。')}
 finally{btn.disabled=false}
}
