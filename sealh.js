/* 印章交接（只存在各人手機，沒有後端）：理事長／總務之間靠 LINE 傳「連結」互相通知。
   ebn_sealh_in  ＝我收到的交接（待接收／已完成）
   ebn_sealh_out ＝我發出的交接（等對方確認／已確認）
   提供：其他頁面頂端的提醒橫幅、開正式收據前的防呆檢查。不含任何印章圖或密碼。 */
(function(){
  var IN="ebn_sealh_in", OUT="ebn_sealh_out";
  var NAMES={chair:"理事長私章",fin:"總務章",union:"工會公章"};
  function load(k){ try{ var a=JSON.parse(localStorage.getItem(k)||"[]"); if(!Array.isArray(a)) return []; if(k===IN||k===OUT) a=a.filter(function(x){ return x&&/^SH\d{14}$/.test(String(x.id)); }); return a; }catch(e){ return []; } }   // 只接受自己產生的格式的交接編號，擋掉連結裡塞進來的怪字
  function save(k,a){ try{ localStorage.setItem(k,JSON.stringify(a)); }catch(e){} }
  function h53(s){ var h1=0xdeadbeef,h2=0x41c6ce57; for(var i=0,ch;i<s.length;i++){ ch=s.charCodeAt(i); h1=Math.imul(h1^ch,2654435761); h2=Math.imul(h2^ch,1597334677);} h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909); h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909); return (4294967296*(2097151&h2)+(h1>>>0)).toString(36); }
  function sealHash(k){ var v=null; try{ v=localStorage.getItem("ebn_seal_"+k); }catch(e){} return v?h53(v):""; }
  function inPending(){ return load(IN).filter(function(x){ return !x.done; }); }
  function outPending(){ return load(OUT).filter(function(x){ return !x.ack; }); }
  function days(ts){ return Math.max(0,Math.floor((Date.now()-(ts||Date.now()))/86400000)); }
  function seg(a){ return a.map(function(k){ return NAMES[k]||k; }).join("、"); }
  function banner(){
    var ip=inPending(), op=outPending(), html="", bg="", fg="";
    if(ip.length){ bg="#FDECEA"; fg="#7B1818"; html='📥 <b>有印章交接要你接收</b>（'+seg(ip[0].seals)+(ip.length>1?"…等 "+ip.length+" 筆":"")+'）。<a href="seal-handoff.html" style="color:inherit;font-weight:700">按這裡去接收 ›</a>'; }
    else if(op.length){ bg="#FFF6DD"; fg="#7A5400"; html='📤 你交出的印章（'+seg(op[0].seals)+'），<b>對方還沒確認收到</b>（已 '+days(op[0].ts)+' 天）。<a href="seal-handoff.html" style="color:inherit;font-weight:700">按這裡再提醒 ›</a>'; }
    if(!html||document.getElementById("sealhBar")) return;
    if(/seal-handoff/.test(location.pathname)) return;
    var host=document.querySelector("main")||document.getElementById("app")||document.body;
    var d=document.createElement("div"); d.id="sealhBar"; d.style.cssText="background:"+bg+";color:"+fg+";padding:.65rem .9rem;margin:.6rem 0;border-radius:12px;font-size:14.5px;line-height:1.7;border:1px solid rgba(0,0,0,.08)"; d.innerHTML=html;
    host.insertBefore(d,host.firstChild);
  }
  window.EBNSealH={IN:IN,OUT:OUT,NAMES:NAMES,load:load,save:save,sealHash:sealHash,inPending:function(){return inPending().length;},outPending:function(){return outPending().length;},days:days,seg:seg,banner:banner};
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",banner); else banner();
  window.addEventListener("focus",function(){ var o=document.getElementById("sealhBar"); if(o) o.remove(); banner(); });
})();
