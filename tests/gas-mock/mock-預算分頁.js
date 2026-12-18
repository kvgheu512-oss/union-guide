const fs=require('fs');
const code=fs.readFileSync(require('path').join(__dirname,'../../tools/workbook-all.gs'),'utf8');
function mkSheet(name,data){ const S={name,data,
 getName(){return name}, getLastRow(){return data.length}, getLastColumn(){return data.reduce((m,r)=>Math.max(m,(r||[]).length),1)},
 clear(){S.data.length=0; return S}, setColumnWidth(){}, setFrozenRows(){},
 getDataRange(){return {getValues:()=>{const w=S.data.reduce((m,r)=>Math.max(m,(r||[]).length),0);return Array.from({length:S.data.length},(_,i)=>Array.from({length:w},(_,j)=>{const v=(S.data[i]||[])[j];return v===undefined?"":v}))}}},
 getRange(r,c,nr,nc){ nr=nr||1; nc=nc||1; const o={
   getValues(){const out=[];for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++){const v=(S.data[r-1+i]||[])[c-1+j];row.push(v===undefined?"":v)}out.push(row)}return out},
   setValues(v){for(let i=0;i<v.length;i++){S.data[r-1+i]=S.data[r-1+i]||[];for(let j=0;j<v[i].length;j++)S.data[r-1+i][c-1+j]=v[i][j]}return o},
   setValue(v){S.data[r-1]=S.data[r-1]||[];S.data[r-1][c-1]=v;return o}, setFormula(f){S.data[r-1]=S.data[r-1]||[];S.data[r-1][c-1]=f;return o}, getValue(){const v=(S.data[r-1]||[])[c-1];return v===undefined?"":v}, getBackground(){return '#000'}, getFontColor(){return '#fff'}};
   ['setNumberFormat','setFontWeight','setBackground','setFontColor','setFontSize','setHorizontalAlignment','setWrap','setFontStyle','setDataValidation','setFontStyle'].forEach(k=>o[k]=()=>o); return o}};
 return S}

const jour=[["日期","傳票種類","傳票號","摘要","會計科目","大類","收入金額","支出金額","收付方式","原始憑證類別","憑證編號","附件","經手人","審核人","理事長蓋章","會計出納蓋章","秘書長蓋章","政府補助","備註","月份","法遵檢核"]];
const sheets={"收支日記簿":mkSheet("收支日記簿",jour)};
let alerts=[];
const ss={getSheetByName:n=>sheets[n]||null,getSheets:()=>Object.values(sheets),insertSheet:n=>{sheets[n]=mkSheet(n,[]);return sheets[n]},setActiveSheet(){}};
const g={SpreadsheetApp:{getActive:()=>ss,getUi:()=>({alert:(t)=>alerts.push(t),ButtonSet:{YES_NO:1}}),newDataValidation:()=>({requireValueInRange(){return this},requireValueInList(){return this},setAllowInvalid(){return this},build(){return {}}})},Utilities:{formatDate:()=>"x"},Session:{getActiveUser:()=>({getEmail:()=>""})},PropertiesService:{}};
const fn=new Function(...Object.keys(g),code+";return {run:建立預算分頁};")(...Object.values(g));
fn.run(); console.log(alerts.pop());
const T=sheets["預算"]; T.data.slice(0,40).forEach((r,i)=>{ if(r) console.log(i+1, JSON.stringify(r.slice(0,6))); });
console.log("J V1:", sheets["收支日記簿"].data[0][21]);
T.data[13][2]=12345; // user types amount
fn.run(); console.log(alerts.pop().slice(0,60)); console.log("amount kept:", T.data[13][2]);
