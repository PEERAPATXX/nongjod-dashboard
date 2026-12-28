export const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'})
export function due(first,i){
 const [y,m,d]=first.split('-').map(Number)
 const last=new Date(Date.UTC(y,m+i,0))
 last.setUTCDate(Math.min(d,last.getUTCDate()))
 return last.toISOString().slice(0,10)
}
export const diff=(a,b)=>(Date.parse(a)-Date.parse(b))/86400000
export function normalize(x){
 const {id,first,title,amount,n}=x
 if(!/^[a-zA-Z0-9_-]{1,65}$/.test(id||'')||!/^20\d\d-\d\d-\d\d$/.test(first)||due(first,0)!==first||typeof title!=='string'||!title.trim()||title.length>60||!Number.isInteger(n)||n<1||n>600||!Number.isSafeInteger(amount)||amount<1||amount>99999999999||due(first,n-1)>'2099-12-31')throw Error('ข้อมูลไม่ถูกต้อง')
 return {id,first,title:title.trim(),amount,n,paid:{},later:{},rev:1}
}
export function schedule(plans){
 return plans.flatMap(p=>Array.from({length:p.n},(_,i)=>({id:p.id,title:p.title,n:p.n,i,amount:p.amount,date:due(p.first,i),paid:p.paid[i],later:p.later[i],rev:p.rev})).filter(x=>!p.closed||x.paid)).sort((a,b)=>a.date.localeCompare(b.date))
}
export const alerts=(plans,day)=>schedule(plans).filter(x=>!x.paid&&(!x.later||x.later<=day)&&([7,3,1].includes(diff(x.date,day))||x.date<=day||x.later))
