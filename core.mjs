// Generated with node build.mjs from index.html.

'use strict';
function inspect(r){
 const valid=o=>o && typeof o==='object' && !Array.isArray(o);
 const has=s=>typeof s==='string' && s.trim().length>0;
 if(!valid(r)) throw Error('Paste one JSON object.');
 if(r.error) throw Error('The provider returned an error. Check its message locally before inspecting the answer.');
 const chat=Array.isArray(r.choices), resp=Array.isArray(r.output);
 if(chat===resp) throw Error('Expected choices or output in the normalized response.');
 const c=r.choices?.[0], m=c?.message;
 if(chat && r.choices.length && (!valid(m)||'delta' in c)) throw Error('Expected a complete message in the first choice.');
 const clean=(s,list)=>list.includes(s)?s:'other';
 const stop=chat?clean(c?.finish_reason,['stop','length','tool_calls','content_filter','function_call',null]):
 clean(r.status,['completed','incomplete','failed','cancelled','queued','in_progress']);
 const why=clean(r.incomplete_details?.reason,['max_output_tokens','content_filter']);
 let text=false,tool=false,reason=false,refusal=false,unknown=false,path='—',fixture;
 function content(v,base){
  if(v==null)return v;
  if(typeof v==='string'){
   if(has(v)){if(!text)path=base;text=true;return 'Example answer';}
   return v?' ':'';
  }
  if(!Array.isArray(v)) throw Error('Unsupported content. Expected a string, null or list.');
  return v.map((p,i)=>{
   if(p?.type==='refusal'){refusal=true;return {type:'refusal',refusal:'Example refusal'};}
   if(!['text','output_text'].includes(p?.type)||typeof p.text!=='string'){unknown=true;return {type:'other'};}
   return {type:p.type,text:content(p.text,base+'['+i+'].text')};
  });
 }
 const call={name:'example',arguments:'{}'};
 if(chat){
  fixture={choices:[]};
  if(m){
   const msg={role:'assistant',content:content(m.content,'choices[0].message.content')};
   for(const k of ['reasoning','reasoning_content'])if(has(m[k])){reason=true;msg[k]='Example reasoning';}
   if(has(m.refusal)){refusal=true;msg.refusal='Example refusal';}
   if(Array.isArray(m.tool_calls)&&m.tool_calls.length){tool=true;msg.tool_calls=[{id:'call_1',type:'function',function:call}];}
   if(m.function_call){tool=true;msg.function_call=call;}
   fixture.choices.push({message:msg,finish_reason:stop});
  }
 }else{
  fixture={status:stop,output:r.output.map((o,i)=>{
   if(o?.type==='reasoning'){reason=true;return {type:'reasoning',summary:[]};}
   if(o?.type==='function_call'){tool=true;return {type:'function_call',call_id:'call_1',...call};}
   if(o?.type==='message')return {type:'message',role:'assistant',content:content(o.content,'output['+i+'].content')};
   unknown=true;return {type:'other'};
  })};
  if(stop==='incomplete')fixture.incomplete_details={reason:why};
 }
 const key=chat?'completion_tokens':'output_tokens', n=r.usage?.[key+'_details']?.reasoning_tokens,total=r.usage?.[key];
 const count=x=>Number.isSafeInteger(x)&&x>=0;
 if(count(n))fixture.usage={[key+'_details']:{reasoning_tokens:n?8:0},[key]:n?(n===total?8:12):4};
 const limit=stop==='length'||(stop==='incomplete'&&why==='max_output_tokens');
 const blocked=stop==='content_filter'||(stop==='incomplete'&&why==='content_filter');
 const reasoning=reason||(count(n)&&n>0);
 const result=blocked?['Content filtered','Handle the filter status explicitly. Avoid displaying partial output.']:
 refusal?['Refusal returned','Display the refusal separately from normal answer text.']:
 ['failed','cancelled','queued','in_progress'].includes(stop)?['Response unfinished','Check status and wait for a completed response if still running.']:
 limit?[text?'Answer cut short':'Output limit reached','The response hit its output limit. Check your token budget before retrying. Reasoning may use part of that budget.']:
 stop==='incomplete'?['Incomplete response','Check incomplete_details locally before using this output.']:
 text?['Answer found','Read the field below. For a list, collect all text parts in order. Keep reasoning separate.']:
 tool||['tool_calls','function_call'].includes(stop)?['Tool step requested','Check for a tool call and validate its arguments. This may be an intermediate step.']:
 unknown?['Unrecognized output','Some output types are unsupported. Inspect the original locally.']:
 reasoning?['Reasoning without an answer','Reasoning is present but there is no visible answer. Check provider settings and the token budget. Do not display reasoning as the answer.']:
 ['No answer text','Check for an empty response or a provider-specific message format.'];
 return {title:result[0],hint:result[1],fixture,path,format:chat?'Chat Completions':'Responses',stop,
 tokens:count(n)?n+' / '+(count(total)?total:'?'):reason?'Present, count unknown':'Not reported'};
}
const countToken = x => Number.isSafeInteger(x) && x >= 0;
function family(r) {
 if(Array.isArray(r?.choices)) return 'chat';
 if(Array.isArray(r?.output)||r?.type?.startsWith?.('response.')) return 'responses';
 if(Array.isArray(r?.candidates)||r?.promptFeedback||r?.usageMetadata) return 'gemini';
 if(Array.isArray(r?.content)||/^(message_|content_block_)/.test(r?.type)) return 'claude';
}
function parseInput(source) {
 const raw=source.trim();
 if(raw.length>1000000) throw Error('Use at most one million characters.');
 if(!raw) throw Error('Paste JSON or an event stream first.');
 if(/^(data:|event:|:|id:|retry:)/m.test(raw)){
  const events=[];
  let done=false, broken=false;
  for(const line of raw.split(/\r?\n/)){
   if(!line.trim()||/^\s*(:|event:|id:|retry:)/.test(line))continue;
   if(!/^\s*data:/.test(line))throw Error('Expected one data field per line.');
   const value=line.replace(/^\s*data:/,'').trim();
   if(done)throw Error('Found extra data after [DONE]. Paste one stream.');
   if(value==='[DONE]'){done=true;continue;}
   try{events.push(JSON.parse(value));}
   catch{broken=true;}
  }
  return analyze(events,true,done,broken);
 }
 let value;
 try{value=JSON.parse(raw);}
 catch{
  const lines=raw.split(/\r?\n/).filter(l=>l.trim());
  if(lines.length<2)throw SyntaxError();
  value=lines.map(l=>JSON.parse(l));
 }
 if(Array.isArray(value))return analyze(value,true);
 if(value?.error)throw Error('Provider error. Check its message locally.');
 return analyze([value],!!(value?.choices?.[0]?.delta||/^(response\.|message_|content_block_)/.test(value?.type)));
}
function analyze(events,stream=false,done=false,broken=false){
 if(!events.length||events.length>10000)throw Error('Use 1–10,000 JSON events.');
 const kinds=new Set(events.map(family).filter(Boolean));
 if(kinds.size!==1)throw Error('Expected one supported response format. Check for mixed providers or error events.');
 const kind=[...kinds][0], first=events[0];
 const names={claude:'Claude Messages',gemini:'Gemini',responses:'Responses',chat:'Chat Completions'};
 const model=events.find(e=>typeof e?.model==='string')?.model||'';
 let format=kind==='chat'&&/^(deepseek|sensenova)/i.test(model)?(/^deepseek/i.test(model)?'DeepSeek':'SenseNova'):names[kind];
 let total,n,usage,stop,tool=false,reason=false,refusal=false,ended=false,failed=false,path='—',visible=false;
 const see=(v,p)=>{if(typeof v==='string'&&v.trim()){if(!visible)path=p;visible=true;}};
 let full;
 for(const e of events){
  if(!e||typeof e!=='object'||Array.isArray(e))throw Error('Invalid event in stream.');
  if(e.error||e.type==='error')failed=true;
  if(kind==='chat'){
   const c=e.choices?.find(x=>x?.index===0||x?.index==null);
   if(!stream){full=e;continue;}
   if(c?.message)throw Error('Expected chat deltas. Compare complete responses using Pin before.');
   const m=c?.delta;
   see(m?.content,'choices[0].delta.content');
   reason ||= !!(m?.reasoning||m?.reasoning_content);
   tool ||= !!(m?.tool_calls?.length||m?.function_call);
   refusal ||= !!m?.refusal;
   if(c?.finish_reason){ended=true;stop=c.finish_reason;}
   usage=e.usage??usage;
  }else if(kind==='responses'){
   if(!stream){full=e;continue;}
   if(e.type==='response.output_text.delta')see(e.delta,'response.output_text.delta');
   if(e.type==='response.output_text.done')see(e.text,'response.output_text.done');
   if(e.type?.includes('reasoning'))reason=true;
   if(e.item?.type==='function_call')tool=true;
   if(e.type?.includes('refusal'))refusal=true;
   if(['response.completed','response.incomplete','response.failed'].includes(e.type)){
    ended=true;failed ||= e.type==='response.failed';
    if(Array.isArray(e.response?.output))full=e.response;
    if(e.type==='response.incomplete')stop=e.response?.incomplete_details?.reason==='max_output_tokens'?'length':'incomplete';
    usage=e.response?.usage;
   }
  }else if(kind==='claude'){
   const blocks=e.content||e.message?.content||[e.content_block||e.delta];
   blocks.forEach((b,i)=>{
    if(['text','text_delta'].includes(b?.type))see(b.text,stream?'delta.text':'content['+i+'].text');
    if(['thinking','thinking_delta','redacted_thinking'].includes(b?.type))reason=true;
    if(b?.type==='tool_use')tool=true;
   });
   stop=e.stop_reason??e.delta?.stop_reason??stop;
   refusal ||= stop==='refusal';
   ended ||= e.type==='message_stop';
   total=e.usage?.output_tokens??total;
  }else{
   const c=e.candidates?.find(x=>x?.index===0||x?.index==null);
   (c?.content?.parts||[]).forEach((p,i)=>{
    if(p?.thought)reason=true;
    else see(p?.text,'candidates[0].content.parts['+i+'].text');
    if(p?.functionCall)tool=true;
   });
   if(c?.finishReason){stop=c.finishReason;ended=true;}
   if(e.promptFeedback?.blockReason){stop='SAFETY';ended=true;}
   const u=e.usageMetadata;
   n=u?.thoughtsTokenCount??n;
   if(countToken(u?.candidatesTokenCount))total=countToken(n)?n+u.candidatesTokenCount:undefined;
  }
 }
 const limits=['MAX_TOKENS','max_tokens','length'];
 const filtered=['SAFETY','RECITATION','BLOCKLIST','PROHIBITED_CONTENT','SPII','IMAGE_SAFETY','content_filter'];
 const finish=limits.includes(stop)?'length':filtered.includes(stop)?'content_filter':tool?'tool_calls':'stop';
 const message={content:visible?'Example answer':''};
 if(tool)message.tool_calls=[{}];
 if(reason)message.reasoning='Example reasoning';
 if(refusal)message.refusal='Example refusal';
 const payload=full||{choices:[{message,finish_reason:finish}],usage};
 const key=payload.choices?'completion_tokens':'output_tokens';
 const u=payload.usage;
 n=u?.[key+'_details']?.reasoning_tokens??n;
 total=u?.[key]??total;
 if(!full&&kind==='gemini'&&countToken(n))payload.usage={completion_tokens:total,completion_tokens_details:{reasoning_tokens:n}};
 const d=inspect(payload);
 if(!full){
  d.path=path;
  d.stop=[...limits,...filtered,'stop','STOP','end_turn','tool_use','tool_calls','refusal','stop_sequence','incomplete'].includes(stop)?stop:stop?'other':'—';
 }
 if(!countToken(n))n=undefined;
 if(!countToken(total))total=undefined;
 const share=n!==undefined&&total>0&&n<=total?100*n/total:null;
 const complete=ended||(kind==='chat'&&done);
 if(stream&&(!complete||broken||failed||stop==='incomplete')){
  d.title=failed?'Stream error':broken?'Malformed stream':'Incomplete stream';
  d.hint=(broken?'A data line could not be parsed. ':failed?'The provider sent an error. ':'The capture has no complete ending. ')+
   (d.path==='—'?'No visible text was detected.':'Treat the captured text as partial.');
 }
 if(!stream&&failed)throw Error('Provider error. Inspect its message locally.');
 return {...d,kind,format,stream,normalized:!full,total,n,share,
  tokens:(n??'?')+' / '+(total??'?'),events:stream?events.length:null,
  state:failed?'Error':broken?'Malformed':complete?'Finished':'Partial'};
}
// Contracts contain structural expectations only. Never serialize the source response.
function contract(d,strict=true,max=null) {
 if(!d||d.title!=='Answer found'||d.path==='—')throw Error('Choose a successful response as your baseline.');
 if(max!==null&&(!Number.isSafeInteger(max)||max<1))throw Error('Use a positive whole number for the token limit.');
 return {version:1,requireAnswer:true,path:strict?d.path:null,maxOutputTokens:max};
}
function validate(rule){
 if(!rule||rule.version!==1||rule.requireAnswer!==true||
   Object.keys(rule).some(k=>!['version','requireAnswer','path','maxOutputTokens'].includes(k))||
   !(rule.path===null||typeof rule.path==='string'&&rule.path.length>0&&rule.path.length<=160)||
   !(rule.maxOutputTokens===null||Number.isSafeInteger(rule.maxOutputTokens)&&rule.maxOutputTokens>0))
  throw Error('Invalid v1 rules. Export a new rules file.');
}
function check(rule,d){
 validate(rule);
 const issues=[];
 if(d.title!=='Answer found')issues.push(d.title);
 if(rule.path!==null&&d.path!=='—'&&rule.path!==d.path)issues.push('Text path changed');
 if(rule.maxOutputTokens!==null){
  if(d.total==null)issues.push('Output count missing');
  else if(d.total>rule.maxOutputTokens)issues.push('Over budget by '+(d.total-rule.maxOutputTokens)+' tokens');
 }
 return {pass:issues.length===0,issues,path:d.path,format:d.format,total:d.total??null};
}
function cost(d,price,calls){
 if(d.total==null||!Number.isFinite(price)||price<0||!countToken(calls)||!calls)return null;
 const spend=d.total*price*calls/1e6;
 return Number.isFinite(spend)?spend:null;
}
function scenarios(){
 const answer='Four.';
 const chat=(content,extra={},finish_reason='stop',tokens=12)=>({
  choices:[{message:{role:'assistant',content,...extra},finish_reason}],
  usage:{completion_tokens:tokens}
 });
 const text={type:'text',text:answer};
 const output={type:'message',role:'assistant',content:[{type:'output_text',text:answer}]};
 const delta=content=>({choices:[{index:0,delta:{content},finish_reason:null}]});
 const stream=[delta('Fo'),delta('ur.')];
 return [
  ['Chat · plain',chat(answer)],
  ['Chat · text parts',chat([text])],
  ['SenseNova · reasoning',{...chat(answer,{reasoning:'Example'},'stop',52),model:'sensenova-6.8-flash-lite'}],
  ['DeepSeek · reasoning',{...chat(answer,{reasoning_content:'Example'}),model:'deepseek-reasoner'}],
  ['Responses · direct',{status:'completed',output:[output],usage:{output_tokens:12}}],
  ['Responses · shifted',{status:'completed',output:[{type:'reasoning',summary:[]},output],usage:{output_tokens:23}}],
  ['Claude · thinking',{type:'message',content:[{type:'thinking',thinking:'Example'},text],stop_reason:'end_turn',usage:{output_tokens:32}}],
  ['Gemini · thought',{candidates:[{content:{parts:[{thought:true,text:'Example'},{text:answer}]},finishReason:'STOP'}],usageMetadata:{thoughtsTokenCount:12,candidatesTokenCount:4}}],
  ['Stream · complete',[...stream,{choices:[{index:0,delta:{},finish_reason:'stop'}],usage:{completion_tokens:12}}]],
  ['Stream · interrupted',stream],
  ['Chat · truncated',chat('Fo',{},'length')],
  ['Chat · tool step',chat(null,{tool_calls:[{type:'function'}]},'tool_calls')],
  ['Chat · expensive',chat(answer,{},'stop',1200)]
 ];
}
function compare(before,after){
 const diff=(a,b,suffix='')=>a==null||b==null?'Unknown':(b>a?'+':'')+Number((b-a).toFixed(2))+suffix;
 return [['Diagnosis',before.title,after.title],['Format',before.format,after.format],
 ['Text path',before.path,after.path],['Output tokens',before.total??'?',after.total??'?',diff(before.total,after.total)],
 ['Reasoning tokens',before.n??'?',after.n??'?',diff(before.n,after.n)],
 ['Reasoning share',percent(before),percent(after),diff(before.share,after.share,' pp')]];
}
function percent(d){return d.share==null?'Unknown':Number(d.share.toFixed(2))+'%';}
export {parseInput,contract,check,cost,scenarios,compare};
