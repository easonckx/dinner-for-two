// Coordinates are measured in pages. Release follows the exact solution of
// x'' + 2*zeta*omega*x' + omega^2*x = 0, independent of display refresh rate.
function swipeRail(el,preview,commit,enabled=()=>true,turnDurationScale=1){
 const stage=el.parentElement
 let x=0,v=0,width=0,frame=0,drag=null,side=0,ghost,blurTimer,block=false
 const filterId='trail-'+el.id
 const ns='http://www.w3.org/2000/svg'
 const svg=document.createElementNS(ns,'svg')
 svg.setAttribute('width','0');svg.setAttribute('height','0')
 svg.style.cssText='position:absolute;pointer-events:none;width:0;height:0'
 svg.innerHTML='<defs><filter id="'+filterId+'" x="-12%" width="124%"><feGaussianBlur stdDeviation="0 0"/></filter></defs>'
 stage.append(svg)
 const blurNode=svg.querySelector('feGaussianBlur')
 function clear(){
  cancelAnimationFrame(frame);clearTimeout(blurTimer)
  frame=x=v=side=0
  el.style.transform='';el.style.filter=''
  stage.classList.remove('pulling')
  ghost?.remove();ghost=null
 }
 function showNeighbor(dir){
  if(side===dir&&ghost)return
  side=dir;ghost?.remove()
  ghost=document.createElement('div')
  ghost.className='ghostPage '+el.className
  ghost.inert=true;ghost.setAttribute('aria-hidden','true')
  ghost.innerHTML=preview(dir)
  stage.append(ghost)
 }
 function blur(speed){
  const sigma=Math.min(4.2,Math.max(0,(Math.abs(speed)*width-460)*.00118))
  blurNode.setAttribute('stdDeviation',sigma.toFixed(1)+' 0')
  const filter=sigma>.25?'url(#'+filterId+')':''
  el.style.filter=filter
  if(ghost)ghost.style.filter=filter
 }
 function paint(impact=0,rate=1){
  if(state.quiet)return
  if(Math.abs(x)>.078||!ghost)showNeighbor(x<0?1:-1)
  const put=(node,n)=>{
   const d=Math.min(1,Math.abs(n))
   node.style.transform='translate3d('+(n*width).toFixed(2)+'px,0,0) rotate('+(n*1.9)+'deg) scale('+(1-d*.055-impact)+','+(1-d*.055+impact*.65)+')'
  }
  put(el,x)
  if(ghost)put(ghost,x+side)
  blur(v*rate)
 }
 function settle(dir,velocity){
  clearTimeout(blurTimer);cancelAnimationFrame(frame)
  if(dir){
   commit(dir)
   x+=dir
   side=0;ghost?.remove();ghost=null
  }
  if(state.quiet){clear();return}
  // Stretch the whole turn, including the bounce, without slowing direct dragging.
  const rate=dir?1/turnDurationScale:1
  const start=performance.now(),initial=x
  const speed=Math.max(-5.6,Math.min(5.6,velocity))
  const omega=19.5,ratio=dir ? .66 : .73,d=omega*ratio,w=omega*Math.sqrt(1-ratio*ratio)
  const a=initial,b=(speed+d*a)/w
  let hit=-1
  function animate(now){
   const t=Math.max(0,(now-start)*rate/1000),c=Math.cos(w*t),s=Math.sin(w*t),decay=Math.exp(-d*t)
   x=decay*(a*c+b*s);v=decay*w*(b*c-a*s)-d*x
   if(hit<0&&x*initial<0)hit=t
   const u=t-hit
   const squash=hit<0?0:Math.sin(27*u)*Math.exp(-12*u)*(.036+.004*Math.abs(speed))
   paint(squash,rate)
   if(state.quiet||t>.62||(Math.abs(x)*width<.24&&Math.abs(v)*width<8&&t>.27))clear()
   else frame=requestAnimationFrame(animate)
  }
  animate(start)
 }
 function turn(dir){
  if(!enabled()||drag)return
  width=el.clientWidth+18
  if(Math.abs(x)>.36&&Math.sign(x)===dir)clear()
  settle(dir,-dir*2.25)
 }
 stage.addEventListener('click',e=>{
  if(block&&e.detail){e.preventDefault();e.stopImmediatePropagation();block=false}
 },true)
 stage.addEventListener('dragstart',e=>e.preventDefault())
 stage.addEventListener('pointerdown',e=>{
  block=false
  if(!enabled()||!e.isPrimary||e.button!==0)return
  width=el.clientWidth+18
  drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,t:e.timeStamp,active:false}
 })
 stage.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.pointer)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.active){
   if(Math.max(Math.abs(dx),Math.abs(dy))<6)return
   if(Math.abs(dx)<Math.abs(dy)*1.12){drag=null;return}
   cancelAnimationFrame(frame)
   stage.setPointerCapture(e.pointerId)
   stage.classList.add('pulling')
   drag.active=true;drag.start=x;v=0
  }
  const dt=Math.max(5,e.timeStamp-drag.t)
  const rate=(e.clientX-drag.last)*1000/(dt*width)
  v=v*.32+rate*.68
  drag.last=e.clientX;drag.t=e.timeStamp
  const delta=drag.start+dx/width
  x=Math.abs(delta)<.95?delta:Math.sign(delta)*(.95+.1*Math.tanh((Math.abs(delta)-.95)*3))
  paint()
  clearTimeout(blurTimer);blurTimer=setTimeout(()=>blur(0),46)
 })
 function end(e){
  if(e.type==='lostpointercapture'&&e.target!==stage)return
  if(!drag||e.pointerId!==drag.pointer)return
  const last=drag;drag=null
  if(!last.active)return
  block=true
  const speed=v*Math.max(0,1-(e.timeStamp-last.t)/96)
  const projected=x+Math.min(.46,Math.max(-.46,speed*.15))
  const dir=e.type==='pointerup'&&Math.abs(projected)>.24?-Math.sign(projected):0
  settle(dir,dir?speed:e.type==='pointercancel'?0:speed*.4)
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,end)
 return {turn,reset:()=>{drag=null;clear()}}
}
