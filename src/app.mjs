import {mergePDFs,extractPDF,cropPDF,printPDF} from './pdf-core.mjs';
const $=id=>document.getElementById(id);
const labels={merge:'Merge PDFs',extract:'Extract pages',crop:'Crop PDF',print:'Prepare print PDF'};
let mode='merge', files=[], url, busy=false;
function resetOutput(){
  if(url) URL.revokeObjectURL(url);
  url=undefined; $('download').hidden=true; $('download').removeAttribute('href');
}
function refresh(){
  const merge=mode==='merge';
  $('files').multiple=merge;
  $('plural').hidden=!merge;
  $('upload-label').textContent=merge?'Choose two or more PDF files':'Choose one PDF';
  $('range-option').hidden=!['extract','crop'].includes(mode);
  $('crop-option').hidden=mode!=='crop'; $('print-option').hidden=mode!=='print';
  $('run').textContent=labels[mode];
  $('run').disabled=busy||!window.PDFLib|| files.length<(merge?2:1)||(!merge&&files.length!==1);
  $('tools').querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.mode===mode));b.disabled=busy;});
  $('files').disabled=busy;
  $('file-list').replaceChildren(...files.map((file,i)=>{
    const li=document.createElement('li'); const label=document.createElement('span');
    label.textContent=file.name+' · '+(file.size/1024/1024).toFixed(2)+' MiB';li.append(label);
    if(merge){
      for(const [symbol,delta,desc] of [['↑',-1,'Move up'],['↓',1,'Move down']]){
        const btn=document.createElement('button');btn.textContent=symbol;btn.type='button';btn.title=desc;btn.setAttribute('aria-label',desc+' '+file.name);btn.disabled=busy||i+delta<0||i+delta>=files.length;
        btn.onclick=()=>{[files[i],files[i+delta]]=[files[i+delta],files[i]];resetOutput();refresh();};li.append(btn);
      }
    }
    return li;
  }));
}
$('tools').addEventListener('click',event=>{
 const btn=event.target.closest('button[data-mode]'); if(!btn||busy||btn.dataset.mode===mode)return;
 mode=btn.dataset.mode;files=[];$('files').value='';resetOutput();$('status').textContent='';refresh();
});
$('files').addEventListener('change',()=>{
  resetOutput(); files=[...$('files').files];
  if(files.some(f=>!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf')||files.reduce((sum,f)=>sum+f.size,0)>50*1024*1024){
    $('status').textContent='Please select PDFs (maximum 50 MiB combined).'; files=[];$('files').value='';
  }else $('status').textContent='';
  refresh();
});
$('options').addEventListener('input',()=>{ resetOutput();$('status').textContent=''; });
if(!window.PDFLib) $('status').textContent='PDF library missing. Run npm ci and npm start, then reload.';
$('run').addEventListener('click',async()=>{
  if(busy)return; busy=true; resetOutput();$('status').textContent='Working locally…';refresh();
  try{
    const input=await Promise.all(files.map(async f=>new Uint8Array(await f.arrayBuffer())));
    const {PDFDocument}=window.PDFLib;
    let output;
    if(mode==='merge')output=await mergePDFs(PDFDocument,input);
    if(mode==='extract')output=await extractPDF(PDFDocument,input[0],$('range').value);
    if(mode==='crop')output=await cropPDF(PDFDocument,input[0],Object.fromEntries(['top','right','bottom','left'].map(k=>[k,$(k).value])),$('range').value);
    if(mode==='print')output=await printPDF(PDFDocument,input[0],{paper:$('paper').value,landscape:$('orientation').value==='landscape',margin:$('margin').value});
    url=URL.createObjectURL(new Blob([output],{type:'application/pdf'}));
    const link=$('download');link.href=url;link.download=mode+'-output.pdf';link.hidden=false;
    $('status').textContent='Ready. Download your new PDF below.';
  }catch(error){ $('status').textContent=error.message||'Unable to process this document.'; }
  finally{busy=false;refresh();}
});
window.addEventListener('pagehide',resetOutput);
refresh();
