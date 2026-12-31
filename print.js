function ticket(){
 const lines=[]
 if(state.mood.length)lines.push('心情 · '+state.mood.map(i=>moods[i][0]).join('、'))
 if(state.touched.length)lines.push([...state.touched].sort().map(i=>['饭量','浓淡','辣度','尝鲜'][i]+' · '+level(i,state.taste[i])+'  '+state.taste[i]+'/100').join('\n'))
 receiptLines(lines)
 if(state.after.length)lines.push('饭后 · '+state.after.join('、'))
 if(state.note.trim())lines.push('备注 · '+state.note.trim())
 const text='今日点菜单\n\n'+lines.join('\n\n')+'\n\n选好啦，开饭吧！'
 const now=new Date()
 const two=n=>String(n).padStart(2,'0')
 const day=[now.getFullYear(),two(now.getMonth()+1),two(now.getDate())].join('/')
 const time=[two(now.getHours()),two(now.getMinutes()),two(now.getSeconds())].join(':')
 const num=(day+time).replace(/\D/g,'').slice(2)
 openPanel('<h2 id="modalTitle" class="sr">今日点菜单</h2><div class="machine"><span>NEKO · POS 02</span><i></i><div></div></div><div class="feed loading"><div class="printWait" role="status"><div class="loaderTrack"><i></i></div><span>正在打印小票</span><b></b><b></b><b></b></div><img id="paper" alt=""></div><div class="ticketTools"><button class="btn primary" id="copy">复制小票</button><button class="btn" id="asPic" disabled>保存图片</button>'+(navigator.share?'<button id="share" class="change">分享</button>':'')+'</div><button id="back" class="change">返回修改</button>')
 modal.className='printDialog'
 const paper=$('#paper'),download=$('#asPic')
 $('#back').onclick=cart
 $('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(text);say('复制好了，去聊天框粘贴吧！')}
  catch{
   let box=$('#manual')
   if(!box){box=document.createElement('textarea');box.className='note';box.id='manual';box.readOnly=true;box.value=text;$('.ticketTools').before(box)}
   box.focus();box.select();box.setSelectionRange(0,text.length)
   say(document.execCommand('copy')?'已复制小票':'长按选中的文字复制')
  }
 }
 if($('#share'))$('#share').onclick=async()=>{try{await navigator.share({text})}catch(e){if(e.name!=='AbortError')say('可以复制文字分享')}}
 const feed=$('.feed')
 const ready=document.fonts.load('36px Receipt','点菜123').catch(()=>{})
 const wait=new Promise(resolve=>setTimeout(resolve,state.quiet?0:820))
 async function print(){
  try{
   await ready
   if(!paper.isConnected||!modal.open)return
   const url=printImage(lines,day,time,num)
   paper.src=url
   await Promise.all([paper.decode(),wait])
   if(!paper.isConnected||!modal.open)return
   paper.alt=text
   feed.classList.remove('loading')
   const duration=state.quiet?0:Math.min(1500,650+paper.height)
   if(duration){
    const motion=paper.animate([{transform:'translateY(-100%)'},{transform:'translateY(0)'}],{duration,easing:'steps(48,end)',fill:'backwards'})
    await motion.finished
   }
   if(!paper.isConnected||!modal.open)return
   download.disabled=false
   download.onclick=()=>{
    openPanel('<h2 id="modalTitle">保存小票</h2><p>长按保存，或下载后分享</p><img id="finished" alt="点菜单"><a class="btn primary saveImage" download="点菜单-'+num+'.png">下载小票</a><button class="change" id="toTicket">返回小票</button>')
    $('#finished').src=url;$('.saveImage').href=url;$('#toTicket').onclick=ticket
   }
  }catch{feed.classList.remove('loading');feed.textContent='图片生成失败，请复制文字分享'}
 }
 print()
}
function printImage(lines,day,time,num){
 const c=document.createElement('canvas'),ctx=c.getContext('2d')
 const W=864,pad=60,w=W-2*pad
 const face=n=>n+'px Receipt,"Courier New",monospace'
 const jobs=[]
 let y=88
 function line(text,size=36,align='left',spacing=52){
  jobs.push({text,y,size,align});y+=spacing
 }
 function divider(double=false){
  jobs.push({rule:true,y:y-22,double});y+=26
 }
 function wrap(text){
  ctx.font=face(36)
  let row=''
  for(const ch of text){
   if(ctx.measureText(row+ch).width>w-6){line(row);row=''}
   row+=ch
  }
  line(row)
 }
 line('=^·.·^=   和你吃饭研究所',48,'center',65)
 line('D I N N E R   F O R   T W O',30,'center',52)
 divider(true)
 line(day+'  '+time+'     NO.'+num.slice(-6),36)
 line('点菜小票                     人数  02',36)
 divider()
 for(const block of lines){
  const itemBlock=/^1\. /.test(block)
  if(itemBlock){divider(true);line('序号  菜品 / 愿望清单',36)}
  for(const part of block.split('\n'))wrap(part)
  if(itemBlock){divider();line('合计     '+String(picks().length).padStart(2,'0')+' 项',48,'right',70);divider(true)}
  else y+=10
 }
 divider()
 line('***   选好啦，开饭吧！   ***',36,'center',58)
 const barY=y-23
 y+=111
 line('* '+num.split('').join(' ')+' *',30,'center',60)
 const H=y+12,scale=Math.min(1,15000/H)
 c.width=Math.ceil(W*scale);c.height=Math.ceil(H*scale)
 ctx.scale(scale,scale)
 ctx.fillStyle='#fffef4'
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W,0)
 for(let x=W;x>0;x-=24){ctx.lineTo(x,H);ctx.lineTo(x-12,H-14)}
 ctx.lineTo(0,H);ctx.closePath();ctx.fill()
 ctx.fillStyle='#222b27'
 for(const j of jobs){
  if(j.rule){
   for(let x=pad;x<W-pad;x+=24){
    ctx.fillRect(x,j.y,15,3)
    if(j.double)ctx.fillRect(x,j.y+7,15,3)
   }
  }else{
   ctx.textAlign=j.align;ctx.font=face(j.size)
   ctx.fillText(j.text,j.align==='left'?pad:j.align==='right'?W-pad:W/2,j.y,w)
  }
 }
 // Code 39, digits plus start and stop symbols.
 const code=['111221211','211211112','112211112','212211111','111221112','211221111','112221111','111211212','211211211','112211211','121121211']
 const units=[10,...[...num].map(Number),10]
 const unit=3.6
 let x=(W-(units.length*13-1)*unit)/2
 for(const ch of units){
  ;[...code[ch]].forEach((s,i)=>{if(!(i%2))ctx.fillRect(Math.round(x),barY,Math.round(x+s*unit)-Math.round(x),85);x+=s*unit})
  x+=unit
 }
 // Faint paper feed lines and slight variations in print density.
 for(let z=0;z<H-14;z+=5){
  ctx.fillStyle='rgba(255,254,244,'+(.09+.11*Math.random())+')';ctx.fillRect(0,z,W,1.2)
 }
 for(let i=0;i<H*5;i++){
  ctx.fillStyle=i%3?'#6755410c':'#fffef44c'
  ctx.fillRect(Math.random()*W,Math.random()*(H-14),2,2)
 }
 return c.toDataURL('image/png')
}
