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
