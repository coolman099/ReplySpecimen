// The standalone HTML is canonical. Ship the same parser to Node without eval.
import {readFileSync,writeFileSync} from 'node:fs';
const html=readFileSync(new URL('index.html',import.meta.url),'utf8');
const source=html.split('<script id="core">')[1].split('function fixes(d)')[0];
if(!source.includes('function check(')||source.includes('</script>'))throw Error('Missing core boundaries');
const out='// Generated with node build.mjs from index.html.\n'+source+
 'export {parseInput,contract,check,cost,scenarios,compare};\n';
const path=new URL('core.mjs',import.meta.url);
if(process.argv.includes('--check')){
 if(readFileSync(path,'utf8')!==out)throw Error('Run node build.mjs before committing');
}else writeFileSync(path,out);
