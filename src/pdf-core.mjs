// All document manipulation occurs locally. PDF bytes are not sent to a service.
export function parsePages(spec, total) {
  if (!Number.isInteger(total) || total < 1) throw new Error('The PDF contains no pages.');
  if (!spec.trim()) return Array.from({length: total}, (_, i) => i);
  const result = [], seen = new Set();
  for (const part of spec.split(',')) {
    const match = part.trim().match(/^(\d+)\s*(?:-\s*(\d+))?$/);
    if (!match) throw new Error('Use comma-separated page numbers or ranges, e.g. 1,3-5.');
    const start = Number(match[1]), end = Number(match[2] ?? match[1]);
    if (start < 1 || end < start || end > total) throw new Error('Page range is out of bounds or reversed.');
    for (let n = start; n <= end; n++) if (!seen.has(n)) { seen.add(n); result.push(n - 1); }
  }
  return result;
}
export const SHEETS = {a4:[595.2756,841.8898], letter:[612,792]};
export function fitRect(sourceW, sourceH, targetW, targetH, margin) {
  if (![sourceW,sourceH,targetW,targetH,margin].every(Number.isFinite) ||
      Math.min(sourceW,sourceH,targetW,targetH) <= 0 || margin < 0 ||
      margin * 2 >= Math.min(targetW,targetH)) throw new Error('Invalid paper size or margins.');
  const scale = Math.min((targetW - margin*2) / sourceW, (targetH - margin*2) / sourceH);
  const width = sourceW * scale, height = sourceH * scale;
  return {x:(targetW-width)/2, y:(targetH-height)/2, width, height};
}
export function cropRect(box, {top=0,right=0,bottom=0,left=0}) {
  if (![top,right,bottom,left].every(n => Number.isFinite(n) && n >= 0)) throw new Error('Crop values must be non-negative numbers.');
  const width = box.width - left-right, height = box.height-top-bottom;
  if (width < 1 || height < 1) throw new Error('Crop would remove the entire page.');
  return {x:box.x+left, y:box.y+bottom, width, height};
}
export function mmToPt(value) { return Number(value)*72/25.4; }
export async function loadPDF(PDFDocument, bytes) {
  try { return await PDFDocument.load(bytes); }
  catch (e) { throw new Error('Cannot read this PDF. It may be damaged, unsupported, or password protected.', {cause:e}); }
}
export async function mergePDFs(PDFDocument, sources) {
  if (sources.length < 2) throw new Error('Select at least two PDFs to merge.');
  const doc = await PDFDocument.create();
  for (const bytes of sources) {
    const src = await loadPDF(PDFDocument,bytes);
    for (const page of await doc.copyPages(src,src.getPageIndices())) doc.addPage(page);
  }
  return doc.save();
}
export async function extractPDF(PDFDocument, bytes, spec) {
  const src = await loadPDF(PDFDocument,bytes);
  const out = await PDFDocument.create();
  for (const page of await out.copyPages(src,parsePages(spec,src.getPageCount()))) out.addPage(page);
  return out.save();
}
function upright(page) {
  if (page.getRotation().angle % 360 !== 0) throw new Error('Crop and print layout currently support only unrotated pages. Rotate your source PDF first.');
}
export async function cropPDF(PDFDocument, bytes, margins, spec='') {
  const src = await loadPDF(PDFDocument,bytes);
  const options = Object.fromEntries(Object.entries(margins).map(([key,value]) => [key, mmToPt(value)]));
  for (const idx of parsePages(spec,src.getPageCount())) {
    const page=src.getPage(idx); upright(page);
    const b=cropRect(page.getCropBox(),options);
    page.setCropBox(b.x,b.y,b.width,b.height);
  }
  return src.save();
}
export async function printPDF(PDFDocument, bytes, {paper='a4',landscape=false,margin=10}={}) {
  const src = await loadPDF(PDFDocument,bytes);
  if (!(paper in SHEETS)) throw new Error('Choose A4 or US Letter paper.');
  const sheet = SHEETS[paper].slice(); if (landscape) sheet.reverse();
  const out=await PDFDocument.create();
  for (const page of src.getPages()) {
    upright(page);
    const b=page.getCropBox();
    const pos=fitRect(b.width,b.height,...sheet,mmToPt(margin));
    const target=out.addPage(sheet);
    // A fully blank source page has no content stream to embed. Preserve it as blank.
    if (!page.node.Contents()) continue;
    const embedded=await out.embedPage(page,{left:b.x,bottom:b.y,right:b.x+b.width,top:b.y+b.height});
    target.drawPage(embedded,pos);
  }
  return out.save();
}
