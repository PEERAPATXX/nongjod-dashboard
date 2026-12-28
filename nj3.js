const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'})
function due(first,i){
 const [y,m,d]=first.split('-').map(Number)
 const last=new Date(Date.UTC(y,m+i,0))
 last.setUTCDate(Math.min(d,last.getUTCDate()))
 return last.toISOString().slice(0,10)
}
const diff=(a,b)=>(Date.parse(a)-Date.parse(b))/86400000
function normalize(x){
 const {id,first,title,amount,n}=x
 if(!/^[a-zA-Z0-9_-]{1,65}$/.test(id||'')||!/^20\d\d-\d\d-\d\d$/.test(first)||due(first,0)!==first||typeof title!=='string'||!title.trim()||title.length>60||!Number.isInteger(n)||n<1||n>600||!Number.isSafeInteger(amount)||amount<1||amount>99999999999||due(first,n-1)>'2099-12-31')throw Error('ข้อมูลไม่ถูกต้อง')
 return {id,first,title:title.trim(),amount,n,paid:{},later:{},rev:1}
}
function schedule(plans){
 return plans.flatMap(p=>Array.from({length:p.n},(_,i)=>({id:p.id,title:p.title,n:p.n,i,amount:p.amount,date:due(p.first,i),paid:p.paid[i],later:p.later[i],rev:p.rev})).filter(x=>!p.closed||x.paid)).sort((a,b)=>a.date.localeCompare(b.date))
}
const alerts=(plans,day)=>schedule(plans).filter(x=>!x.paid&&(!x.later||x.later<=day)&&([7,3,1].includes(diff(x.date,day))||x.date<=day||x.later))

