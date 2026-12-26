import test from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {parsePages,fitRect,cropRect,mergePDFs,extractPDF,cropPDF,printPDF,mmToPt} from '../src/pdf-core.mjs';
async function fixture(widths=[300,400,500]) { const doc=await PDFDocument.create(); for(const width of widths){const p=doc.addPage([width,600]);p.drawText('Synthetic test page');}return doc.save();}
test('range validation and ordering',()=>{assert.deepEqual(parsePages('3, 1-2,3',4),[2,0,1]);assert.deepEqual(parsePages('',2),[0,1]);for(const s of ['0','5','3-1','2,,3','x'])assert.throws(()=>parsePages(s,4));});
test('centered aspect fit',()=>{assert.deepEqual(fitRect(100,200,400,400,20),{x:110,y:20,width:180,height:360});assert.throws(()=>fitRect(100,100,20,20,10));});
test('crop rectangle validation',()=>{assert.deepEqual(cropRect({x:1,y:2,width:100,height:200},{top:10,right:20,bottom:30,left:40}),{x:41,y:32,width:40,height:160});assert.throws(()=>cropRect({x:0,y:0,width:50,height:50},{left:50}));});
test('merge combines all pages in file order',async()=>{const merged=await PDFDocument.load(await mergePDFs(PDFDocument,[await fixture([100]),await fixture([200,300])]));assert.deepEqual(merged.getPages().map(p=>p.getWidth()),[100,200,300]);});
test('extract page ranges',async()=>{const doc=await PDFDocument.load(await extractPDF(PDFDocument,await fixture(),'3,1'));assert.deepEqual(doc.getPages().map(p=>p.getWidth()),[500,300]);});
test('crop changes selected pages',async()=>{const doc=await PDFDocument.load(await cropPDF(PDFDocument,await fixture(),{left:10,bottom:5},'2'));assert.equal(doc.getPage(0).getCropBox().width,300);const b=doc.getPage(1).getCropBox();assert.ok(Math.abs(b.width-(400-mmToPt(10)))<0.01);assert.ok(Math.abs(b.y-mmToPt(5))<0.01);});
test('print fitting creates A4 landscape pages',async()=>{const doc=await PDFDocument.load(await printPDF(PDFDocument,await fixture(),{landscape:true}));assert.equal(doc.getPageCount(),3);assert.ok(Math.abs(doc.getPage(0).getWidth()-841.8898)<0.01);assert.ok(Math.abs(doc.getPage(0).getHeight()-595.2756)<0.01);});
test('invalid PDFs fail cleanly', async()=>{await assert.rejects(()=>extractPDF(PDFDocument,new Uint8Array([1,2,3]),'1'),/Cannot read this PDF/);});
test('print preserves blank pages',async()=>{const input=await PDFDocument.create();input.addPage([200,200]);const out=await PDFDocument.load(await printPDF(PDFDocument,await input.save()));assert.equal(out.getPageCount(),1);assert.ok(Math.abs(out.getPage(0).getWidth()-595.2756)<0.01);});
