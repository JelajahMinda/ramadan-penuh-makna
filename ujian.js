const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const props={BILLPLZ_API_KEY:'k',BILLPLZ_XSIGNATURE:'S-s7b4yWpp9h7rrkNM1i3Z_g',BILLPLZ_COLLECTION_ID:'col',BILLPLZ_MODE:'sandbox',EBOOK_FILE_ID:'f',SITE_URL:'https://x.onrender.com/',WEBAPP_URL:'https://script.google.com/macros/s/A/exec'};
const sheets={},bills={},mails=[];let quota=5,ctr=0;const strip=x=>typeof x==='string'&&x[0]==="'"?x.slice(1):x;
const mk=()=>{const d=[];return{d,appendRow:r=>{r.forEach(x=>{if(typeof x==='string'&&/^[=+]/.test(x))throw Error('formula '+x)});d.push(r.map(strip))},setFrozenRows(){},getLastRow:()=>d.length,getRange:(r,c,n=1,m=1)=>({getValues:()=>Array.from({length:n},(_,i)=>d[r-1+i].slice(c-1,c-1+m)),getValue:()=>d[r-1][c-1],setValue:v=>{d[r-1][c-1]=strip(v)},setValues:v=>v.forEach((row,i)=>row.forEach((x,j)=>d[r-1+i][c-1+j]=strip(x))),setFontWeight(){}})}};
const book={getId:()=>'b',getUrl:()=>'u',getSheetByName:n=>sheets[n],insertSheet:n=>sheets[n]=mk()};
const cache={};
const ctx={console:{error(){},warn(){}},Logger:{log(){}},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>props[k]=v})},
SpreadsheetApp:{getActiveSpreadsheet:()=>null,create:()=>book,openById:()=>book,flush(){}},DriveApp:{getFileById:()=>({getMimeType:()=>'application/pdf',getName:()=>'e',getBlob:()=>({setName:n=>n})})},
ScriptApp:{getProjectTriggers:()=>[],newTrigger:()=>({timeBased:()=>({everyMinutes:()=>({create(){}})})})},MailApp:{getRemainingDailyQuota:()=>quota,sendEmail:m=>{mails.push(m);quota--}},
CacheService:{getScriptCache:()=>({get:k=>cache[k],put:(k,v)=>cache[k]=v})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
HtmlService:{createHtmlOutput:t=>({html:t})},ContentService:{MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>JSON.parse(t)})},
Utilities:{formatDate:(d,z,f)=>f==='yyMMdd'?'261229':new Date(+d+288e5).toISOString().slice(0,19).replace('T',' '),getUuid:()=>crypto.randomUUID(),base64Encode:s=>Buffer.from(s).toString('base64'),Charset:{UTF_8:1},computeHmacSha256Signature:(s,k)=>[...crypto.createHmac('sha256',k).update(s).digest()].map(b=>b>127?b-256:b)},
UrlFetchApp:{fetch:(u,o)=>{let b;if(o.method==='post'){const id='b'+(++ctr);b=bills[id]={id,url:'https://www.billplz-sandbox.com/bills/'+id,collection_id:o.payload.collection_id,amount:+o.payload.amount,paid_amount:0,paid:false,_p:o.payload}}else b=bills[u.split('/').pop()];return{getResponseCode:()=>200,getContentText:()=>JSON.stringify(b)}}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('google-apps-script/Kod.gs','utf8'),ctx);
const post=o=>ctx.doPost({parameter:{},postData:{contents:JSON.stringify(o)}});
const sign=p=>({...p,x_signature:crypto.createHmac('sha256',props.BILLPLZ_XSIGNATURE).update(Object.entries(p).map(([k,v])=>k+v).sort((a,b)=>a.toLowerCase()<b.toLowerCase()?-1:1).join('|')).digest('hex')});
const cb=p=>ctx.doPost({parameter:{action:'callback',...p}});const pay=id=>{bills[id].paid=true;bills[id].paid_amount=1990};
let n=0;const t=(name,f)=>{f();n++;console.log('ok',name)};
t('contoh tandatangan rasmi Billplz',()=>assert(ctx.tandatanganSah_({id:'zq0tm2wc',collection_id:'yhx5t1pp',paid:'true',state:'paid',amount:'100',paid_amount:'100',due_at:'2018-9-27',email:'tester@test.com',mobile:'',name:'TESTER',url:'http://www.billplz-sandbox.com/bills/zq0tm2wc',paid_at:'2018-09-27 15:15:09 +0800',x_signature:'0fe0a20b8d557eeae570377783d062a3816a9ea80f368860bacfa7ec3ca4d00e'},props.BILLPLZ_XSIGNATURE)));
ctx.pasang();const P=sheets.Pesanan.d,C=sheets.Pelanggan.d;
t('pesanan mencipta bil',()=>{const r=post({nama:'=HYPERLINK("x")',emel:'A@b.com',telefon:'012-345 6789'});assert(r.ok);assert.equal(bills.b1._p.mobile,'+60123456789');assert.equal(bills.b1._p.amount,'1990');assert.equal(bills.b1._p.redirect_url,'https://x.onrender.com/terima-kasih.html');assert.equal(P[1][7],'MENUNGGU BAYARAN')});
t('input salah ditolak',()=>{assert(!post({nama:'Ali',emel:'x'}).ok);assert(!post({nama:'Ali',emel:'a@b.com,c@d.com'}).ok);assert(!post({nama:'Ali',emel:'a@b.com',laman:'bot'}).ok)});
t('callback palsu tidak menghantar ebook',()=>{pay('b1');cb({id:'b1',paid:'true',x_signature:'0'.repeat(64)});assert.equal(mails.length,0)});
t('belum bayar menurut Billplz tidak dihantar',()=>{bills.b1.paid=false;cb(sign({id:'b1',paid:'true'}));assert.equal(mails.length,0)});
t('callback sah menghantar ebook sekali sahaja',()=>{pay('b1');for(let i=0;i<3;i++)assert.equal(cb(sign({id:'b1',paid:'true'})).html,'OK');assert.equal(mails.length,1);assert.equal(mails[0].to,'a@b.com');assert.equal(P[1][7],'EBOOK DIHANTAR');assert(P[1][8]&&P[1][9]);assert.equal(C.length,2)});
t('callback terlepas ditemui semakan berkala',()=>{post({nama:'Siti',emel:'s@b.com'});pay('b2');P[2][0]='2026-01-01 00:00:00';ctx.semakBerkala();assert.equal(mails.length,2)});
t('kuota habis: cuba semula kemudian',()=>{quota=0;post({nama:'Abu',emel:'a@b.com'});pay('b3');cb(sign({id:'b3',paid:'true'}));assert.equal(P[3][7],'DIBAYAR');quota=9;ctx.semakBerkala();assert.equal(P[3][7],'EBOOK DIHANTAR');assert.equal(C.length,3);assert.equal(C[1][5],2);assert.equal(Math.round(C[1][6]*100),3980)});
t('had cubaan',()=>{let r;for(let i=0;i<7;i++)r=post({nama:'Bot',emel:'z@z.com'});assert(!r.ok)});
t('status DIBAYAR secara manual menghantar semula',()=>{const m=mails.length;P[1][7]='DIBAYAR';ctx.semakBerkala();assert.equal(mails.length,m+1);assert.equal(C[1][5],2)});
console.log(n+' ujian lulus');
