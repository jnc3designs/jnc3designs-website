import test from "node:test";
import assert from "node:assert/strict";
import {authorizeRecovery,recoveryFixture,runRecoveryDrill,DRILL_TTL_SECONDS} from "../lib/business/recovery.js";
import {decodeWorkspace} from "../lib/business/decode.js";
import {inspectWorkspace,collections} from "../lib/business/backup.js";
const env={VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"forge-125-command-center",JNC_OWNER_USER_ID:"owner"};
function fakeRedis({corrupt=false,collision=false,cleanupFails=false}={}){
 const values=new Map([["jnc:business:v1:production:owner",{revision:99}],["jnc:business:v1:preview:forge-125-command-center:owner",{revision:33}]]);
 const calls=[];
 const redis={
   async set(key,value,options){calls.push(["set",key,options]);if(collision)return null;if(values.has(key))return null;values.set(key,JSON.parse(value));return "OK";},
   async get(key){calls.push(["get",key]);const value=values.get(key);if(corrupt&&key.startsWith("jnc:recovery-drill:")&&value)return {...value,revision:999};return structuredClone(value??null);},
   async del(key){calls.push(["del",key]);if(cleanupFails)throw Error("Storage unavailable");return Number(values.delete(key));}
 };
 return {redis,values,calls};
}
const readWorkspace=async(key,redis)=>decodeWorkspace(await redis.get(key));
const run=redis=>runRecoveryDrill({userId:"owner",env,redis,readWorkspace});
test("synthetic fixture exercises every collection and validates",()=>{
 const state=recoveryFixture();let result=inspectWorkspace(state);
 assert.deepEqual(result.errors,[]);
 for(const key of collections)assert.ok(result.counts[key]>0,key+" must contain a representative record");
});
test("preview owner only: production, missing owner or branch, signed out and non-owner fail closed",async()=>{
 for(const [userId,context] of [[null,env],["other",env],["owner",{...env,JNC_OWNER_USER_ID:""}],["owner",{...env,VERCEL_GIT_COMMIT_REF:""}],["owner",{...env,VERCEL_ENV:"production"}],["owner",{}]]){
   const {redis,calls}=fakeRedis();
   await assert.rejects(runRecoveryDrill({userId,env:context,redis,readWorkspace}));
   assert.equal(calls.length,0);
 }
 authorizeRecovery("owner",env);
});
test("restore reads exact synthetic backup and cleans only isolated key, with NX and expiry",async()=>{
 const {redis,values,calls}=fakeRedis();const before=structuredClone(values);
 const result=await run(redis);
 assert.equal(result.status,"passed");assert.equal(result.cleanup,"confirmed");assert.equal(result.collections,collections.length);
 assert.deepEqual(values,before);assert.equal(calls.length,4);assert.deepEqual(calls[0][2],{nx:true,ex:DRILL_TTL_SECONDS});
 assert.match(calls[0][1],/^jnc:recovery-drill:v1:/);assert.ok(calls.every(c=>c[1]===calls[0][1]));
});
test("mismatched restore fails and cleanup still runs",async()=>{
 const {redis,values,calls}=fakeRedis({corrupt:true});const before=structuredClone(values);
 await assert.rejects(run(redis),/mismatch/);assert.deepEqual(values,before);assert.ok(calls.some(c=>c[0]==="del"));
});
test("failed acquisition never reads or deletes an existing key; failed cleanup cannot report success",async()=>{
 const a=fakeRedis({collision:true});await assert.rejects(run(a.redis),/not acquired/);assert.equal(a.calls.length,1);
 const b=fakeRedis({cleanupFails:true});await assert.rejects(run(b.redis),/Storage unavailable/);assert.equal(b.calls[0][2].ex,900);
});

