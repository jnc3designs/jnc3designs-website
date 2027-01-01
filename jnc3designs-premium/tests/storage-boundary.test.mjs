import test from "node:test";
import assert from "node:assert/strict";
import {businessStorageStatus,businessStorageCredentials,inspectLegacyWorkspace,assertLegacyWorkspaceAbsent} from "../lib/business/storage-config.js";
import {inspectScopedReadiness} from "../lib/business/readiness.js";
import {workspaceKey} from "../lib/business/scope.js";
import {estimateDailyOperations} from "../lib/business/usage.js";
const env={VERCEL_ENV:"production",JNC_OWNER_USER_ID:"owner",KV_REST_API_URL:"https://legacy.example.test",KV_REST_API_TOKEN:"old",JNC_BUSINESS_REDIS_URL:"https://business.example.test",JNC_BUSINESS_REDIS_TOKEN:"new"};
const key=workspaceKey("owner",env);
test("production has no fallback to shared/legacy Redis; preview ignores dedicated credentials",()=>{
 assert.deepEqual(businessStorageCredentials(env),{url:env.JNC_BUSINESS_REDIS_URL,token:"new"});
 assert.deepEqual(businessStorageCredentials({...env,VERCEL_ENV:"preview"}),{url:env.KV_REST_API_URL,token:"old"});
 for(const bad of [{JNC_BUSINESS_REDIS_URL:""},{JNC_BUSINESS_REDIS_TOKEN:""},{JNC_BUSINESS_REDIS_URL:"https://LEGACY.example.test/"},{JNC_BUSINESS_REDIS_URL:"https://legacy.example.test./"},{JNC_BUSINESS_REDIS_TOKEN:"old"},{KV_REST_API_TOKEN:""},{JNC_BUSINESS_REDIS_URL:"http://business.example.test"},{JNC_BUSINESS_REDIS_URL:"https://business.example.test/path"}]){
  assert.equal(businessStorageStatus({...env,...bad}).configured,false);assert.throws(()=>businessStorageCredentials({...env,...bad}));
 }
});
test("legacy check reads existence only and blocks existing or uncertain data",async()=>{
 const calls=[];assert.equal(await inspectLegacyWorkspace(key,{exists:async k=>{calls.push(k);return 0;}}),"absent");assert.deepEqual(calls,[key]);
 await assert.rejects(assertLegacyWorkspaceAbsent(key,{exists:async()=>1}),/existing workspace key/);
 await assert.rejects(assertLegacyWorkspaceAbsent(key,{exists:async()=>null}),/verification unavailable/);
 await assert.rejects(assertLegacyWorkspaceAbsent(key,{exists:async()=>{throw Error("unavailable");}}),/unavailable/);
});
test("production readiness distinguishes missing new key and legacy collision; preview never checks legacy",async()=>{
 const target={get:async k=>{assert.equal(k,key);return null;}},old={exists:async k=>{assert.equal(k,key);return 1;}};
 const result=await inspectScopedReadiness({userId:"owner",env,redis:target,legacyRedis:old});assert.equal(result.workspace.exists,false);assert.equal(result.legacyWorkspace,"existing");
 assert.ok(!JSON.stringify(result).includes("example.test"));
 const p=await inspectScopedReadiness({userId:"owner",env:{...env,VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"branch"},redis:{get:async()=>null},legacyRedis:{exists:async()=>{throw Error("must not access");}}});assert.equal(p.legacyWorkspace,null);
});
test("production usage estimate includes one legacy existence check per edit",()=>{
 const x=estimateDailyOperations({bridgeHours:0,watchHours:0,watchTabs:0,workspaceReads:2,mutations:3,production:true});assert.equal(x.requests,5);assert.equal(x.redisCalls,11);
});
