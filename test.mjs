import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const {inspect,makeTest}=vm.runInNewContext(html.split('<script id="core">')[1].split('</script>')[0]+'\n;({inspect,makeTest})');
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
assert.equal(downloads.length,10);
nodes.raw.value='invalid';nodes.raw.oninput();assert(nodes.exports.hidden);
nodes.run.click();assert.equal(nodes.title.textContent,'Check the input');
nodes.clear.click();assert.equal(nodes.raw.value,'');
console.log('Simulated UI checks passed');
