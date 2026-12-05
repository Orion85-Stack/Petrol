const KEY="petrol_tracker_v1",$=s=>document.querySelector(s);
const fmt=(n,d=2)=>n==null||isNaN(n)?"–":Number(n).toLocaleString("en-ZA",{minimumFractionDigits:d,maximumFractionDigits:d});
const R=(n,d=2)=>n==null||isNaN(n)?"–":"R"+fmt(n,d);
const dd=s=>new Date(s+"T00:00:00");
const days=(a,b)=>Math.round((dd(b)-dd(a))/864e5);
const seed=()=>SEED.map((r,i)=>({id:i+1,d:r[0],l:r[1],a:r[2],k:r[3]}));
let rows=null,editId=null,charts={};
try{rows=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!Array.isArray(rows)||!rows.length)rows=seed();
function save(){try{localStorage.setItem(KEY,JSON.stringify(rows))}catch(e){}}
function derive(){
 const s=[...rows].sort((x,y)=>x.d<y.d?-1:x.d>y.d?1:x.id-y.id);
 return s.map((r,i)=>{const p=s[i-1],o={...r,ppl:r.a/r.l};
  o.days=p?days(p.d,r.d):0;o.diff=p?o.ppl-p.a/p.l:null;
  o.dist=p&&r.k&&p.k&&r.k>p.k?r.k-p.k:null;
  o.lp100=o.dist?r.l/o.dist*100:null;o.cpk=o.dist?r.a/o.dist:null;return o});
}
const wavg=a=>{const l=a.reduce((s,r)=>s+r.l,0);return l?a.reduce((s,r)=>s+r.a,0)/l:null};
const sum=(a,f)=>a.reduce((s,r)=>s+f(r),0);
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
function dlt(v,u=" /L"){if(v==null)return"";const c=v>0.005?"up":v<-0.005?"dn":"mu";return `<i class="${c}">${v>0?"▲":v<0?"▼":"■"} ${fmt(Math.abs(v))}${u}</i>`}

function kpis(D){
 if(!$("#kpis"))return;
 const L=D[D.length-1],P=D[D.length-2],yr=L.d.slice(0,4);
 const a12=wavg(D.filter(r=>days(r.d,L.d)<=365));
 const ytd=D.filter(r=>r.d.slice(0,4)===yr);
 const r10=D.slice(-10).filter(r=>r.dist),cons=r10.length?sum(r10,r=>r.l)/sum(r10,r=>r.dist)*100:null;
 const cpk=r10.length?sum(r10,r=>r.a)/sum(r10,r=>r.dist):null;
 const gaps=D.slice(-10).filter(r=>r.days);const gap=gaps.length?sum(gaps,r=>r.days)/gaps.length:null;
 const k=[["Latest price",R(L.ppl)+"/L",dlt(P?L.diff:null)],["12-month avg",R(a12)+"/L",dlt(a12?L.ppl-a12:null," vs avg")],
 [yr+" spend",R(sum(ytd,r=>r.a),0),`<i class="mu">${fmt(sum(ytd,r=>r.l),0)} L · ${ytd.length} fills</i>`],
 ["Consumption (last 10)",cons?fmt(cons,1)+" L/100km":"–",`<i class="mu">${cons?fmt(100/cons,1)+" km/L":""}</i>`],
 ["Cost per km (last 10)",R(cpk),""],["Avg days between fills",gap?fmt(gap,1):"–",`<i class="mu">last 10</i>`]];
 $("#kpis").innerHTML=k.map(x=>`<div class="kpi"><span>${x[0]}</span><b>${x[1]}</b>${x[2]}</div>`).join("");
}
function preview(){
 if(!$("#prev"))return;
 const l=+$("#l").value,a=+$("#a").value,d=$("#d").value,box=$("#prev");
 if(!l||!a||!d){box.innerHTML="";return}
 const p=a/l,H=derive().filter(r=>r.id!==editId&&r.d<=d);
 let h=`<b>This fill: ${R(p)}/L</b>`;
 if(!H.length){box.innerHTML=h;return}
 const last=H[H.length-1],a12=wavg(H.filter(r=>days(r.d,d)<=365)),mn=H.reduce((m,r)=>r.ppl<m.ppl?r:m),mx=H.reduce((m,r)=>r.ppl>m.ppl?r:m);
 const y=+d.slice(0,4)-1,m=d.slice(5,7),sm=wavg(H.filter(r=>+r.d.slice(0,4)===y&&r.d.slice(5,7)===m));
 const c=(t,base,note)=>base==null?"":`<div><span class="mu">${t}</span><br>${R(base)} ${dlt(p-base)} <span class="mu">${fmt((p-base)/base*100,1)}%</span>${note||""}</div>`;
 h+=` — ${p<=a12-0.005?'<span class="dn">cheaper than your 12-month average</span>':p>=a12+0.005?'<span class="up">dearer than your 12-month average</span>':"in line with your 12-month average"}`;
 h+=`<div class="cmp">${c("Last fill ("+last.d+")",last.ppl)}${c("12-month average",a12)}${c("Same month last year",sm)}${c("Lowest ever ("+mn.d+")",mn.ppl)}${c("Highest ever ("+mx.d+")",mx.ppl)}</div>`;
 box.innerHTML=h;
}
function mk(id,cfg){
 const canvas=$("#"+id);
 if(!canvas)return;
 if(typeof Chart==="undefined"){canvas.parentNode.innerHTML='<p class="mu">Charts could not load (Chart.js needs an internet connection).</p>';return}
 if(charts[id])charts[id].destroy();
 const tx=css("--mu"),gr=css("--grid");
 cfg.options={responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:"index",intersect:false},
  plugins:{legend:{display:cfg.data.datasets.length>1,labels:{color:tx,boxWidth:12}}},
  scales:{x:{ticks:{color:tx,maxTicksLimit:8},grid:{color:gr}},y:{ticks:{color:tx},grid:{color:gr},...(cfg.y||{})}},...(cfg.options||{})};
 charts[id]=new Chart($("#"+id),cfg)}
