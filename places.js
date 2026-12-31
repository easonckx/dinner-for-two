// Translate saved picks by original ID when switching from the 50-location list.
if(state.placeVersion!==4){
 state.places=state.places.map(id=>previousPlaceIDs.indexOf(id)).filter(id=>id>=0)
 state.placeVersion=4
 save()
}
const districtOrder=[2,0,1,5,11,6,10]
function places(){
 let selected=state.places.slice(),any=state.anywhere,focus=selected[0]??0,region=-1,frame
 openPanel('<h2 id="modalTitle">北京，去哪儿吃？</h2>'+
 '<div class="mapBox"><svg id="beijing" viewBox="0 0 600 340" aria-label="北京商圈示意图"><g id="land"></g><g id="mapLabels"></g><g id="pins"></g></svg>'+
 '<button id="city">全市</button><small>商圈示意 · DataV / 高德</small></div>'+
 '<div id="mapChoice"></div><div class="mapSearch"><select id="district" aria-label="查看行政区"><option value="-1">全部区域</option>'+districtOrder.map(i=>'<option value="'+i+'">'+districts[i][0]+'区</option>').join('')+'</select><input id="placeQ" type="search" aria-label="搜索商圈" placeholder="搜商圈或区名"></div>'+
 '<div id="spots" aria-label="按区分列，左右滑动查看更多"></div><div class="mapSave"><button class="chip" id="anywhere">都行</button><button class="btn primary" id="savePlace"></button><button id="skipPlace">取消</button></div>')
 modal.className='mapDialog'
 const land=$('#land'),labels=$('#mapLabels'),pins=$('#pins'),district=$('#district'),q=$('#placeQ'),box=$('#mapChoice')
 const fills=['#f6be9b','#f3d790','#f6d6ad','#b8d6b1','#c6d9dd','#b3d6c9','#e8d4b9','#facf9d','#efd8a6','#cadba6','#eac1b0','#bedfcd','#c1dcb9','#c1d5d8','#f9d9a7','#e8d6b0']
 land.innerHTML=districts.map(([name,x,y,d],i)=>'<path data-region="'+i+'" d="'+d+'" fill="'+fills[i]+'"><title>'+name+'区</title></path>').join('')
 labels.innerHTML=districts.map(([name],i)=>'<text data-region="'+i+'">'+name+'</text>').join('')
 pins.innerHTML=areas.map(([name],i)=>'<g data-spot="'+i+'"><circle r="10"/><title>'+name+'</title></g>').join('')+'<g id="drop"><path d="M0 0 Q-20 -20 -20 -33 A20 20 0 1 1 20 -33 Q20 -20 0 0" fill="#ef5039" stroke="#fff9e8" stroke-width="4"/><circle cx="0" cy="-33" r="7" fill="#fff9e8"/></g>'
 const drop=$('#drop')
 let camera=[778,1140,1.12]
 function paint([cx,cy,k]){
  land.setAttribute('transform','translate(300 170) scale('+k+') translate('+(-cx)+' '+(-cy)+')')
  const project=(x,y)=>[300+(x-cx)*k,170+(y-cy)*k]
  const dot=focus===null?null:project(...areas[focus].slice(3))
  districts.forEach(([,x,y],i)=>{
   const [px,py]=project(x,y),label=labels.children[i]
   label.setAttribute('x',px);label.setAttribute('y',py)
   const small=k<.4&&[0,1,3,4].includes(i)
   const near=areas.some((entry,j)=>{
    const [mx,my]=project(...entry.slice(3))
    return k>.5&&j!==focus&&Math.abs(my-py)<15&&Math.abs(mx-px)<33
   })
   label.style.display=small||near||px<35||px>565||py<22||py>314||dot&&Math.hypot(px-dot[0],py-dot[1])<63?'none':''
   label.style.fontSize=(k<.45?16:i<=1&&k<1.6?17:22)+'px'
  })
  areas.forEach(([, ,r,x,y],i)=>{
   const pin=pins.children[i],[px,py]=project(x,y)
   pin.style.display=k<.5||i===focus||region>=0&&r!==region?'none':''
   pin.setAttribute('transform','translate('+px+' '+py+') scale('+(selected.includes(i)?1:k<1.4?.52:.74)+')')
   pin.classList.toggle('marked',selected.includes(i))
  })
  drop.style.display=dot?'':'none'
  if(dot)drop.setAttribute('transform','translate('+dot.join(' ')+')')
 }
 function fly(dest){
  const from=camera,start=performance.now()
  cancelAnimationFrame(frame)
  const active=focus===null?region:areas[focus][2]
  Array.from(land.children).forEach((path,i)=>path.classList.toggle('lit',i===active))
  function tick(now){
   if(!land.isConnected)return
   const t=state.quiet?1:clamp((now-start)/540),v=ease(t)
   camera=dest.map((n,i)=>from[i]+(n-from[i])*v)
   camera[2]*=1-Math.min(.46,Math.hypot(dest[0]-from[0],dest[1]-from[1])/880)*Math.sin(t*Math.PI)
   paint(camera)
   if(t<1)frame=requestAnimationFrame(tick)
  }
  tick(start)
 }
 function detail(){
  if(focus===null){
   box.innerHTML='<b>'+(region<0?'北京 · '+areas.length+' 个商圈':districts[region][0]+'区')+'</b><small>点地图上的区，或从下面挑一个商圈。</small>'
  }else{
   const [name,desc,r]=areas[focus],at=selected.indexOf(focus)
   box.innerHTML='<div><b>'+name+'</b><small> · '+districts[r][0]+'区</small></div><div><button id="mark">'+(at<0?'＋ 想去':'移除')+'</button><button id="star" aria-pressed="'+(at===0)+'">'+(at===0?'★ 首选':'☆ 设首选')+'</button></div><small>'+desc+'</small>'
   $('#mark').onclick=()=>{toggle(selected,focus);any=false;sync()}
   $('#star').onclick=()=>{selected=[focus,...selected.filter(i=>i!==focus)];any=false;sync()}
  }
  $('#anywhere').setAttribute('aria-pressed',any)
  $('#savePlace').textContent=selected.length?'选好了 · '+selected.length:any?'去哪儿都行':'暂不选择'
 }
 function listing(){
  const query=q.value.trim()
  const spots=$('#spots'),sx=spots.scrollLeft,sy=spots.scrollTop
  spots.innerHTML=districtOrder.map(d=>{
   const entries=areas.map(([name,,r],i)=>{
   if(d!==r)return ''
   if(region>=0&&r!==region||!(name+districts[r][0]+'区').includes(query))return ''
   const at=selected.indexOf(i)
   return '<button data-spot="'+i+'" aria-pressed="'+(focus===i)+'">'+(at===0?'★ ':at>0?'✓ ':'')+name+'</button>'
   }).join('')
   return entries?'<section class="areaColumn"><h3>'+districts[d][0]+'区</h3>'+entries+'</section>':''
  }).join('')||'<small>没有匹配的商圈</small>'
  spots.scrollLeft=sx;spots.scrollTop=sy
 }
 function sync(){detail();listing();paint(camera)}
 function visit(i,animate=true){
  focus=i
  const [,,,x,y]=areas[i]
  const dest=[x,y-6,1.65]
  if(!animate)camera=dest
  sync();fly(dest)
 }
 function changeRegion(r){
  if(r!==-1&&!districtOrder.includes(r)){say('这个区暂时没有备选商圈');return}
  district.value=r;region=r;q.value='';focus=null;sync()
  $('#spots').scrollTop=0;$('#spots').scrollLeft=0
  if(r===-1)return fly([835,845,.194])
  const bb=land.children[r].getBBox()
  fly([bb.x+bb.width/2,bb.y+bb.height/2,Math.min(4.6,490/bb.width,285/bb.height)])
 }
 $('#beijing').onclick=e=>{
  const m=e.target.closest('[data-spot]'),r=e.target.closest('[data-region]')
  if(m){visit(+m.dataset.spot);$('#spots [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})}
  else if(r)changeRegion(+r.dataset.region)
 }
 $('#spots').onclick=e=>{if(e.target.matches('button'))visit(+e.target.dataset.spot)}
 $('#city').onclick=()=>changeRegion(-1)
 district.onchange=()=>changeRegion(+district.value)
 q.oninput=()=>{region=-1;district.value=-1;listing();$('#spots').scrollTop=0;$('#spots').scrollLeft=0}
 $('#anywhere').onclick=()=>{any=!any;selected=[];sync()}
 $('#savePlace').onclick=()=>{state.places=selected;state.anywhere=any;save();cart()}
 $('#skipPlace').onclick=cart
 visit(focus,false)
}