import {runMatchedBackupDrill,validRecoveryProof} from "../lib/business/recovery.js";
import {createBackup} from "../lib/business/backup.js";
import {assessBackupRecovery} from "../lib/business/recovery-proof.js";
import {proofBody} from "../lib/business/recovery-request.js";
import {workspaceKey} from "../lib/business/scope.js";
const currentKey=workspaceKey("owner",env);
async function matchedFixture(){
 const fake=fakeRedis();
 const state=recoveryFixture();state.revision=33;
 fake.values.set(currentKey,state);
 const backup=await createBackup(state,"Preview");
 const proof={revision:backup.workspace.revision,sha256:backup.sha256};
 return {...fake,state,backup,proof};
}
test("local recovery assessment matches exact backup and never sends records",async()=>{
 const {state,backup,proof}=await matchedFixture();
 const report=await assessBackupRecovery(JSON.stringify(backup),state,"Preview");
 assert.deepEqual(report.proof,proof);assert.equal(report.readerPassed,true);assert.equal(report.match,true);
 assert.ok(!JSON.stringify(report).includes("SYNTHETIC RECOVERY TEST"));
 const stale=await assessBackupRecovery(JSON.stringify(backup),{...state,revision:34},"Preview");
 assert.equal(stale.readerPassed,true);assert.equal(stale.match,false);assert.equal(stale.proof,null);
 const prod=await assessBackupRecovery(JSON.stringify(backup),state,"Production");
 assert.equal(prod.proof,null);
 backup.workspace.customers[0].name="Tampered";assert.ok((await assessBackupRecovery(JSON.stringify(backup),state,"Preview")).errors.length);
});
test("matching actual saved workspace rehearses exact copy and preserves all current and production keys",async()=>{
 const {redis,values,calls,proof}=await matchedFixture(),before=structuredClone(values);
 const result=await runMatchedBackupDrill({userId:"owner",env,redis,readWorkspace,proof});
 assert.equal(result.kind,"matched");assert.equal(result.revision,33);assert.equal(result.cleanup,"confirmed");
 assert.deepEqual(values,before);
 assert.deepEqual(calls[0],["get",currentKey]);
 assert.equal(calls.length,5);assert.match(calls[1][1],/^jnc:recovery-drill:v1:/);
 assert.deepEqual(calls[1][2],{nx:true,ex:900});assert.ok(calls.slice(1).every(c=>c[1]===calls[1][1]));
});
test("stale checksum, missing workspace and wrong revision never create a temporary copy",async()=>{
 for(const variant of ["checksum","revision","missing"]){
   const {redis,values,calls,proof}=await matchedFixture();
   if(variant==="checksum")proof.sha256="0".repeat(64);
   if(variant==="revision")proof.revision--;
   if(variant==="missing")values.delete(currentKey);
   const before=structuredClone(values);
   await assert.rejects(runMatchedBackupDrill({userId:"owner",env,redis,readWorkspace,proof}),/No saved workspace|does not match/);
   assert.deepEqual(values,before);assert.deepEqual(calls,[["get",currentKey]]);
 }
});
test("matched rehearsal rejects unauthorized and caller-provided records before touching Redis",async()=>{
 const {redis,calls,proof}=await matchedFixture();
 for(const opts of [{userId:null,env,proof},{userId:"other",env,proof},{userId:"owner",env:{...env,VERCEL_ENV:"production"},proof},{userId:"owner",env,proof:{...proof,workspace:{}}}]){
  await assert.rejects(runMatchedBackupDrill({...opts,redis,readWorkspace}));
 }
 assert.equal(calls.length,0);
 assert.equal(validRecoveryProof({...proof,key:"production"}),false);
});
test("matched proof request accepts only bounded exact metadata, including streamed bodies",async()=>{
 const {proof}=await matchedFixture();
 const req=body=>new Request("https://example.test",{method:"POST",body});
 assert.deepEqual(await proofBody(req(JSON.stringify(proof))),proof);
 for(const raw of ["", "{}", "bad", JSON.stringify({...proof,workspace:{}}), " ".repeat(257)])assert.equal(await proofBody(req(raw)),null);
 const streamed=new Request("https://example.test",{method:"POST",duplex:"half",body:new ReadableStream({start(c){c.enqueue(new Uint8Array(257));c.close();}})});
 assert.equal(await proofBody(streamed),null);
});