function charts_(D){
 if(!$("#c1"))return;
 const ac=css("--ac");
 const r6=D.map((_,i)=>wavg(D.slice(Math.max(0,i-5),i+1)));
 mk("c1",{type:"line",data:{labels:D.map(r=>r.d),datasets:[{label:"R/L",data:D.map(r=>+r.ppl.toFixed(2)),borderColor:ac,backgroundColor:ac,pointRadius:2,tension:0.2},
  {label:"6-fill avg",data:r6.map(v=>+v.toFixed(2)),borderColor:css("--mu"),borderDash:[5,4],pointRadius:0}]}});
 const yrs=[...new Set(D.map(r=>r.d.slice(0,4)))],pal=["#f59e0b","#3b82f6",ac,"#ef4444","#a855f7"];
 mk("c2",{type:"line",data:{labels:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
  datasets:yrs.map((y,i)=>({label:y,borderColor:pal[i%5],backgroundColor:pal[i%5],spanGaps:true,tension:0.2,
   data:Array.from({length:12},(_,m)=>{const v=wavg(D.filter(r=>r.d.slice(0,4)===y&&+r.d.slice(5,7)===m+1));return v?+v.toFixed(2):null})}))}});
 const mo={};D.forEach(r=>{const k=r.d.slice(0,7);mo[k]=(mo[k]||0)+r.a});const ks=Object.keys(mo);
 mk("c3",{type:"bar",data:{labels:ks,datasets:[{label:"Spend (R)",data:ks.map(k=>Math.round(mo[k])),backgroundColor:ac}]}});
 const C=D.filter(r=>r.lp100&&r.lp100<30);
 mk("c4",{type:"line",data:{labels:C.map(r=>r.d),datasets:[{label:"L/100km",data:C.map(r=>+r.lp100.toFixed(2)),borderColor:"#f59e0b",pointRadius:2,tension:0.2},
  {label:"5-fill avg",data:C.map((_,i)=>{const w=C.slice(Math.max(0,i-4),i+1);return +(sum(w,r=>r.l)/sum(w,r=>r.dist)*100).toFixed(2)}),borderColor:css("--mu"),borderDash:[5,4],pointRadius:0}]}});
}
function years(D){
 if(!$("#yt"))return;
 const ys=[...new Set(D.map(r=>r.d.slice(0,4)))];
 let h="<tr><th>Year</th><th>Fills</th><th>Litres</th><th>Spend</th><th>Avg R/L</th><th>Min R/L</th><th>Max R/L</th><th>Km</th><th>L/100km</th><th>R/km</th></tr>";
 ys.forEach(y=>{const a=D.filter(r=>r.d.slice(0,4)===y),dk=a.filter(r=>r.dist),km=sum(dk,r=>r.dist),p=a.map(r=>r.ppl);
  h+=`<tr><td>${y}</td><td>${a.length}</td><td>${fmt(sum(a,r=>r.l),0)}</td><td>${R(sum(a,r=>r.a),0)}</td><td>${R(wavg(a))}</td><td>${R(Math.min(...p))}</td><td>${R(Math.max(...p))}</td><td>${fmt(km,0)}</td><td>${km?fmt(sum(dk,r=>r.l)/km*100,1):"–"}</td><td>${km?R(sum(dk,r=>r.a)/km):"–"}</td></tr>`});
 $("#yt").innerHTML=h;
}
function table(D){
 if(!$("#tb"))return;
 let h="<tr><th>Date</th><th>Days</th><th>Litres</th><th>Amount</th><th>R/L</th><th>Δ R/L</th><th>Closing km</th><th>Km</th><th>L/100km</th><th>R/km</th><th></th></tr>";
 [...D].reverse().forEach(r=>{h+=`<tr><td>${r.d}</td><td>${r.days||"–"}</td><td>${fmt(r.l)}</td><td>${R(r.a)}</td><td>${fmt(r.ppl)}</td><td>${r.diff==null?"–":dlt(r.diff,"")}</td><td>${r.k?fmt(r.k,0):"–"}</td><td>${r.dist?fmt(r.dist,0):"–"}</td><td>${r.lp100?fmt(r.lp100,1):"–"}</td><td>${r.cpk?fmt(r.cpk):"–"}</td><td><button class="sm" onclick="edit(${r.id})">Edit</button> <button class="sm" onclick="del(${r.id})">✕</button></td></tr>`});
 $("#tb").innerHTML=h;
}
function render(){const D=derive();if(!D.length){if($("#kpis"))$("#kpis").innerHTML="";if($("#tb"))$("#tb").innerHTML="";return}
 kpis(D);charts_(D);years(D);table(D);preview()}
