import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {parseInput,reduceCase,replay,snapshot,scenarios} from './core.mjs';
import {extract,collect} from './reader.mjs';
const cases=JSON.parse(readFileSync('examples/readers.json','utf8'));
for(const {input,expected} of cases)assert.equal(Array.isArray(input)?collect(input):extract(input),expected);
const py=spawnSync(process.env.PYTHON||'python',['-B','-c',`
import json,replyspecimen as r
for case in json.load(open('examples/readers.json', encoding='utf8')):
    x=case['input']
    assert (r.collect(x) if isinstance(x,list) else r.extract(x))==case['expected']
`],{encoding:'utf8'});
assert.equal(py.status,0,py.stderr);
for(const [name,sample] of scenarios()){
 const vals=Array.isArray(sample)?sample:[sample];
 for(const x of vals)x.id='PRIVATE_SENTINEL';
 const original=JSON.stringify(sample);
 const {result}=reduceCase(original);
 assert(!result.includes('PRIVATE_SENTINEL'));
 assert(!result.includes('Four.'));
 for(const key of ['title','path','stop','kind'])assert.equal(parseInput(result)[key],parseInput(original)[key],name);
}
const raw='data: {"choices":[{"delta":{"reasoning":"PRIVATE"}}]}\n\ndata: {"choices":[{"delta":{"content":"SECRET"}}]}\n\ndata: [DONE]';
const events=replay(raw);
assert.deepEqual(events.map(e=>e.tag),['Reasoning','Text','Done']);
assert.equal(snapshot(raw,events[0]).path,'—');
assert.equal(snapshot(raw,events[1]).title,'Incomplete stream');
assert.equal(snapshot(raw,events[2]).title,'Answer found');
assert(!/SECRET|PRIVATE/.test(reduceCase(raw).result));
assert.throws(()=>reduceCase(raw.replace('[DONE]','{')));
const benchmark=spawnSync(process.execPath,['bench.mjs'],{encoding:'utf8'});
assert.equal(benchmark.status,0);
const stats=JSON.parse(benchmark.stdout);
assert.equal(stats.captures,10000);
assert.equal(stats.invalid,0);
console.log('Reader parity, replay, reduction and 10,000-capture benchmark passed');
