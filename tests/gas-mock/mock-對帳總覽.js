const fs=require('fs');
const code=fs.readFileSync(require('path').join(__dirname,'../../tools/workbook-all.gs'),'utf8');
function mkSheet(name,data){ const S={name,data,
 getName(){return name}, getLastRow(){return data.length}, getLastColumn(){return data.reduce((m,r)=>Math.max(m,r.length),1)},
 clear(){S.data.length=0; return S}, setColumnWidth(){}, setFrozenRows(){},
 getDataRange(){return {getValues:()=>{const w=S.data.reduce((m,r)=>Math.max(m,(r||[]).length),0);return Array.from({length:S.data.length},(_,i)=>Array.from({length:w},(_,j)=>{const v=(S.data[i]||[])[j];return v===undefined?"":v}))}}},
 getRange(r,c,nr,nc){ nr=nr||1; nc=nc||1; const o={
   getValues(){const out=[];for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++){const v=(S.data[r-1+i]||[])[c-1+j];row.push(v===undefined?"":v)}out.push(row)}return out},
   setValues(v){for(let i=0;i<v.length;i++){S.data[r-1+i]=S.data[r-1+i]||[];for(let j=0;j<v[i].length;j++)S.data[r-1+i][c-1+j]=v[i][j]}return o},
   setValue(v){S.data[r-1]=S.data[r-1]||[];S.data[r-1][c-1]=v;return o}};
   ['setNumberFormat','setFontWeight','setBackground','setFontColor','setFontSize','setHorizontalAlignment','setWrap','setFontStyle'].forEach(k=>o[k]=()=>o); return o}};
 return S}
// 手搓帳: header row + people. cols: 職稱,單位,員工編號,名字,成立大會,對帳,說明
const hand=[["職稱","單位","員工編號","名字","成立大會2000(9-12)","2026.12.07對帳","說明"],
 ["護理師","A","E1","甲甲","v",3000,""],        // cash2000 + transfer 3000 => bank 3000 ok
 ["護理師","A","E2","乙乙","",4500,""],           // bank ok
 ["公職","A","E3","丙丙","",5000,""],             // sponsor
 ["護理師","A","E4","丁丁","",1250,""],           // 手搓帳有,繳費明細沒有
 ["護理師","A","E5","戊戊","",0,""],              // new member 手搓帳0
 ["護理師","A","E6","己己","",2000,""],           // bank missing
];
const mem=[["序號","員編","姓名","單位","職稱","Email","入會日期","狀態"],
[1,"E1","甲甲","A","","",null,"在會"],
[2,"E2","乙乙","A","","",null,"在會"],
[3,"E3","丙丙","A","","",null,"贊助"],
[4,"E4","丁丁","A","","",null,"在會"],
[5,"E5","戊戊","A","","",null,"在會"],
[6,"E6","己己","A","","",null,"在會"],
[7,"E7","庚庚","A","","",null,"在會"],
[8,"E8","辛辛","A","","",null,"出會"]];
const pay=[["核對碼","日期","員編","姓名","單位","項目","年度","月數","金額","方式","收據","狀態","備註"],
 ["x","","E1","甲甲","A","入會費",2026,"",1000,"","115-001","已開收據",""],["x","","E1","甲甲","A","常年會費",2026,4,1000,"","115-001","已開收據",""],
 ["x","","E2","乙乙","A","常年會費",2026,18,4500,"","115-002","已開收據",""],
 ["x","","E5","戊戊","A","常年會費",2026,1,250,"","","已入帳",""],["x","","E5","戊戊","A","入會費",2026,"",1250,"","","已入帳",""],
 ["x","","E6","己己","A","常年會費",2026,8,2000,"","115-003","已開收據",""],
 ["x","","E7","庚庚","A","常年會費",2026,2,500,"","115-004","已開收據",""]];
const jr=[["日期"],]; for(let i=0;i<5;i++)jr.push([]); // journal
const jour=[["日期","","","","","","金額","","","","憑證"]]; jour.push(["","","","","","",5000,"","","","贊助-對帳1207-E3"]);
const bank=[["日期","金額","後5碼","摘要","核對碼"],
 ["115/11/02",3000,"11111","跨行 甲甲","a"],["115/12/07",4500,"22222","跨行 乙乙","b"],["115/12/07",5000,"33333","跨行 丙丙","c"],
 ["115/12/09",1250,"44444","跨行 丁","d"],["115/12/10",250,"55555","無名","e"],["115/12/11",999,"66666","未知人","f"],["115/12/12",500,"77777","庚庚","g"],["115/12/13",4500,"99999","跨行 某某","h"],["115/12/14",777,"55556","暱稱小可","i"]];
const sheets={"總務手搓帳":mkSheet("總務手搓帳",hand),"會員主檔":mkSheet("會員主檔",mem),"繳費明細":mkSheet("繳費明細",pay),"收支日記簿":mkSheet("收支日記簿",jour),"銀行入帳":mkSheet("銀行入帳",bank),"帳號對照":mkSheet("帳號對照",[["a","b"]]),"暱稱對照":mkSheet("暱稱對照",[["暱稱","員編"]])};
let alerts=[];
const ss={getSheetByName:n=>sheets[n]||null,getSheets:()=>Object.values(sheets),insertSheet:n=>{sheets[n]=mkSheet(n,[]);return sheets[n]},setActiveSheet(){}};
const g={SpreadsheetApp:{getActive:()=>ss,getUi:()=>({alert:(t)=>alerts.push(t),ButtonSet:{YES_NO:1}})},Utilities:{formatDate:()=>"x"},Session:{getActiveUser:()=>({getEmail:()=>""})},PropertiesService:{}};
const fn=new Function(...Object.keys(g),code+";return {run:對帳表總覽_, remember:記住對帳總覽員編};")(...Object.values(g));
fn.run();
const T=sheets["對帳總覽"]; let filled=0;
T.data.forEach(r=>{ if(String(r[2])==="55556"){ r[5]="E7"; filled++; } });
console.log("filled",filled);
alerts.push("=====REMEMBER=====");
fn.remember();
console.log(alerts.join("\n---\n"));
console.log("\n=== sheet ===");
sheets["對帳總覽"].data.forEach(r=>console.log(JSON.stringify(r)));
console.log('帳號對照:',JSON.stringify(sheets['帳號對照'].data));