function clearForm(){if(!$("#d"))return;editId=null;["l","a","k"].forEach(i=>{if($("#"+i))$("#"+i).value=""});$("#d").value=new Date().toISOString().slice(0,10);
 $("#sv").textContent="Add fill-up";$("#cx").hidden=true;$("#ft").textContent="Log a fill-up";preview()}
if($("#sv"))$("#sv").onclick=()=>{
 const d=$("#d").value,l=+$("#l").value,a=+$("#a").value,k=+$("#k").value||null;
 if(!d||!(l>0)||!(a>0)){alert("Please enter a date, litres and amount.");return}
 const prev=derive().filter(r=>r.id!==editId&&r.d<=d).pop();
 if(k&&prev&&prev.k&&k<=prev.k&&!confirm("Odometer is not higher than the previous fill ("+prev.k+" km). Save anyway?"))return;
 if(editId){const r=rows.find(x=>x.id===editId);Object.assign(r,{d,l,a,k})}
 else rows.push({id:Math.max(0,...rows.map(r=>r.id))+1,d,l,a,k});
 save();clearForm();render()};
if($("#cx"))$("#cx").onclick=clearForm;
["d","l","a"].forEach(i=>{if($("#"+i))$("#"+i).addEventListener("input",preview)});
function edit(id){const r=rows.find(x=>x.id===id);editId=id;$("#d").value=r.d;$("#l").value=r.l;$("#a").value=r.a;$("#k").value=r.k||"";
 $("#sv").textContent="Save changes";$("#cx").hidden=false;$("#ft").textContent="Edit fill-up";preview();window.scrollTo({top:0,behavior:"smooth"})}
function del(id){if(confirm("Delete this fill-up?")){rows=rows.filter(r=>r.id!==id);save();render()}}
function resetAll(){if(confirm("Replace everything with the original Excel data? Your added fill-ups will be lost.")){rows=seed();save();clearForm();render()}}
function exportCsv(){const D=derive();
 const t="Date,Litres,Amount,Closing Kms\n"+D.map(r=>[r.d,r.l,r.a,r.k||""].join(",")).join("\n");
 const u=URL.createObjectURL(new Blob([t],{type:"text/csv"})),a=document.createElement("a");a.href=u;a.download="petrol.csv";a.click()}
if($("#imp"))$("#imp").onchange=e=>{const f=e.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{
 const n=rd.result.trim().split(/\r?\n/).slice(1).map((ln,i)=>{const c=ln.split(",");return{id:i+1,d:c[0].trim(),l:+c[1],a:+c[2],k:+c[3]||null}}).filter(r=>/^\d{4}-\d\d-\d\d$/.test(r.d)&&r.l>0&&r.a>0);
 if(!n.length){alert("No valid rows found. Expected columns: Date (YYYY-MM-DD), Litres, Amount, Closing Kms.");return}
 if(confirm("Replace current data with "+n.length+" imported rows?")){rows=n;save();render()}e.target.value=""};rd.readAsText(f)};
clearForm();render();
