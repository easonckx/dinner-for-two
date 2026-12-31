// Follow scroll position in either direction. Measure layout only when it changes.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const ease=x=>x*x*(3-2*x)
let raf=0,layers=[],depths=[]
function layoutY(el){
 let y=0
 for(let n=el;n;n=n.offsetParent)y+=n.offsetTop
 return y
}
function measure(){
 const rows=[
  ['#mood h2,#menu h2',38],['.step>.hint',22],['.moodbox',0],
  ['.adjust h2',36],['.adjust .hint',14],['.track',0],['.pick',22],
  ['.find,#filters',0],['#shelf',14],['footer .logo',18]
 ]
 layers=rows.flatMap(([s,dy])=>$$(s).filter(el=>el.closest('main,footer')).map(el=>({el,y:layoutY(el),dy})))
 depths=$$('.scene,.ribbon,.moodbox,.taster,.pick,#shelf,footer').map(el=>({el,y:layoutY(el)+el.offsetHeight/2}))
 onScroll()
}
function onScroll(){
 if(raf)return
 raf=requestAnimationFrame(()=>{
  raf=0
  const h=innerHeight,s=scrollY,quiet=state.quiet
  const atBottom=s+h>=document.documentElement.scrollHeight-4
  const active=['menu','taste','mood'].find(id=>$('#'+id).getBoundingClientRect().top<h*.42)
  $('.dock').hidden=$('.listBtn .count').textContent==='0'||s<$('#taste').offsetTop-300||active==='menu'
  $$('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+active))
  for(const {el,y,dy} of layers){
   const delta=y-s
   const into=clamp((h-delta-6)/Math.min(h*.27,206))
   const out=clamp((delta+el.offsetHeight+10)/Math.min(148,h*.19))
   const t=quiet?1:ease(Math.min(atBottom?1:into,out))
   el.style.opacity=String(.06+.94*t)
   if(dy)el.style.translate='0 '+((delta<0?-1:1)*(1-t)*dy).toFixed(1)+'px'
  }
  for(const {el,y} of depths){
   const t=quiet?0:clamp((s+h*.5-y)/h,-.85,.85)
   el.style.setProperty('--depth',t.toFixed(4))
  }
  scene.style.setProperty('--scroll',(quiet?0:innerWidth<=820?clamp(s*.065,0,14):clamp(s*.16,0,62))+'px')
  $('.hero').style.setProperty('--drift',(quiet?0:clamp(s*.1,0,52))+'px')
 })
}
addEventListener('scroll',onScroll,{passive:true})
addEventListener('resize',measure)
$('#motion').addEventListener('click',onScroll)
const sizes=new ResizeObserver(measure)
$$('main,.step,.hero,.taster,.moodbox,#shelf').forEach(el=>sizes.observe(el))
measure()
