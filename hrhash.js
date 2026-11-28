/* 在職名單「雜湊核對」：只存雜湊值（沒有姓名、員編），在這支手機上用密語（HMAC-SHA256）比對。
   有 Excel 名單的人先在 hr-verify.html 產生雜湊清單 → 傳給核對的人匯入 → 核對時輸入同一組密語。
   注意：雜湊不是絕對安全——密語外流時，拿到清單的人可以用「猜員編」的方式驗證某個人在不在名單，所以密語要另外私下傳。 */
(function(){
  var KEY="ebn_hrhash_v1", AKEY="ebn_empalias_v1";
  function canon(s){ return String(s==null?"":s).normalize("NFKC").replace(/\s+/g,"").toLowerCase(); }
  async function hmac(pass,msg){ var enc=new TextEncoder(); var key=await crypto.subtle.importKey("raw",enc.encode(String(pass)),{name:"HMAC",hash:"SHA-256"},false,["sign"]); var sig=new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode(msg))); var h=""; for(var i=0;i<10;i++) h+=("0"+sig[i].toString(16)).slice(-2); return h; }   // 取前 80 位元
  function keysFor(emp,name,dept){ var a=[], e=canon(emp), n=canon(name), d=canon(dept); if(e){ a.push("E:"+e); a.push("EN:"+e+"|"+n); } if(n&&d) a.push("N:"+n+"|"+d); return a; }
  // ── 員編變更對照：同一個人換過員編（例如轉正職）時，把新舊員編視為同一人 ──
  function aliasList(){ try{ var a=JSON.parse(localStorage.getItem(AKEY)||"[]"); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
  function saveAlias(a){ try{ localStorage.setItem(AKEY,JSON.stringify(a)); return true; }catch(e){ return false; } }
  function rosterGroups(){ var g=[]; try{ var r=JSON.parse(localStorage.getItem("roster_members_v1")||"[]"); (Array.isArray(r)?r:[]).forEach(function(m){ var ids=[]; if(m.no) ids.push(canon(m.no)); (m.noOld||[]).forEach(function(o){ if(o) ids.push(canon(o)); }); if(ids.length>1) g.push(ids); }); }catch(e){} return g; }
  function allGroups(){ return aliasList().map(function(x){ return (x.ids||[]).map(canon); }).concat(rosterGroups()); }
  function aliasGroup(emp){ var e=canon(emp); if(!e) return []; var res={}; res[e]=1; var ch=true; var gs=allGroups(); while(ch){ ch=false; gs.forEach(function(g){ if(g.some(function(i){return res[i];})) g.forEach(function(i){ if(!res[i]){ res[i]=1; ch=true; } }); }); } return Object.keys(res); }
  function addAlias(a,b,note){ a=canon(a); b=canon(b); if(!a||!b||a===b) return false; var l=aliasList(); var hit=l.filter(function(x){ return (x.ids||[]).some(function(i){ return canon(i)===a||canon(i)===b; }); })[0]; if(hit){ if(hit.ids.indexOf(a)<0) hit.ids.push(a); if(hit.ids.indexOf(b)<0) hit.ids.push(b); if(note) hit.note=note; } else l.push({ids:[a,b],note:note||"",ts:Date.now()}); return saveAlias(l); }
  function removeAlias(i){ var l=aliasList(); l.splice(i,1); return saveAlias(l); }
  async function build(pass,rows){ var out=[]; for(var i=0;i<rows.length;i++){ var ks=keysFor(rows[i].emp,rows[i].name,rows[i].dept); (rows[i].old||[]).forEach(function(o){ keysFor(o,rows[i].name,rows[i].dept).forEach(function(k){ ks.push(k); }); }); for(var j=0;j<ks.length;j++) out.push(await hmac(pass,ks[j])); } out.sort(); return out.filter(function(x,i){ return i===0||x!==out[i-1]; }); }
  function store(month,list){ try{ localStorage.setItem(KEY,JSON.stringify({month:month,list:list,ts:Date.now()})); return true; }catch(e){ return false; } }
  function load(){ try{ var o=JSON.parse(localStorage.getItem(KEY)||"null"); return (o&&Array.isArray(o.list))?o:null; }catch(e){ return null; } }
  async function check(pass,emp,name,dept){
    var o=load(); if(!o) return {st:"nolist"}; var set={}; o.list.forEach(function(h){ set[h]=1; });
    var e=canon(emp), n=canon(name), d=canon(dept), ids=e?aliasGroup(e):[], mis=false;
    for(var k=0;k<ids.length;k++){ if(set[await hmac(pass,"EN:"+ids[k]+"|"+n)]) return {st:"ok",by:ids[k]===e?"員編＋姓名":"員編（曾改過）＋姓名"}; if(set[await hmac(pass,"E:"+ids[k])]) mis=true; }
    if(mis&&!(n&&d&&set[await hmac(pass,"N:"+n+"|"+d)])) return {st:"mismatch"};
    if(n&&d&&set[await hmac(pass,"N:"+n+"|"+d)]) return {st:"ok",by:"姓名＋單位"};
    return {st:"none"}; }
  window.EBNHr={canon:canon,hmac:hmac,keysFor:keysFor,build:build,store:store,load:load,check:check,aliasList:aliasList,aliasGroup:aliasGroup,addAlias:addAlias,removeAlias:removeAlias};
})();