import {runIndependentBackupDrill} from "../lib/business/recovery.js";
import {validateIndependentBackup} from "../lib/business/independent-backup.js";
import {readBackupBody} from "../lib/business/backup-body.js";
import {MAX_BACKUP_BYTES} from "../lib/business/backup.js";
import {emptyWorkspace} from "../lib/business/model.js";
const independent=({raw,redis,userId="owner",context=env})=>runIndependentBackupDrill({userId,env:context,redis,readWorkspace,raw});
test("independent file rehearsal works when active workspace is missing and never consults a source key",async()=>{
 const {redis,values,calls,backup}=await matchedFixture();
 values.delete(currentKey);
 const before=structuredClone(values);
 const result=await independent({raw:JSON.stringify(backup),redis});
 assert.equal(result.kind,"independent");assert.equal(result.source,"downloaded_file");assert.equal(result.sourceWorkspaceRead,false);
 assert.equal(result.revision,33);assert.equal(result.collections,15);assert.equal(result.cleanup,"confirmed");
 assert.deepEqual(result.counts,inspectWorkspace(backup.workspace).counts);
 assert.equal(result.records,Object.values(result.counts).reduce((a,b)=>a+b,0));
 assert.equal(calls.length,4);assert.match(calls[0][1],/^jnc:recovery-drill:v1:/);
 assert.deepEqual(calls[0][2],{nx:true,ex:900});
 assert.ok(calls.every(c=>c[1]===calls[0][1]));
 assert.deepEqual(values,before);
 assert.ok(!JSON.stringify(result).includes("SYNTHETIC RECOVERY TEST"));
 assert.ok(!JSON.stringify(result).includes(calls[0][1]));
});
test("independent rehearsal restores an older export while current workspace is newer or damaged",async()=>{
 for(const current of [{...recoveryFixture(),revision:90},{revision:"damaged"}]){
   const {redis,values,calls,backup}=await matchedFixture();
   values.set(currentKey,current);
   values.set("jnc:bridge:printers",{printers:[]});
   const before=structuredClone(values);
   const result=await independent({raw:JSON.stringify(backup),redis});
   assert.equal(result.revision,33);assert.equal(result.status,"passed");assert.deepEqual(values,before);
   assert.ok(calls.every(c=>c[1]!==currentKey&&c[1]!=="jnc:bridge:printers"));
 }
});
test("independent rehearsal rejects non-owner, signed-out, production and missing scopes before Redis",async()=>{
 const {redis,calls,backup}=await matchedFixture();
 for(const [userId,context] of [[null,env],["other",env],["owner",{...env,VERCEL_ENV:"production"}],["owner",{...env,JNC_OWNER_USER_ID:""}],["owner",{...env,VERCEL_GIT_COMMIT_REF:""}]]){
   await assert.rejects(independent({raw:JSON.stringify(backup),redis,userId,context}));
 }
 assert.equal(calls.length,0);
});
test("independent file validation rejects malformed, tampered, production-labeled and unknown fields",async()=>{
 const {redis,calls,backup}=await matchedFixture();
 const tampered=structuredClone(backup);tampered.workspace.customers[0].name="Changed";
 const broken=structuredClone(backup);broken.workspace.customers=[];
 const extra=structuredClone(backup);extra.workspace.targetKey=currentKey;
 const malformed=[null,"", "{}", "{", JSON.stringify({...backup,environment:"Production"}), JSON.stringify(tampered),JSON.stringify(broken),JSON.stringify(extra),JSON.stringify({...backup,exportedAt:"invalid"}),JSON.stringify({...backup,targetKey:currentKey})];
 for(const raw of malformed)await assert.rejects(independent({raw,redis}));
 assert.equal(calls.length,0);
 const valid=await validateIndependentBackup(JSON.stringify(backup));assert.equal(valid.summary.revision,33);
});
test("independent rehearsal fails closed on collision, changed readback or cleanup failure including empty backup missing",async()=>{
 const backup=await createBackup(recoveryFixture(),"Preview"),raw=JSON.stringify(backup);
 for(const [options,pattern] of [[{collision:true},/not acquired/],[{corrupt:true},/mismatch/],[{cleanupFails:true},/Storage unavailable/]]){
   const {redis,values,calls}=fakeRedis(options),before=structuredClone(values);
   await assert.rejects(independent({raw,redis}),pattern);
   assert.equal(calls[0][2].ex,900);assert.equal(calls[0][2].nx,true);
   assert.ok(calls.every(c=>c[1]===calls[0][1]));
   if(options.collision)assert.equal(calls.length,1);
   if(!options.cleanupFails)assert.deepEqual(values,before);
 }
 const {redis,values,calls}=fakeRedis(),get=redis.get;
 redis.get=async key=>key.startsWith("jnc:recovery-drill:")&&values.has(key)?null:get(key);
 await assert.rejects(independent({raw:JSON.stringify(await createBackup(emptyWorkspace(),"Preview")),redis}),/data unavailable/);
 assert.ok(calls.some(c=>c[0]==="del"));
});
test("file upload body rejects wrong content type, oversize declarations or streams, malformed UTF-8 and incomplete bodies",async()=>{
 const raw=JSON.stringify(await createBackup(recoveryFixture(),"Preview"));
 const request=(body,headers={})=>new Request("https://example.test",{method:"POST",headers:{"content-type":"application/json",...headers},body});
 assert.equal(await readBackupBody(request(raw)),raw);
 await assert.rejects(readBackupBody(request(raw,{"content-type":"text/plain"})),/Expected/);
 await assert.rejects(readBackupBody(request(raw,{"content-length":String(MAX_BACKUP_BYTES+1)})),/size/);
 await assert.rejects(readBackupBody(request(raw,{"content-length":"1"})),/incomplete/);
 await assert.rejects(readBackupBody(request("")),/empty/);
 await assert.rejects(readBackupBody(request(new Uint8Array([255]))),/UTF-8/);
 const stream=new Request("https://example.test",{method:"POST",duplex:"half",headers:{"content-type":"application/json"},body:new ReadableStream({start(c){c.enqueue(new Uint8Array(MAX_BACKUP_BYTES+1));c.close();}})});
 await assert.rejects(readBackupBody(stream),/size/);
});

import {authorizeFileRecoveryRequest} from "../lib/business/recovery.js";
test("file recovery request requires exact same origin, explicit consent and owner authorization",()=>{
 const req=headers=>new Request("https://example.test/api/admin/recovery-file",{method:"POST",headers});
 const valid={origin:"https://example.test","x-jnc-recovery-consent":"preview-test-only"};
 assert.doesNotThrow(()=>authorizeFileRecoveryRequest("owner",req(valid),env));
 for(const headers of [{},{...valid,origin:"https://untrusted.test"},{origin:valid.origin},{...valid,"x-jnc-recovery-consent":"yes"}])assert.throws(()=>authorizeFileRecoveryRequest("owner",req(headers),env));
 for(const user of [null,"other"])assert.throws(()=>authorizeFileRecoveryRequest(user,req(valid),env));
 assert.throws(()=>authorizeFileRecoveryRequest("owner",req(valid),{...env,VERCEL_ENV:"production"}));
});
