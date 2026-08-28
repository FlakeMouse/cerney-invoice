const $ = id => document.getElementById(id);
const fields = ["date","type","clientName","address1","address2","postcode","breakdown1","cost1","breakdown2","cost2","breakdown3","cost3"];
const today = new Date();
$("date").value = new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);

let deferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredInstallPrompt=e; $("installBtn").classList.remove("hidden"); });
$("installBtn").onclick = async () => { if(!deferredInstallPrompt) return; deferredInstallPrompt.prompt(); deferredInstallPrompt=null; $("installBtn").classList.add("hidden"); };

if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));

function val(id){ return $(id).value.trim(); }
function money(n){ return new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP"}).format(n||0); }
function getData(){
  return Object.fromEntries(fields.map(id=>[id,val(id)]));
}
function total(d=getData()){
  return ["cost1","cost2","cost3"].reduce((s,k)=>s+(parseFloat(d[k])||0),0);
}
function escapeHtml(s=""){
  return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function displayDate(s){
  if(!s) return "";
  const [y,m,d]=s.split("-");
  return `${d}/${m}/${y}`;
}
function line(desc,cost){
  if(!desc && !cost) return "";
  return `<div>${escapeHtml(desc)}${cost?` <span style="float:right">${money(parseFloat(cost)||0)}</span>`:""}</div>`;
}
function invoiceHtml(d=getData()){
  return `<div class="invoice">
    <div class="invoice-header">
      <div class="brand-art"><img src="assets/stone-wall.png" alt=""></div>
      <div class="brand">
        <div class="official">OFFICIAL</div>
        <h3>Cerney Build</h3>
        <div class="tagline">Sustainably developing, conserving<br>and enhancing the Cotswolds</div>
        <div class="contact">
          11 Broadway Lane, South Cerney<br>
          Cirencester, GL7 5UH<br><br>
          Tel: <span class="green">01285 869762</span><br>
          Mobile: <span class="green">07761 406107</span><br>
          Email: <span class="green">cerneybuild@hotmail.co.uk</span><br>
          Website: <span class="green">www.cerneybuild.co.uk</span>
        </div>
      </div>
    </div>
    <div class="inv-date">${escapeHtml(displayDate(d.date))}</div>
    <div class="clientline"><strong>${escapeHtml(d.clientName)}</strong>,</div>
    <div class="clientline">Invoice Reference: ${escapeHtml(displayDate(d.date))}${escapeHtml(d.type)}</div>
    <div class="payment-note">Payment to be made within 7 days from receipt of invoice</div>
    <table class="invoice-table">
      <tr><td class="left"><div class="head">Invoiced By:</div>Gareth Cerney<br>South Cerney,<br>Cirencester,<br>GL7 5UH</td>
          <td class="right"><div class="head">Invoiced To:</div>${escapeHtml(d.clientName)}<br>${escapeHtml(d.address1)}<br>${escapeHtml(d.address2)}<br>${escapeHtml(d.postcode)}</td></tr>
      <tr><td class="left"><div class="head">Work Breakdown:</div><div class="work-lines">${line(d.breakdown1,d.cost1)}${line(d.breakdown2,d.cost2)}${line(d.breakdown3,d.cost3)}</div></td>
          <td class="right"><div class="head">Work Cost:</div><div class="work-lines">${d.cost1?money(parseFloat(d.cost1)||0):""}<br>${d.cost2?money(parseFloat(d.cost2)||0):""}<br>${d.cost3?money(parseFloat(d.cost3)||0):""}</div></td></tr>
      <tr><td class="left total-cell">Total Invoice:</td><td class="right total-cell">${money(total(d))}</td></tr>
    </table>
    <div class="pay-details">
      <div class="title">Payment Details</div>
      <div>Name: Mr Gareth Cerney</div>
      <div>Sort Code: 77-65-94</div>
      <div>Account Number: 00015213</div>
      <div>Bank: TSB</div>
      <div>UTR: 1293067170</div>
    </div>
    <div class="yours">Yours sincerely,</div>
    <img class="signature" src="assets/signature.png" alt="Signature">
    <div class="gareth">Gareth Cerney</div>
  </div>`;
}
function updateTotal(){ $("total").textContent=money(total()); }
fields.forEach(id=>$(id).addEventListener("input",()=>{updateTotal(); localStorage.setItem("cerneyDraft",JSON.stringify(getData()));}));
updateTotal();

function showPreview(){
  $("invoicePreview").innerHTML=invoiceHtml();
  $("previewModal").classList.remove("hidden");
}
$("previewBtn").onclick=showPreview;
$("closePreviewBtn").onclick=()=>$("previewModal").classList.add("hidden");
$("previewModal").addEventListener("click",e=>{if(e.target===$("previewModal"))$("previewModal").classList.add("hidden");});

function canvasToPdfBlob(canvas){
  // Simple, dependency-free one-page PDF containing the rendered invoice as a JPEG.
  const dataUrl=canvas.toDataURL("image/jpeg",0.94);
  const b64=dataUrl.split(",")[1];
  const bin=atob(b64), img=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++) img[i]=bin.charCodeAt(i);
  const enc=new TextEncoder();
  const parts=[]; let offset=0; const offsets=[0];
  const add=s=>{const b=typeof s==="string"?enc.encode(s):s; parts.push(b); offset+=b.length;};
  add("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");
  offsets[1]=offset; add("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  offsets[2]=offset; add("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  offsets[3]=offset; add("3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n");
  offsets[4]=offset; add(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`); add(img); add("\nendstream\nendobj\n");
  const stream=`q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n`;
  offsets[5]=offset; add(`5 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}endstream\nendobj\n`);
  const xref=offset; add(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(x=>String(x).padStart(10,"0")+" 00000 n ").join("\n")}\ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts,{type:"application/pdf"});
}
async function generatePdf(){
  const d=getData();
  if(!d.clientName){alert("Please enter the client name."); return;}
  const status=$("status"); status.textContent="Creating PDF…";
  const preview=$("invoicePreview");
  preview.innerHTML=invoiceHtml(d);
  $("previewModal").classList.remove("hidden");

  // Wait for local images to be decoded before rendering.
  await Promise.all([...preview.querySelectorAll("img")].map(img=>img.decode?.().catch(()=>{})||Promise.resolve()));
  const source=preview.querySelector(".invoice");
  const scale=2;
  const canvas=document.createElement("canvas");
  canvas.width=794*scale; canvas.height=1123*scale;
  const ctx=canvas.getContext("2d");
  ctx.scale(scale,scale);
  ctx.fillStyle="#fff"; ctx.fillRect(0,0,794,1123);

  // html2canvas-free renderer: paint the invoice by cloning into an SVG foreignObject.
  const clone=source.cloneNode(true);
  const xml=new XMLSerializer().serializeToString(clone);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="794" height="1123"><foreignObject width="794" height="1123"><div xmlns="http://www.w3.org/1999/xhtml">${xml}</div></foreignObject></svg>`;
  const blob=new Blob([svg],{type:"image/svg+xml;charset=utf-8"});
  const url=URL.createObjectURL(blob);
  const img=new Image();
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url;});
  ctx.drawImage(img,0,0,794,1123);
  URL.revokeObjectURL(url);

  const pdf=canvasToPdfBlob(canvas);
  const filename=`Invoice_${d.date||"invoice"}_${(d.clientName||"Client").replace(/[^a-z0-9]+/gi,"_")}.pdf`;
  const file=new File([pdf],filename,{type:"application/pdf"});
  saveHistory(d,filename);

  if(navigator.share && navigator.canShare && navigator.canShare({files:[file]})){
    try{
      await navigator.share({title:"Cerney Build Invoice",text:"Cerney Build invoice",files:[file]});
      status.textContent="PDF shared.";
      return;
    }catch(e){ if(e.name==="AbortError"){status.textContent="PDF ready."; return;} }
  }
  const a=document.createElement("a");
  a.href=URL.createObjectURL(pdf); a.download=filename; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  status.textContent="PDF saved/downloaded.";
}
$("generateBtn").onclick=()=>generatePdf().catch(e=>{console.error(e);$("status").textContent="Could not create PDF on this browser. Try Preview → Print/Save as PDF.";});

