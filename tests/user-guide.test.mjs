import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {guideModel,guideRepairTarget,userGuideUrl} from '../src/userGuideContext.js';

const order={id:'12345',model:'Halo',status:'active',installationStatus:'complete',appointments:[]};
test('guide selects the order model without changing order identity',()=>{
 const before=structuredClone(order),url=new URL(userGuideUrl(order),'http://localhost');
 assert.equal(url.searchParams.get('model'),'halo');assert.equal(url.searchParams.get('original'),'halo');
 assert.equal(url.searchParams.get('service'),'book');assert.deepEqual(order,before);
 assert.equal(guideModel({...order,model:'Solar Pro'}),'solar');
});
test('guide repair routes to the existing booking and cannot cross models',()=>{
 const appointment={id:'repair-1',type:'repair',status:'booked'};
 assert.deepEqual(guideRepairTarget({...order,appointments:[appointment]},'halo'),{type:'appointment',appointment});
 assert.equal(guideRepairTarget(order,'solar'),null);
 assert.equal(guideRepairTarget(order,undefined),null);
});
test('unknown, uninstalled and closed orders can read guides but cannot book from them',()=>{
 for(const sample of [{...order,model:'Steigen'},{...order,installationStatus:'unbooked'},{...order,status:'converted'},{...order,status:'refunded'}]){
  assert.equal(guideRepairTarget(sample,'halo'),null);
  assert.equal(new URL(userGuideUrl(sample),'http://localhost').searchParams.has('service'),false);
 }
 assert.equal(new URL(userGuideUrl({...order,model:'Steigen'}),'http://localhost').searchParams.has('model'),false);
});
test('manual images and both actual PDFs are packaged locally',()=>{
 for(const name of ['halo-cover.jpeg','solar-cover.jpeg','rack.jpeg'])assert.ok(readFileSync(new URL('../public/guides/'+name,import.meta.url)).length>1000);
 for(const model of ['Halo','Solar'])assert.equal(readFileSync(new URL(`../public/guides/Steigen-${model}-User-Guide.pdf`,import.meta.url)).subarray(0,5).toString(),'%PDF-');
 const script=readFileSync(new URL('../public/guides/guide.js',import.meta.url),'utf8');
 assert.doesNotThrow(()=>new Script(script));
 assert.ok(script.includes('https://wa.me/6588330005'));
 assert.ok(!script.includes('https://wa.me/6588770005'));
});
