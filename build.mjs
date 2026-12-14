// The standalone HTML is canonical. Ship the same parser to Node without eval.
import {readFileSync,writeFileSync} from 'node:fs';
const html=readFileSync(new URL('index.html',import.meta.url),'utf8');
const source=html.split('<script id="core">')[1].split('function makeTest(d)')[0];
if(!source.includes('function check(')||source.includes('</script>'))throw Error('Missing core boundaries');
const out='// Generated with node build.mjs from index.html.\n'+source+
 'export {parseInput,contract,check,cost,scenarios,compare,replay,snapshot,reduceCase,portable};\n';
const path=new URL('core.mjs',import.meta.url);
if(process.argv.includes('--check')){
 if(readFileSync(path,'utf8')!==out)throw Error('Run node build.mjs before committing');
}else writeFileSync(path,out);

const {portable}=await import('./core.mjs');
for(const [i,name] of ['replyspecimen.py','reader.mjs'].entries()){
 const target=new URL(name,import.meta.url);
 if(process.argv.includes('--check')){
  if(readFileSync(target,'utf8')!==portable()[i])throw Error('Run node build.mjs to regenerate '+name);
 }else writeFileSync(target,portable()[i]);
}
