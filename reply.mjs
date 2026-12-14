#!/usr/bin/env node
import {readFileSync,statSync} from 'node:fs';
import {parseInput,contract,check,scenarios} from './core.mjs';

function read(path){
 if(!path||!statSync(path).isFile()||statSync(path).size>4000000)throw Error();
 return readFileSync(path,'utf8');
}
const [command,...args]=process.argv.slice(2);
const print=value=>console.log(JSON.stringify(value,null,2));
try{
 if(command==='learn'&&args.length===1){
  print(contract(parseInput(read(args[0]))));
 }else if(command==='check'&&args.length>=2){
  const rule=JSON.parse(read(args.shift()));
  const results=args.map((path,i)=>{
   let d;
   try{d=parseInput(read(path));}
   catch{return {number:i+1,pass:false,issues:['Unreadable or invalid response']};}
   return {number:i+1,...check(rule,d)};
  });
  print(results);
  if(results.some(r=>!r.pass))process.exitCode=1;
 }else if(command==='demo'){
  const samples=scenarios();
  const rule=contract(parseInput(JSON.stringify(samples[0][1])),true,100);
  print(samples.map(([name,value])=>({name,...check(rule,parseInput(JSON.stringify(value)))})));
 }else{
  console.error('Usage: node reply.mjs demo | learn GOOD.json | check RULES.json CAPTURE [CAPTURE ...]');
  process.exitCode=2;
 }
}catch{
 console.error('Check your rules, file paths and input format. Learning requires a complete visible answer.');
 process.exitCode=2;
}
