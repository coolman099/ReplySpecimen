import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const {inspect,makeTest,parseInput,fixes,compare}=vm.runInNewContext(html.split('<script id="core">')[1].split('</script>')[0]+'\n;({inspect,makeTest,parseInput,fixes,compare})');
const secret='PRIVATE_SENTINEL_abc';
const chat=(content,finish_reason='stop',extra={})=>({choices:[{finish_reason,message:{content,...extra}}]});
const cases=[
 [chat('', 'length',{reasoning:secret}),'Output limit reached'],
 [chat(secret,'length'),'Answer cut short'],
 [chat(null,'stop',{reasoning_content:secret}),'Reasoning without an answer'],
 [chat(null,'tool_calls',{tool_calls:[{function:{arguments:secret}}]}),'Tool step requested'],
 [chat(null,'stop',{refusal:secret}),'Refusal returned'],
 [chat('  '),'No answer text'],
 [chat(secret),'Answer found'],
 [chat([{type:'text',text:secret}]),'Answer found'],
 [chat(null,'content_filter'),'Content filtered'],
 [{choices:[]},'No answer text'],
 [{status:'completed',output:[{type:'reasoning',summary:[secret]},{type:'message',content:[{type:'output_text',text:secret}]}]},'Answer found'],
 [{status:'incomplete',incomplete_details:{reason:'max_output_tokens'},output:[]},'Output limit reached'],
 [{status:'queued',output:[]},'Response unfinished'],
 [{status:secret,output:[{type:secret}]},'Unrecognized output'],
 [{...chat(null),usage:{completion_tokens_details:{reasoning_tokens:100}}},'Reasoning without an answer'],
 [{output:[{type:'function_call',arguments:secret}]},'Tool step requested']
];
for(const [r,title] of cases){
 const d=inspect({...r,model:secret,id:secret});
 assert.equal(d.title,title);
 assert.equal(inspect(d.fixture).title,title);
 const code=makeTest(d);
 assert(!JSON.stringify(d).includes(secret)&&!code.includes(secret));
 const result=spawnSync(process.env.PYTHON||'python',['-c',code],{encoding:'utf8'});
 assert.equal(result.status,0,result.stderr||String(result.error));
}
for(const r of [{},null,{choices:[{delta:{}}]},{error:{message:secret}}])assert.throws(()=>inspect(r));
console.log('16 synthetic round trips and Python checks, 4 invalid input checks passed');
// Small DOM simulation to exercise the same event handlers used in the browser.
const element=()=>({children:[],append(...nodes){this.children.push(...nodes)},replaceChildren(){this.children=[]},setAttribute(){},click(){this.onclick?.()},focus(){}});
const nodes={},downloads=[];
const document={createElement:element,getElementById:id=>nodes[id]??=element(),
 querySelectorAll:()=>nodes.samples.children,querySelector:()=>nodes.samples.children[0]};
vm.runInNewContext([...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n'),
 {document,Blob,URL:{createObjectURL:b=>downloads.push(b)},setTimeout(){}});
for(const button of nodes.samples.children){
 button.click();assert(!nodes.exports.hidden);nodes.save.click();nodes.test.click();
}
assert.equal(downloads.length,20);
nodes.raw.value='invalid';nodes.raw.oninput();assert(nodes.exports.hidden);
nodes.run.click();assert.equal(nodes.title.textContent,'Check the input');
nodes.clear.click();assert.equal(nodes.raw.value,'');
console.log('Simulated UI checks passed');

const providerCases=[
 [chat('Four.','stop',{reasoning:secret}),'chat','Four.'],
 [{output:[{type:'reasoning'},{type:'message',content:[{type:'output_text',text:'Four.'}]}]},'responses','Four.'],
 [{content:[{type:'thinking',thinking:secret},{type:'text',text:'Four.'}],stop_reason:'end_turn'},'claude','Four.'],
 [{candidates:[{content:{parts:[{thought:true,text:secret},{text:'Four.'}]},finishReason:'STOP'}],usageMetadata:{thoughtsTokenCount:3,candidatesTokenCount:1}},'gemini','Four.'],
 [[{choices:[{delta:{reasoning_content:secret}}]},{choices:[{delta:{content:'Fo'}}]},{choices:[{delta:{content:'ur.'},finish_reason:'stop'}]}],'chat','Four.'],
 [[{type:'content_block_delta',delta:{type:'thinking_delta',thinking:secret}},{type:'content_block_delta',delta:{type:'text_delta',text:'Four.'}},{type:'message_stop'}],'claude','Four.'],
 [[{type:'response.output_text.delta',delta:'Four.'},{type:'response.completed',response:{status:'completed',output:[{type:'message',content:[{type:'output_text',text:'Four.'}]}]}}],'responses','Four.'],
 [[{candidates:[{content:{parts:[{text:'Four.'}]},finishReason:'STOP'}]}],'gemini','Four.']
];
for(const [r,kind,expected] of providerCases){
 const stream=Array.isArray(r);
 const d=parseInput(stream?r.map(e=>'data: '+JSON.stringify(e)).join('\r\n\r\n'):JSON.stringify(r));
 assert.equal(d.kind,kind);
 assert.equal(d.title,'Answer found');
 assert.equal(d.stream,stream);
 if(stream)assert.equal(d.state,'Finished');
 const [py,js]=fixes(d);
 const fn=stream?'collect':'extract';
 assert(!JSON.stringify([d,py,js,makeTest(d)]).includes(secret));
 assert.equal(vm.runInNewContext(js+'\n'+fn+'(r)',{r}),expected);
 const script='import json\n'+py+'\nprint('+fn+'(json.loads(input())))';
 const result=spawnSync(process.env.PYTHON||'python',['-c',script],{encoding:'utf8',input:JSON.stringify(r)});
 assert.equal(result.stdout.trim(),expected,result.stderr);
}
const partial='data: {"choices":[{"delta":{"content":"Example"}}]}';
assert.equal(parseInput(partial).title,'Incomplete stream');
assert.equal(parseInput(partial+'\ndata: [DONE]').title,'Answer found');
assert.equal(parseInput(partial+'\ndata: {').title,'Malformed stream');
assert.equal(parseInput(partial+'\ndata: {"error":{}}').title,'Stream error');
assert.equal(parseInput('{"candidates":[{"finishReason":"SAFETY"}]}').title,'Content filtered');
assert.equal(parseInput('{"content":[],"stop_reason":"max_tokens"}').title,'Output limit reached');
const gem=parseInput(JSON.stringify(providerCases[3][0]));
assert.equal(gem.share,75);
assert.equal(compare(gem,{...gem,share:50}).at(-1)[3],'-25 pp');
assert.equal(parseInput(JSON.stringify(chat('x'))).share,null);
assert.throws(()=>parseInput('{}'));
console.log('Provider, stream, comparison and generated reader checks passed');
