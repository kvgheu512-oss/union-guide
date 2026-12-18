const fs=require('fs');
const code=fs.readFileSync(require('path').join(__dirname,'../../tools/workbook-all.gs'),'utf8');
function mkSheet(name,data){ const S={name,data,
 getName(){return name}, getLastRow(){return data.length}, getLastColumn(){return data.reduce((m,r)=>Math.max(m,(r||[]).length),1)},
 clear(){S.data.length=0; return S}, setColumnWidth(){}, setFrozenRows(){},
 getDataRange(){return {getValues:()=>{const w=S.data.reduce((m,r)=>Math.max(m,(r||[]).length),0);return Array.from({length:S.data.length},(_,i)=>Array.from({length:w},(_,j)=>{const v=(S.data[i]||[])[j];return v===undefined?"":v}))}}},
 getRange(r,c,nr,nc){ nr=nr||1; nc=nc||1; const o={
   getValues(){const out=[];for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++){const v=(S.data[r-1+i]||[])[c-1+j];row.push(v===undefined?"":v)}out.push(row)}return out},
   setValues(v){for(let i=0;i<v.length;i++){S.data[r-1+i]=S.data[r-1+i]||[];for(let j=0;j<v[i].length;j++)S.data[r-1+i][c-1+j]=v[i][j]}return o},
   setValue(v){S.data[r-1]=S.data[r-1]||[];S.data[r-1][c-1]=v;return o}};
   ['setNumberFormat','setFontWeight','setBackground','setFontColor','setFontSize','setHorizontalAlignment','setWrap','setFontStyle','setDataValidation'].forEach(k=>o[k]=()=>o); return o}};
 return S}
const D=(y,m,d)=>new Date(y,m-1,d);
const hand=[["職稱","單位","員工編號","名字","成立大會","2026.12.07對帳","說明"],
 ["護理師","A","E1","甲甲","",3000,""],["護理師","A","E2","乙乙","",4500,""],["公職","A","E3","丙丙","",5000,""],["護理師","A","E6","己己","",2000,""],["護理師","A","E7","庚庚","",500,""]];
const mem=[["序號","員編","姓名","單位","職稱","Email","入會日期","狀態"],[1,"E1","甲甲","A","","",null,"在會"],[2,"E2","乙乙","A","","",null,"在會"],[3,"E3","丙丙","A","公職","",null,"贊助"],[4,"E6","己己","A","","",null,"在會"],[5,"E7","庚庚","A","","",null,"在會"]];
const memo="手動對帳1207 x；入會費8折；日期暫用對帳日，實際入帳日待郵局明細核對";
const pay=[["核對碼","日期","員編","姓名","單位","項目","年度","月數","金額","方式","收據","狀態","備註"],
 ["對帳1207-E1",D(2026,12,7),"E1","甲甲","A","入會費",2026,"",1000,"郵局轉帳","115-001","已開收據",memo],
 ["對帳1207-E1",D(2026,12,7),"E1","甲甲","A","常年會費",2026,4,1000,"郵局轉帳","115-001","已開收據",memo],
 ["對帳1207-E1",D(2026,12,7),"E1","甲甲","A","常年會費",2027,4,1000,"郵局轉帳","116-001","已開收據",memo],
 ["對帳1207-E2",D(2026,12,7),"E2","乙乙","A","常年會費",2026,18,4500,"郵局轉帳","115-002","已開收據",memo],
 ["對帳1207-E6",D(2026,12,7),"E6","己己","A","常年會費",2026,8,2000,"郵局轉帳","115-003","已開收據",memo],
 ["對帳1207-E7",D(2026,12,7),"E7","庚庚","A","常年會費",2026,2,500,"郵局轉帳","115-004","已開收據",memo],
 ["20261209-63134",D(2026,12,9),"E9","新新","A","入會費",2026,"",1250,"郵局轉帳","","已入帳","入帳對應 x"]];
const jour=[["日期","","","","","","金額","","","","憑證"],[D(2026,12,7),"收入傳票","","贊助金","捐贈收入","",5000,"","","","贊助-對帳1207-E3"]];
const bank=[["日期","金額","後5碼","摘要","核對碼"],
 ["115/11/02",3000,"11111","跨行轉入 甲甲","a"],["115/12/07",4500,"22222","跨行 乙乙","b"],["115/11/20",5000,"33333","跨行 丙丙","c"],["115/12/01",250,"77771","庚庚","g1"],["115/12/05",250,"77771","庚庚","g2"]];
const sheets={"總務手搓帳":mkSheet("總務手搓帳",hand),"會員主檔":mkSheet("會員主檔",mem),"繳費明細":mkSheet("繳費明細",pay),"收支日記簿":mkSheet("收支日記簿",jour),"銀行入帳":mkSheet("銀行入帳",bank),"帳號對照":mkSheet("帳號對照",[["a","b"]]),"暱稱對照":mkSheet("暱稱對照",[["暱稱","員編"]])};
let alerts=[];
const ss={getSheetByName:n=>sheets[n]||null,getSheets:()=>Object.values(sheets),insertSheet:n=>{sheets[n]=mkSheet(n,[]);return sheets[n]},setActiveSheet(){}};
const pad=n=>String(n).padStart(2,'0');
const g={SpreadsheetApp:{getActive:()=>ss,getUi:()=>({alert:(t)=>alerts.push(t),ButtonSet:{YES_NO:1}}),newDataValidation:()=>({requireValueInList(){return this},build(){return {}}})},Utilities:{formatDate:(d,tz,f)=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())},Session:{getActiveUser:()=>({getEmail:()=>""})},PropertiesService:{}};
const fn=new Function(...Object.keys(g),code+";return {preview:校正繳費日期預覽, apply:套用繳費日期校正};")(...Object.values(g));
fn.preview();
console.log(alerts.pop());
console.log("=== 校正 sheet ===");
sheets["繳費日期校正"].data.forEach(r=>console.log(JSON.stringify(r)));
fn.apply();
console.log("=== apply alert ===\n"+alerts.pop());
console.log("=== 繳費明細 after ===");
sheets["繳費明細"].data.forEach(r=>console.log(r[0],r[1] instanceof Date?r[1].toISOString().slice(0,10):r[1],r[8],String(r[12]).slice(-40)));
console.log("=== 日記簿 ===");console.log(sheets["收支日記簿"].data[1][0] instanceof Date? sheets["收支日記簿"].data[1][0].toISOString().slice(0,10):sheets["收支日記簿"].data[1][0]);