$("clearBtn").onclick=()=>{
  if(!confirm("Clear the invoice form?"))return;
  fields.forEach(id=>{if(id!=="date")$(id).value=""});
  updateTotal(); $("status").textContent="Form cleared."; localStorage.removeItem("cerneyDraft");
};

function saveHistory(d,filename){
  const h=JSON.parse(localStorage.getItem("cerneyHistory")||"[]");
  h.unshift({date:d.date,name:d.clientName,total:total(d),filename,data:d,created:new Date().toISOString()});
  localStorage.setItem("cerneyHistory",JSON.stringify(h.slice(0,30)));
}
function renderHistory(){
  const h=JSON.parse(localStorage.getItem("cerneyHistory")||"[]");
  $("historyList").innerHTML=h.length?h.map((x,i)=>`<div class="history-item"><div><strong>${escapeHtml(x.name||"Unnamed")}</strong><br><small>${escapeHtml(displayDate(x.date))} · ${money(x.total)}</small></div><button data-i="${i}">Load</button></div>`).join(""):"<div class='status'>No invoices saved yet.</div>";
  $("historyList").querySelectorAll("button").forEach(b=>b.onclick=()=>{const x=h[+b.dataset.i];fields.forEach(id=>$(id).value=x.data[id]||"");updateTotal();$("historyPanel").classList.add("hidden");$("status").textContent="Invoice loaded.";});
}
$("historyBtn").onclick=()=>{$("historyPanel").classList.remove("hidden");renderHistory();};
$("closeHistoryBtn").onclick=()=>$("historyPanel").classList.add("hidden");

const draft=localStorage.getItem("cerneyDraft");
if(draft){try{const d=JSON.parse(draft);fields.forEach(id=>{if(d[id]!==undefined)$(id).value=d[id]});updateTotal();}catch{}}
