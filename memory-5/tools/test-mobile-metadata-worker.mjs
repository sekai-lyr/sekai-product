import test from 'node:test';
import {Worker} from 'node:worker_threads';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('bundled metadata parser reads WAV in a background worker',async()=>{
 const vendor=await readFile(new URL('../src/main/resources/static/js/vendor/local-metadata.js',import.meta.url),'utf8');
 const bytes=Buffer.alloc(1644);bytes.write('RIFF');bytes.writeUInt32LE(bytes.length-8,4);bytes.write('WAVEfmt ',8);bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(1,22);bytes.writeUInt32LE(8000,24);bytes.writeUInt32LE(16000,28);bytes.writeUInt16LE(2,32);bytes.writeUInt16LE(16,34);bytes.write('data',36);bytes.writeUInt32LE(1600,40);
 const code="const {parentPort}=require('node:worker_threads');global.self=global;global.window=global;"+vendor+";parentPort.on('message',async file=>{try{const result=await global.sekaiParseLocalMetadata(file,{skipCovers:true});parentPort.postMessage({ok:true,format:result.format});}catch(error){parentPort.postMessage({error:error.message});}});";
 const worker=new Worker(code,{eval:true});
 try{
  const response=new Promise((resolve,reject)=>{worker.once('message',resolve);worker.once('error',reject);});
  worker.postMessage(new Blob([bytes],{type:'audio/wav'}));
  const result=await response;assert.equal(result.ok,true,result.error);assert.equal(result.format.sampleRate,8000);
 }finally{await worker.terminate();}
});