const DEMO=false
const $=id=>document.getElementById(id)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const paths={
 home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
 pie:'M10 3a9 9 0 1 0 11 11H10ZM14 2v8h8a9 9 0 0 0-8-8Z',
 bill:'M5 3h14v18l-3-2-4 2-4-2-3 2ZM9 8h6M9 12h5',
 settings:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m5 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 eye:'M2 12Q12 -3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 reload:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
 plus:'M5 12h14M12 5v14',x:'M6 6l12 12M18 6 6 18',
 in:'M18 6 6 18M6 6v12h12',out:'M6 18 18 6M18 18V6H6',
 left:'M15 5 8 12l7 7',right:'M9 5l7 7-7 7',
 wallet:'M20 8H5a2 2 0 0 1 0-4h12v4M3 6v12a2 2 0 0 0 2 2h15V8M21 12h-6v4h6Z',
 phone:'M6 3h12v18H6ZM11 18h2',
 car:'M5 10 7 5h10l2 5M3 10h18v8H3ZM5 18v2m14-2v2M7 14h1m8 0h1',
 food:'M4 3v5q3 5 6 0V3M7 3v18M18 3q-6 4-4 10h4M18 3v18',
 bag:'M5 8h14l2 13H3ZM9 9V6a3 3 0 1 1 6 0v3',
 check:'M4 12l5 5L20 6',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2'
}
const icon=(k,w=21)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
const pages=['index','goal','analysis','setting'],labels=['หน้าหลัก','ค่างวด','วิเคราะห์','ตั้งค่า'],icons=['home','bill','pie','settings']
const btn=(act,html,cls='',aria='')=>'<button type="button" class="'+cls+'" data-act="'+act+'" '+(aria?'aria-label="'+aria+'"':'')+'>'+html+'</button>'
const grid=(a,b)=>'<div class="grid"><div class="stack">'+a+'</div><div class="stack">'+b+'</div></div>'
const box=(title,body,action='')=>'<section class="card"><div class="row"><h2>'+title+'</h2>'+action+'</div>'+body+'</section>'
const empty=t=>'<div class="empty">'+icon('wallet',32)+esc(t)+'</div>'
const dateTH=(d,opts={day:'numeric',month:'short'})=>new Date(d.slice(0,10)+'T12:00').toLocaleDateString('th-TH',opts)
const current=()=>today().slice(0,7)
let page=Math.max(0,pages.indexOf(location.pathname.split('/').pop().split('.')[0])),month=current(),db='primary',hide=false,plans=[],items=[],cfg=null,loading=false,writing=false,logged=false,filter='all',user='',timer,seq=0,submitTask,allRows=false
const money=n=>hide?'฿ ••••':'฿'+(n/100).toLocaleString('en-US',{maximumFractionDigits:2})
const cents=n=>Math.round(Number(n)*100)
const sum=a=>a.reduce((v,x)=>v+x.amount,0)
const sheet=()=>NJ.prefix+'_'+month.slice(5)+'-'+month.slice(0,4)
const track=(n,t)=>'<div class="track"><div style="width:'+Math.min(100,t?100*n/t:0)+'%"></div></div>'
const group=t=>/ค่างวด/.test(t)?['ค่างวด','bill','']: /รถ|น้ำมัน|BTS|MRT|แท็กซี่|เดินทาง/i.test(t)?['เดินทาง','car','blue']:/ข้าว|อาหาร|นม|ชา|กาแฟ|ขนม|กิน|ไก่|น้ำดื่ม/.test(t)?['อาหารและเครื่องดื่ม','food','peach']:/โทรศัพท์|เน็ต|มือถือ|iphone/i.test(t)?['อุปกรณ์และเน็ต','phone','']: /เสื้อ|ช้อป|รองเท้า|ของใช้/.test(t)?['ช้อปปิ้ง','bag','rose']:['อื่น ๆ','wallet','']
const badge=(title,inc=false)=>{const [,name,color]=group(title);return '<span class="ico '+(inc?'green':color)+'">'+icon(inc?'in':name)+'</span>'}
function toast(t){clearTimeout(timer);$('toast').textContent=t;timer=setTimeout(()=>$('toast').textContent='',3800)}
function ui(){
 $('tools').innerHTML=(DEMO?'<span class="tag">ทดลอง</span>':'')+btn('privacy',icon('eye')+(hide?'×':''),'round',hide?'แสดงยอด':'ซ่อนยอด')+btn('refresh',icon('reload'),'round','โหลดใหม่')
 $('tabs').innerHTML=labels.map((s,i)=>btn('go:'+i,icon(icons[i])+s,i===page?'on':'')).join('')
}
function heading(title,period=true){
 return '<div class="row title"><h1>'+esc(title)+'</h1>'+(period?'<div class="inline period">'+btn('prev',icon('left',17),'','เดือนก่อน')+btn('now',dateTH(month+'-01',{month:'long',year:'numeric'}),'','กลับเดือนปัจจุบัน')+btn('next',icon('right',17),'','เดือนถัดไป')+'</div>':'')+'</div>'
}
const account=()=>'<div class="seg">'+['บัญชีหลัก','บัญชีรอง'].map((v,i)=>btn('account:'+i,v,(db==='secondary')===!!i?'active':'')).join('')+'</div>'
const hero=(label,n,sub,tail)=>'<article><img class="mascot" src="image/mascot-head.png" alt=""><span class="spark">✦</span><b>'+label+'</b><div class="money '+(money(n).length>10?'long':'')+'">'+money(n)+'</div><small>'+sub+'</small>'+tail+'</article>'
const when=x=>{const n=diff(x.date,today());return x.paid?'จ่ายแล้ว':n<0?'เกิน '+(-n)+' วัน':n===0?'ครบวันนี้':n===1?'พรุ่งนี้':'อีก '+n+' วัน'}
const bills=()=>schedule(plans)
function billRow(x,full){
 const i=plans.findIndex(p=>p.id===x.id),p=plans[i],n=Object.keys(p.paid).length
 const content=badge(x.title)+'<div class="fill"><b>'+esc(x.title)+'</b><small>'+dateTH(x.date)+' · งวด '+(x.i+1)+'/'+x.n+'</small></div><div class="right"><b>'+money(x.amount)+'</b><small class="'+(x.paid?'credit':diff(x.date,today())<=1?'late':'')+'">'+when(x)+'</small></div>'
 if(!full)return btn('jump:'+x.date.slice(0,7),content,'line')
 return '<div class="bill"><div class="line">'+content+'</div>'+track(n,x.n)+'<div class="row"><small>จ่ายแล้ว '+n+'/'+x.n+'</small><div class="inline">'+(!p.closed?btn('edit:'+i,'จัดการ','light'):'')+(!x.paid?btn('pay:'+i+':'+x.i,'จ่ายแล้ว','dark'):'')+'</div></div></div>'
}
function render(){
 ui()
 const income=sum(items.filter(x=>x.income)),expense=sum(items.filter(x=>!x.income)),net=income-expense
 const due=bills(),pending=due.filter(x=>!x.paid),rows=due.filter(x=>x.date.startsWith(month)).sort((a,b)=>!!a.paid-!!b.paid),left=rows.filter(x=>!x.paid)
 const overdue=pending.filter(x=>x.date<today()&&!x.date.startsWith(month))
 const warn=overdue.length?btn('jump:'+overdue[0].date.slice(0,7),icon('clock')+'ค้างเดือนอื่น '+money(sum(overdue))+' · ดูงวดเก่าสุด '+icon('right',15),'notice wide'):''
 const split='<div class="bottom"><div><span class="inline">'+icon('in',17)+'รายรับ</span><strong>'+money(income)+'</strong></div><div><span class="inline">'+icon('out',17)+'รายจ่าย</span><strong>'+money(expense)+'</strong></div></div>'
 if(page===0){
 const actions='<div class="action">'+btn('new',icon('plus')+'เพิ่มค่างวด','dark')+btn('go:2',icon('pie')+'ดูรายจ่าย','lime')+'</div>'
 const next=left.length?left.slice(0,3).map(x=>billRow(x,false)).join(''):empty(rows.length?'จ่ายครบทุกงวดแล้ว':'ไม่มีงวดรอจ่ายเดือนนี้')
 $('view').innerHTML=heading('ภาพรวม')+grid(account()+hero('ยอดสุทธิของเดือน',net,'รายรับหักรายจ่าย',split)+actions+warn+box('ค่างวดบัญชีหลัก',next,btn('go:1','ดูทั้งหมด '+icon('right',15),'link')),box('รายการเคลื่อนไหว','<input id="search" aria-label="ค้นหารายการ" type="search" placeholder="ค้นหาชื่อรายการ"><div id="history"></div>',btn('more',allRows?'ย่อรายการ':'ทั้งหมด ('+items.length+')','link'))+'<small>จดเพิ่มในแชตน้องจด เช่น “ข้าว 50” แล้วกดโหลดใหม่</small>')
 historyRows()
 $('search').oninput=historyRows
 }else if(page===1){
 const total=sum(rows),unpaid=sum(left)
 const last=pending.at(-1)
 const summary=hero('ค่างวดที่เหลือจ่าย',unpaid,'บัญชีหลัก · '+left.length+' งวดในเดือนนี้',track(total-unpaid,total)+'<div class="row small"><b>จ่ายแล้ว '+money(total-unpaid)+'</b><span>รวม '+money(total)+'</span></div>')
 const overview='<div class="card"><div class="row"><div><small>คงเหลือทุกเดือน</small><strong>'+money(sum(pending))+'</strong></div><div class="right"><small>งวดสุดท้าย</small><b>'+(last?dateTH(last.date,{day:'numeric',month:'short',year:'numeric'}):'—')+'</b></div></div></div>'
 const tabs='<div class="seg">'+['ทั้งหมด','รอจ่าย','จ่ายแล้ว'].map((t,i)=>btn('filter:'+i,t,filter===['all','open','paid'][i]?'active':'')).join('')+'</div>'
 const shown=rows.filter(x=>filter==='all'||!!x.paid===(filter==='paid'))
 $('view').innerHTML=heading('ค่างวด')+grid(summary+btn('new',icon('plus')+'เพิ่มค่างวด','dark wide')+warn+overview+'<small>น้องจดเตือนใน LINE ล่วงหน้า 7, 3 และ 1 วัน รวมถึงวันครบกำหนดและทุกวันที่ค้าง เมื่อตั้งเวลาใน Worker แล้ว</small>',box('รายการประจำเดือน',tabs+(shown.map(x=>billRow(x,true)).join('')||empty('ไม่มีรายการในหมวดนี้'))))
 }else if(page===2){
 const map=new Map()
 for(const x of items.filter(x=>!x.income)){const cat=group(x.category)[0];map.set(cat,(map.get(cat)||0)+x.amount)}
 const a=[...map].sort((a,b)=>b[1]-a[1]),palette=['#8157dc','#ff809a','#7ebff5','#f8bd64','#6bd6b0','#b9b4c8']
 let pos=0
 const colors=a.map(([,n],i)=>palette[i]+' '+pos+'% '+(pos+=100*n/expense)+'%').join(',')
 const donut=expense?'<div class="donut" style="background:conic-gradient('+colors+')"><div><small>รายจ่าย</small><b>'+money(expense)+'</b></div></div>':''
 const list=a.map(([k,n],i)=>'<div class="line"><span class="swatch" style="background:'+palette[i]+'"></span><div class="fill">'+k+'</div><small>'+Math.round(n/expense*100)+'%</small><b>'+money(n)+'</b></div>').join('')
 const days=new Date(Date.UTC(+month.slice(0,4),+month.slice(-2),0)).getUTCDate()
 const weeks=Array.from({length:Math.ceil(days/7)},(_,i)=>{const start=i*7+1,end=Math.min(days,start+6),n=sum(items.filter(x=>!x.income&&+x.date.slice(8,10)>=start&&+x.date.slice(8,10)<=end));return '<div class="row"><span>วันที่ '+start+'–'+end+'</span><b>'+money(n)+'</b></div>'+track(n,expense)}).join('')
 $('view').innerHTML=heading('วิเคราะห์')+grid(account()+box('รายจ่ายตามหมวด',donut+(list||empty('ยังไม่มีรายจ่าย'))+'<small>จัดหมวดจากชื่อรายการโดยประมาณ</small>'),box('รายจ่ายแต่ละสัปดาห์',weeks)+box('สรุปเดือนนี้','<div class="line">รายรับ<b class="credit">'+money(income)+'</b></div><div class="line">รายจ่าย<b>'+money(expense)+'</b></div><div class="line">ยอดสุทธิ<b>'+money(net)+'</b></div>'))
 }else settings()
}
function historyRows(){
 const q=$('search').value.trim()
 const a=items.map((x,i)=>({...x,i})).filter(x=>(x.category+' '+x.note).includes(q))
 $('history').innerHTML=a.slice(0,q||allRows?a.length:7).map(x=>btn('tx:'+x.i,badge(x.category,x.income)+'<div class="fill"><b>'+esc(x.category)+'</b><small>'+esc(x.date.slice(0,16))+'</small></div><b class="right '+(x.income?'credit':'')+'">'+(x.income?'+':'−')+money(x.amount)+'</b>','line')).join('')||empty(q?'ไม่พบรายการ':'ยังไม่มีรายการในเดือนนี้')
}
const field=(title,key,value='',type='text',attr='')=>'<label>'+title+'<input name="'+key+'" type="'+type+'" required value="'+esc(value)+'" '+attr+'></label>'
const amountField=v=>field('จำนวนเงิน (บาท)','amount',v,'number','step=".01" min=".01" max="999999999"')
function modal(title,html,fn,label='บันทึก',extra=''){
 $('form').innerHTML='<div class="row"><h2>'+title+'</h2>'+btn('close',icon('x'),'round','ปิด')+'</div>'+html+'<small id="issue" class="late"></small>'+(fn?'<button class="dark wide" type="submit">'+label+'</button>':'')+extra
 submitTask=fn
 $('pop').showModal()
}
function planEditor(i){
 const p=plans[i],locked=p&&Object.keys(p.paid).length,id=p?.id||crypto.randomUUID()
 const first=p?.first||(month===current()?today():month+'-01')
 const html=locked?'<p>'+esc(p.title)+' · '+money(p.amount)+' ต่องวด</p><p>แผนที่จ่ายแล้วแก้ย้อนหลังไม่ได้ หากต้องเปลี่ยนยอด ให้ปิดแผนแล้วเพิ่มเฉพาะงวดที่เหลือ</p>':
 field('ชื่อรายการ','title',p?.title||'','text','maxlength="60" placeholder="เช่น ผ่อนมือถือ"')+amountField(p?p.amount/100:'')+field('วันครบกำหนดงวดแรกที่บันทึก','first',first,'date','min="2000-01-01" max="2099-12-31"')+field('จำนวนงวดที่เหลือ รวมงวดแรก','n',p?.n||1,'number','min="1" max="600"')+'<small>ถ้าเดือนนั้นไม่มีวันที่เลือก จะใช้วันสุดท้ายของเดือน อย่าเพิ่มซ้ำกับรายจ่ายหักอัตโนมัติ</small>'
 modal(p?'จัดการค่างวด':'เพิ่มค่างวด',html,locked?null:f=>{
 const x=normalize({id,title:f.title,amount:cents(f.amount),first:f.first,n:+f.n})
 return {action:p?'edit':'add',...x,rev:p?.rev}
 },'บันทึกแผน',p?btn('remove:'+i,'ปิดแผน','danger wide'):'')
}
function pay(i,j){
 const p=plans[i]
 modal('บันทึกว่าจ่ายแล้ว','<p>'+esc(p.title)+' · งวด '+(j+1)+'/'+p.n+'</p><h1>'+money(p.amount)+'</h1><p>ลงรายจ่ายบัญชีหลักวันที่ '+dateTH(today())+' โดยไม่มีการโอนเงินจริง ย้อนรายการจากเว็บไม่ได้</p>',()=>({action:'pay',id:p.id,i:j,rev:p.rev}),'ยืนยันว่าจ่ายแล้ว')
}
function tx(i){
 const x=items[i]
 if(x.category.startsWith('ค่างวด · '))return modal('รายการจากค่างวด','<strong>'+esc(x.category)+' · '+money(x.amount)+'</strong><small>เก็บไว้เป็นประวัติการชำระ</small>',null)
 modal('แก้ไขรายการ',field('ชื่อรายการ','category',x.category,'text','maxlength="100"')+amountField(x.amount/100)+'<label>ประเภท<select name="type">'+['รายรับ','รายจ่าย'].map(s=>'<option '+(x.type===s?'selected':'')+'>'+s+'</option>').join('')+'</select></label>'+field('วันที่ในเดือนนี้','date',x.date.slice(0,10),'date','min="'+month+'-01" max="'+due(month+'-31',0)+'"'),f=>({action:'update',sheet:sheet(),db,rowIndex:x.rowIndex,category:f.category.trim(),type:f.type,date:f.date+x.date.slice(10),amount:+f.amount,note:x.note}),'บันทึก',btn('delete:'+i,'ลบรายการ','danger'))
}
const deduction=(d={})=>'<div class="ded"><input aria-label="ชื่อรายจ่าย" maxlength="100" required name="ded" value="'+esc(d.name)+'" placeholder="ชื่อรายการ"><input aria-label="จำนวนเงิน" name="cost" value="'+esc(d.amount)+'" type="number" min="0" step=".01" required placeholder="บาท">'+btn('minus',icon('x',17),'round','เอาออก')+'</div>'
function settings(){
 if(hide){$('view').innerHTML=heading('ตั้งค่า',false)+box('ซ่อนยอดเงินอยู่','<p>เปิดแสดงยอดเพื่อแก้ไขงบประมาณ</p><br>'+btn('privacy','แสดงยอด','dark'));return}
 const c=cfg||{incomeType:'weekly',incomeAmount:500,fixedDeductions:[{name:'ค่าน้ำมัน (Auto)',amount:100},{name:'ขนม',amount:80}]}
 $('view').innerHTML=heading('ตั้งค่า',false)+grid(box('บัญชีของฉัน','<div class="line">'+badge('รายรับ',true)+'<b class="fill">'+esc(user)+'</b><span class="tag">'+(DEMO?'ทดลอง':'LINE')+'</span></div>')+box('ข้อมูลค่างวด',DEMO?'<p>ข้อมูลสมมติทั้งหมดจะรีเซ็ตเมื่อโหลดใหม่</p>':btn('import','นำเข้าจากเครื่องเดิม','light wide')+'<small>นำเข้าทีละงวดจากเว็บเดิมในเครื่องนี้ งวดที่จ่ายแล้วจะไม่ลงรายจ่ายย้อนหลัง</small>')+box('จดผ่าน LINE','<p>ส่งข้อความในแชตน้องจด</p><div class="line">ข้าว 50</div><div class="line">ผ่อน มือถือ 1500 ทุกวันที่ 5 เหลือ 10 งวด</div><div class="line">สรุปหนี้</div>'),box('งบประมาณบัญชีหลัก','<form id="budget"><label>รอบรับเงิน<select name="incomeType"><option value="weekly">รายสัปดาห์</option><option value="daily" '+(c.incomeType==='daily'?'selected':'')+'>รายวัน</option></select></label>'+field('รายรับต่อรอบ (บาท)','incomeAmount',c.incomeAmount,'number','step=".01" min="0"')+'<h3>หักอัตโนมัติเมื่อพิมพ์ “รับ”</h3><div id="fixed">'+c.fixedDeductions.map(deduction).join('')+'</div>'+btn('ded','＋ เพิ่มรายจ่ายประจำ','light')+'<div id="target" class="hint"></div><button class="dark">บันทึกงบประมาณ</button></form>'))
 $('budget').oninput=estimate
 $('budget').onsubmit=e=>{e.preventDefault();mutate(()=>({action:'save_config',...configData()}))}
 estimate()
}
function configData(){
 const f=new FormData($('budget')),cost=f.getAll('cost')
 return {incomeType:f.get('incomeType'),incomeAmount:+f.get('incomeAmount'),fixedDeductions:f.getAll('ded').map((name,i)=>({name:name.trim(),amount:+cost[i]}))}
}
function estimate(){
 const c=configData(),a=cents(c.incomeAmount)-c.fixedDeductions.reduce((v,x)=>v+cents(x.amount),0)
 $('target').textContent='งบคำนวณต่อวัน '+money(Math.max(0,c.incomeType==='daily'?a:Math.floor(a/700)*100))+(a<0?' · ยอดหักเกินรายรับ':'')+(cfg?.manualDailyBudget!=null?' · มีงบที่ตั้งเองผ่าน LINE':'')
}
function importOld(){
 const a=[];let bad=0
 for(const k of Object.keys(localStorage).filter(k=>/^nongjod_goals_\d\d-\d{4}$/.test(k))){
 try{for(const x of JSON.parse(localStorage[k])){
 try{const p=normalize({id:'old_'+k.slice(-7)+'_'+x.id,first:x.dueDate,title:x.title,amount:cents(x.target),n:1})
 if(!plans.some(y=>y.id===p.id))a.push({...p,done:!!x.isPaid})
 }catch{bad++}
 }}catch{bad++}
 }
 if(!a.length)return toast('ไม่พบรายการใหม่ในเครื่องนี้ · อ่านไม่ได้ '+bad)
 const batch=a.slice(0,300)
 modal('ตรวจรายการก่อนนำเข้า','<small>เฉพาะข้อมูลของคุณ · ข้าม '+bad+' รายการ</small><div style="max-height:45vh;overflow:auto">'+batch.map(p=>'<p>'+esc(p.title)+' · '+money(p.amount)+' · '+p.first+(p.done?' ✓':'')+'</p>').join('')+'</div>',()=>({action:'import',items:batch}),'นำเข้า '+batch.length+' รายการ')
}
async function api(data){
 if(DEMO)return simulate(data)
 const token=liff.getAccessToken()
 if(!token)throw Error('เซสชันหมดอายุ เปิดใหม่ผ่าน LINE')
 const url=new URL(NJ.url),opt={headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout?AbortSignal.timeout(25000):undefined}
 if(data.action==='read'){url.searchParams.set('sheet',data.sheet);url.searchParams.set('db',data.db)}
 else if(data.action==='get_config'){url.searchParams.set('action','get_config');url.searchParams.set('userId',uid)}
 else{opt.method='POST';opt.headers['Content-Type']='application/json';opt.body=JSON.stringify({...data,userId:uid})}
 const r=await fetch(url,opt)
 if(r.status===401||r.status===403)throw Error('ตรวจบัญชี LINE เจ้าของและชื่อชีตใน config.js')
 const j=await r.json()
 if(!r.ok||j.error)throw Error(r.status===409?'ข้อมูลเปลี่ยนแล้ว กดโหลดใหม่ก่อนทำต่อ':'ตรวจ Worker และสิทธิ์ Google Sheets')
 return j
}
let uid=''
async function load(){
 const id=++seq;window.scrollTo(0,0)
 loading=true;ui();$('view').innerHTML='<div class="empty">กำลังโหลด…</div>'
 try{
 if(!logged){
 if(DEMO){user='Peerapat';seed()}
 else{
 if(!window.liff)throw Error('โหลด LINE ไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองใหม่')
 await liff.init({liffId:NJ.liff})
 if(!liff.isLoggedIn()){liff.login();return}
 const p=await liff.getProfile();uid=p.userId;user=p.displayName
 }
 logged=true
 }
 const [a,b,c]=await Promise.all([page===0||page===2?api({action:'read',sheet:sheet(),db}):null,page<2?api({action:'plans'}):null,page===3?api({action:'get_config'}):null])
 if(id!==seq)return
 if(a)items=a.items.map(x=>({...x,amount:cents(x.amount),income:x.type.includes('รายรับ')})).sort((a,b)=>b.date.localeCompare(a.date))
 if(b)plans=b.plans
 if(c)cfg=c.config
 render()
 }catch(e){if(id===seq)$('view').innerHTML=box('โหลดข้อมูลไม่ได้','<p>'+esc(e.message)+'</p><br>'+btn('refresh','ลองใหม่','dark wide'))}
 finally{if(id===seq)loading=false}
}
async function mutate(fn){
 if(writing||loading)return
 writing=true
 const form=$('pop').open?$('form'):$('budget')
 form.querySelectorAll('button').forEach(b=>b.disabled=true)
 try{
 const d=fn()
 if(d.action==='update'&&!d.category)throw Error('ใส่ชื่อรายการ')
 const r=await api(d)
 if(d.first){month=d.first.slice(0,7);filter='all';page=1}
 $('pop').close()
 toast(r.message||'บันทึกแล้ว')
 await load()
 }catch(e){
 const t=e.message+' · ตรวจรายการก่อนทำซ้ำ'
 if($('pop').open)$('issue').textContent=t;else toast(t)
 }finally{writing=false;form.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
$('form').onsubmit=e=>{e.preventDefault();if(submitTask)mutate(()=>submitTask(Object.fromEntries(new FormData($('form')))))}
$('pop').oncancel=e=>{if(writing)e.preventDefault()}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b||writing)return
 const [a,v,j]=b.dataset.act.split(':'),i=+v
 if(a==='refresh')return logged?load():location.reload()
 if(loading||!logged)return
 if(a==='close')return $('pop').close()
 if(a==='go'||a==='jump'){
 page=a==='go'?i:1;if(a==='jump')month=v
 filter='all';allRows=false;window.scrollTo(0,0);return load()
 }
 if(a==='privacy'){hide=!hide;ui();return load()}
 if(a==='prev'||a==='next'||a==='now'){
 const target=a==='now'?current():due(month+'-01',a==='prev'?-1:1).slice(0,7)
 if(!target.startsWith('20'))return
 month=target;allRows=false;return load()
 }
 if(a==='account'){db=i?'secondary':'primary';return load()}
 if(a==='more'){allRows=!allRows;return render()}
 if(a==='filter'){filter=['all','open','paid'][i];return render()}
 if(hide&&['edit','tx','pay','new'].includes(a))return toast('แตะรูปตาเพื่อแสดงยอดก่อนทำรายการ')
 if(a==='new'||a==='edit')return planEditor(i)
 if(a==='pay')return pay(i,+j)
 if(a==='tx')return tx(i)
 if(a==='remove'){const p=plans[i];return modal('ปิดแผนนี้?','<p>'+esc(p.title)+' จะหยุดเตือนทุกงวดที่เหลือ ประวัติงวดที่จ่ายแล้วยังอยู่ เปิดแผนกลับไม่ได้</p>',()=>({action:'remove',id:p.id,rev:p.rev}),'ยืนยันปิดแผน')}
 if(a==='delete')return modal('ลบรายการนี้?','<p>'+esc(items[i].category)+' · '+money(items[i].amount)+' ลบแล้วกู้คืนจากเว็บไม่ได้</p>',()=>({action:'delete',db,sheet:sheet(),rowIndex:items[i].rowIndex}),'ยืนยันลบ')
 if(a==='minus'){b.closest('.ded').remove();estimate()}
 if(a==='ded'){if($('fixed').childElementCount>=30)return toast('เพิ่มได้สูงสุด 30 รายการ');$('fixed').insertAdjacentHTML('beforeend',deduction())}
 if(a==='import')importOld()
})
// INIT
load()
