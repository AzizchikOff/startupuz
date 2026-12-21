import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'vite';

const [bundle]=await build({configFile:false,logLevel:'error',build:{
  write:false,lib:{entry:'src/intelligence.ts',formats:['es']}
}});
const source=Buffer.from(bundle.output[0].code).toString('base64');
const {matchStartupInvestor:match,evaluateReadiness:ready}=await import('data:text/javascript;base64,'+source);
const startup={category:'SaaS',stage:'MVP',city:'Toshkent shahri',funding:true,amount:100,currency:'USD'};
const profile={sectors:['SaaS'],stage:'MVP',regions:['Toshkent'],min_amount:100,max_amount:200,currency:'USD'};

test('Moslik chegaralari, hudud, bosqich va valyuta',()=>{
  assert.equal(match(startup,profile).score,100);
  assert.equal(match({...startup,amount:200},profile).score,100);
  assert.equal(match({...startup,city:'Toshkent viloyati'},profile).score,85);
  assert.equal(match({...startup,currency:'UZS'},profile).score,75);
  assert.equal(match({...startup,stage:'Prototip'},profile).score,88);
  assert.equal(match({},{}).knownWeight,0);
  assert.equal(match({},{}).missingCount,4);
});

test('Tayyorlik bo‘sh loyiha uchun 0, to‘liq loyiha uchun 100',()=>{
  const empty=ready({});
  assert.equal(empty.score,0);
  assert.equal(empty.recommendations.reduce((n,r)=>n+r.gain,0),100);
  const text='a'.repeat(120);
  const complete=ready({...startup,problem:text,solution:text,team:text,market:text,
    business_model:text,asset:true,demo:'https://example.test'});
  assert.equal(complete.score,100);
  assert.equal(complete.recommendations.length,0);
  assert.equal(ready({stage:'constructor'}).score,0);
  const noStage=ready({problem:text,solution:text,team:text,market:text,business_model:text,asset:true});
  assert.equal(noStage.recommendations[0].stepIndex,0);
  assert.equal(ready({stage:'MVP',demo:'https://user:pass@example.test'}).criteria[1].score,20);
});
