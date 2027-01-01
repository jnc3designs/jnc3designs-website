import test from "node:test";
import assert from "node:assert/strict";
import {authorizeRestoreRequest,signBackup,restoreProduction,signedProductionExport,runProtectedRestoreDrill,RESTORE_CONFIRMATION} from "../lib/business/protected-restore.js";
import {protectionConfiguration} from "../lib/business/protection-config.js";
import {workspaceKey} from "../lib/business/scope.js";
import {recoveryFixture} from "../lib/business/recovery.js";
import {decodeWorkspace} from "../lib/business/decode.js";
import {createBackup} from "../lib/business/backup.js";
const env={VERCEL_ENV:"production",JNC_OWNER_USER_ID:"owner",NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:"pk_live_example",CLERK_SECRET_KEY:"sk_live_example",KV_REST_API_URL:"https://legacy.example.test",KV_REST_API_TOKEN:"example-old",JNC_BUSINESS_REDIS_URL:"https://business.example.test",JNC_BUSINESS_REDIS_TOKEN:"example-new",JNC_BACKUP_SIGNING_KEY:"01".repeat(32),JNC_ENABLE_PROTECTED_RESTORE:"true"};
const preview={...env,VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"forge"};
const scope=workspaceKey("owner",env);
const request=(origin="https://example.org",confirmation=RESTORE_CONFIRMATION)=>new Request("https://example.org/api/admin/protected-restore",{method:"POST",headers:{origin,"x-jnc-restore-confirmation":confirmation}});
const reader=async(k,r)=>decodeWorkspace(await r.get(k));
function store(initial=[]){
 const values=new Map(initial),calls=[];
 const redis={async set(k,v,o){calls.push(["set",k,o]);if(values.has(k))return null;values.set(k,JSON.parse(v));return "OK";},async get(k){calls.push(["get",k]);return structuredClone(values.get(k)??null);},async del(k){calls.push(["del",k]);return Number(values.delete(k));}};
 return {values,calls,redis};
}
const fixture=recoveryFixture();
const signed=()=>signBackup(fixture,"Production",scope,env.JNC_BACKUP_SIGNING_KEY);
const restore=async(redis,raw,options={})=>restoreProduction({userId:"owner",request:request(),env,redis,legacyRedis:{exists:async()=>0},readWorkspace:reader,raw,...options});
test("production restoration requires owner, live Clerk, valid key, explicit flag, locked writes and origin/consent",async()=>{
 for(const context of [preview,{...env,JNC_ENABLE_PROTECTED_RESTORE:"false"},{...env,JNC_ENABLE_PRODUCTION_WRITES:"true"},{...env,CLERK_SECRET_KEY:"sk_test_example"},{...env,JNC_BACKUP_SIGNING_KEY:"invalid"},{...env,KV_REST_API_TOKEN:""}]){
  assert.equal(protectionConfiguration(context).restoreEnabled,false);assert.throws(()=>authorizeRestoreRequest("owner",request(),context));
 }
 for(const user of [null,"other"])assert.throws(()=>authorizeRestoreRequest(user,request(),env));
 assert.throws(()=>authorizeRestoreRequest("owner",request("https://other.org"),env));
 assert.throws(()=>authorizeRestoreRequest("owner",request("https://example.org","yes"),env));
 assert.equal(authorizeRestoreRequest("owner",request(),env),scope);
 assert.equal(protectionConfiguration({...env,JNC_ENABLE_PRODUCTION_WRITES:"true"}).signedExportReady,true);
});
test("signed export is only available to production owner with an existing saved workspace",async()=>{
 const {redis,calls}=store([[scope,fixture]]);
 const file=await signedProductionExport({userId:"owner",env,redis});
 assert.equal(file.version,2);assert.equal(file.environment,"Production");assert.deepEqual(file.workspace,fixture);assert.deepEqual(calls,[["get",scope]]);
 assert.ok(!JSON.stringify(file).includes(scope));assert.ok(!JSON.stringify(file).includes(env.JNC_BACKUP_SIGNING_KEY));
 await assert.rejects(signedProductionExport({userId:"other",env,redis}));
 await assert.rejects(signedProductionExport({userId:"owner",env:preview,redis}));
 await assert.rejects(signedProductionExport({userId:"owner",env,redis:store().redis}),/No saved/);
});
test("signed restore is persistent and exact; never replaces any existing key",async()=>{
 const raw=JSON.stringify(await signed()),{redis,values,calls}=store();
 const result=await restore(redis,raw);
 assert.equal(result.status,"passed");assert.deepEqual(values.get(scope),fixture);
 assert.deepEqual(calls,[["set",scope,{nx:true}],["get",scope]]);
 for(const existing of [fixture,{revision:0},false,"bogus"]){
  const s=store([[scope,existing]]);
  await assert.rejects(restore(s.redis,raw),/already exists/);assert.deepEqual(s.values.get(scope),existing);assert.equal(s.calls.length,1);
 }
});
test("tampering, v1 and cross-scope or wrong environment backups fail before storage",async()=>{
 const original=await signed(),{redis,calls}=store();
 const bad=[{...original,signature:"00".repeat(32)},{...original,exportedAt:"2027-01-01T00:00:00Z"},{...original,workspace:{...fixture,revision:fixture.revision+1}},{...original,environment:"Preview"},await createBackup(fixture,"Production"),await signBackup(fixture,"Production","other-scope",env.JNC_BACKUP_SIGNING_KEY),await signBackup(fixture,"Production",scope,"02".repeat(32))];
 for(const file of bad)await assert.rejects(restore(redis,JSON.stringify(file)));
 assert.equal(calls.length,0);
});
test("race permits one create; uncertain readback never deletes persistent records",async()=>{
 const raw=JSON.stringify(await signed()),s=store();
 const results=await Promise.allSettled([restore(s.redis,raw),restore(s.redis,raw)]);
 assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
 assert.equal(results.filter(r=>r.status==="rejected").length,1);
 const t=store();await assert.rejects(restore(t.redis,raw,{readWorkspace:async()=>({...fixture,revision:999})}),/not confirmed/);
 assert.deepEqual(t.values.get(scope),fixture);assert.ok(t.calls.every(c=>c[0]!=="del"));
});
test("Preview synthetic drill tests overwrite and only cleans acquired temporary key",async()=>{
 const s=store([[scope,fixture],[workspaceKey("owner",preview),fixture]]),before=structuredClone(s.values);
 const result=await runProtectedRestoreDrill({userId:"owner",env:preview,redis:s.redis,readWorkspace:reader});
 assert.equal(result.overwriteProtection,"confirmed");assert.equal(result.cleanup,"confirmed");assert.deepEqual(s.values,before);
 assert.match(s.calls[0][1],/^jnc:protected-restore-drill:v1:/);assert.ok(s.calls.every(c=>c[1]===s.calls[0][1]));assert.deepEqual(s.calls[0][2],{nx:true,ex:900});
 const conflict=store();conflict.redis.set=async()=>null;await assert.rejects(runProtectedRestoreDrill({userId:"owner",env:preview,redis:conflict.redis,readWorkspace:reader}),/already exists/);assert.equal(conflict.calls.length,0);
});
test("uncertain production write and failed Preview cleanup never report a pass",async()=>{
 const raw=JSON.stringify(await signed()),s=store();
 s.redis.set=async(k,v)=>{s.values.set(k,JSON.parse(v));throw new Error("timeout");};
 await assert.rejects(restore(s.redis,raw),/may have been written/);assert.deepEqual(s.values.get(scope),fixture);
 const t=store();t.redis.del=async()=>0;
 await assert.rejects(runProtectedRestoreDrill({userId:"owner",env:preview,redis:t.redis,readWorkspace:reader}),/cleanup not confirmed/);
 assert.equal(t.calls[0][2].ex,900);
});
test("production restoration cannot use a missing or occupied legacy guard",async()=>{
 const {redis,calls}=store(),raw=JSON.stringify(await signed());
 for(const legacyRedis of [null,{exists:async()=>1},{exists:async()=>null}]){
  await assert.rejects(restore(redis,raw,{legacyRedis}));assert.equal(calls.length,0);
 }
});
