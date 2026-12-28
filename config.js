const NJ={url:"https://nongjod-v2.hay-peerapattx-co-th.workers.dev/",prefix:"Peerapat",liff:"2010951712-Th0lITIH"};
const safe=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
async function njFetch(url,init={}){
 if(new URL(url).origin!==new URL(NJ.url).origin)throw Error("URL");
 const token=liff.getAccessToken();
 if(!token){if(!liff.isLoggedIn())liff.login();throw Error("กรุณาเปิดผ่าน LINE")}
 const headers=new Headers(init.headers);
 headers.set("Authorization","Bearer "+token);
 const r=await fetch(url,{...init,headers});
 if(!r.ok){const e=await r.json().catch(()=>({}));throw Error(e.message||e.error||"เชื่อมต่อไม่ได้")}
 return r
}
