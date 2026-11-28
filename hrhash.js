/* 在職名單「雜湊核對」：只存雜湊值（沒有姓名、員編），在這支手機上用密語（HMAC-SHA256）比對。
   有 Excel 名單的人先在 hr-verify.html 產生雜湊清單 → 傳給核對的人匯入 → 核對時輸入同一組密語。
   注意：雜湊不是絕對安全——密語外流時，拿到清單的人可以用「猜員編」的方式驗證某個人在不在名單，所以密語要另外私下傳。 */
(function(){
  var KEY="ebn_hrhash_v1";
  function canon(s){ return String(s==null?"":s).normalize("NFKC").replace(/\s+/g,"").toLowerCase(); }
  async function hmac(pass,msg){ var enc=new TextEncoder(); var key=await crypto.subtle.importKey("raw",enc.encode(String(pass)),{name:"HMAC",hash:"SHA-256"},false,["sign"]); var sig=new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode(msg))); var h=""; for(var i=0;i<10;i++) h+=("0"+sig[i].toString(16)).slice(-2); return h; }   // 取前 80 位元
  function keysFor(emp,name,dept){ var a=[], e=canon(emp), n=canon(name), d=canon(dept); if(e){ a.push("E:"+e); a.push("EN:"+e+"|"+n); } if(n&&d) a.push("N:"+n+"|"+d); return a; }
  async function build(pass,rows){ var out=[]; for(var i=0;i<rows.length;i++){ var ks=keysFor(rows[i].emp,rows[i].name,rows[i].dept); for(var j=0;j<ks.length;j++) out.push(await hmac(pass,ks[j])); } out.sort(); return out.filter(function(x,i){ return i===0||x!==out[i-1]; }); }
  function store(month,list){ try{ localStorage.setItem(KEY,JSON.stringify({month:month,list:list,ts:Date.now()})); return true; }catch(e){ return false; } }
  function load(){ try{ var o=JSON.parse(localStorage.getItem(KEY)||"null"); return (o&&Array.isArray(o.list))?o:null; }catch(e){ return null; } }
  async function check(pass,emp,name,dept){
    var o=load(); if(!o) return {st:"nolist"}; var set={}; o.list.forEach(function(h){ set[h]=1; });
    var e=canon(emp), n=canon(name), d=canon(dept);
    if(e){ if(set[await hmac(pass,"EN:"+e+"|"+n)]) return {st:"ok",by:"員編＋姓名"}; if(set[await hmac(pass,"E:"+e)]) return {st:"mismatch"}; }
    if(n&&d&&set[await hmac(pass,"N:"+n+"|"+d)]) return {st:"ok",by:"姓名＋單位"};
    return {st:"none"}; }
  window.EBNHr={canon:canon,hmac:hmac,keysFor:keysFor,build:build,store:store,load:load,check:check};
})();
