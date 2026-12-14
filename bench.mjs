import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import {performance} from 'node:perf_hooks';
import {parseInput,scenarios} from './core.mjs';

const path=process.argv[2];
const samples=scenarios().map(([,v])=>JSON.stringify(v));
function* demo(){for(let i=0;i<10000;i++)yield samples[i%samples.length];}
const stats={captures:0,invalid:0,knownOutputCounts:0,outputTokens:0,diagnoses:{}};
const start=performance.now();
try{
 const lines=path?createInterface({input:createReadStream(path),crlfDelay:Infinity}):demo();
 for await(const line of lines){
  if(!line.trim())continue;
  stats.captures++;
  try{
   const d=parseInput(line);
   stats.diagnoses[d.title]=(stats.diagnoses[d.title]||0)+1;
   if(d.total!=null){stats.knownOutputCounts++;stats.outputTokens+=d.total;}
  }catch{stats.invalid++;}
 }
 const elapsed=performance.now()-start;
 console.log(JSON.stringify({...stats,source:path?'local':'synthetic',elapsedMs:+elapsed.toFixed(2),
  capturesPerSecond:Math.round(stats.captures*1000/Math.max(elapsed,0.01))},null,2));
 if(stats.invalid||!stats.captures)process.exitCode=1;
}catch{console.error('Cannot read the capture file.');process.exitCode=2;}
