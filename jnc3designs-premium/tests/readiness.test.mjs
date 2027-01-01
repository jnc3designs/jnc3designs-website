import test from "node:test";
import assert from "node:assert/strict";
import {businessWritesEnabled,assertBusinessWritesEnabled,inspectScopedReadiness,readinessConfiguration,clerkKeyMode} from "../lib/business/readiness.js";
import {estimateDailyOperations} from "../lib/business/usage.js";
import {workspaceKey} from "../lib/business/scope.js";
import {emptyWorkspace} from "../lib/business/model.js";
const preview={VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"branch",JNC_OWNER_USER_ID:"owner"};
const prod={VERCEL_ENV:"production",JNC_OWNER_USER_ID:"owner",NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:"pk_live_sample",CLERK_SECRET_KEY:"sk_live_sample",KV_REST_API_URL:"https://legacy.example.test",KV_REST_API_TOKEN:"sample-token",JNC_BUSINESS_REDIS_URL:"https://business.example.test",JNC_BUSINESS_REDIS_TOKEN:"sample-business-token",JNC_BACKUP_SIGNING_KEY:"ab".repeat(32)};
test("production writes default locked, explicit true only; preview and development remain editable",()=>{
 for(const flag of [undefined,"false","TRUE","1",""])assert.throws(()=>assertBusinessWritesEnabled({...prod,JNC_ENABLE_PRODUCTION_WRITES:flag}));
 assert.equal(businessWritesEnabled({...prod,JNC_ENABLE_PRODUCTION_WRITES:"true"}),true);
 assert.equal(businessWritesEnabled(preview),true);
 assert.equal(businessWritesEnabled({}),true);
 assert.throws(()=>assertBusinessWritesEnabled({VERCEL:"1"}));
 assert.throws(()=>workspaceKey("owner",{VERCEL:"1"}));
});
test("readiness reads only exact owner deployment scope; no key is returned",async()=>{
 const keys=[];const redis={get:async k=>{keys.push(k);return null;}};
 const report=await inspectScopedReadiness({userId:"owner",env:preview,redis});
 assert.deepEqual(keys,[workspaceKey("owner",preview)]);
 assert.equal(report.workspace.exists,false);assert.equal(report.workspace.records,0);
 assert.equal(report.workspace.integrity,true);assert.ok(!JSON.stringify(report).includes(keys[0]));
 const existing=await inspectScopedReadiness({userId:"owner",env:prod,redis:{get:async k=>{assert.equal(k,workspaceKey("owner",prod));return {...emptyWorkspace(),revision:3};}}});
 assert.equal(existing.workspace.exists,true);assert.equal(existing.workspace.revision,3);assert.equal(existing.configuration.writesEnabled,false);
});
test("unauthorized readiness fails before storage; failed storage does not become empty",async()=>{
 let calls=0;const redis={get:async()=>{calls++;throw Error("Unavailable");}};
 await assert.rejects(inspectScopedReadiness({userId:"other",env:preview,redis}));assert.equal(calls,0);
 await assert.rejects(inspectScopedReadiness({userId:"owner",env:preview,redis}),/Unavailable/);
});
test("configuration never exposes values; usage estimate distinguishes requests from client calls",()=>{
 const config=readinessConfiguration({...prod,KV_REST_API_URL:"https://secret-url.example.test",KV_REST_API_TOKEN:"secret-token",JNC_BRIDGE_API_KEY:"secret-key"});
 assert.equal(config.bridgePublisher,true);assert.equal(config.storage,true);assert.ok(!JSON.stringify(config).includes("secret"));
 assert.deepEqual(estimateDailyOperations({bridgeHours:24,watchHours:4,watchTabs:1,workspaceReads:25,mutations:20}),{bridge:1440,watch:240,reads:25,writes:20,requests:1725,redisCalls:1745});
 assert.equal(estimateDailyOperations({bridgeHours:999,watchHours:-2,watchTabs:1,workspaceReads:"bad",mutations:0}).requests,1440);
});

test("production activation requires live-mode key prefixes and returns no credentials",()=> {
 const flag={VERCEL_ENV:"production",JNC_ENABLE_PRODUCTION_WRITES:"true"};
 assert.equal(businessWritesEnabled(flag),false);
 assert.equal(businessWritesEnabled({...flag,NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:"pk_test_sample",CLERK_SECRET_KEY:"sk_test_sample"}),false);
 assert.equal(businessWritesEnabled({...flag,NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:"pk_live_sample",CLERK_SECRET_KEY:"sk_test_sample"}),false);
 assert.equal(clerkKeyMode({...flag,NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:"pk_test_sample",CLERK_SECRET_KEY:"sk_test_sample"}),"Development");
 assert.equal(clerkKeyMode(prod),"Production");
 assert.equal(businessWritesEnabled({...prod,...flag}),true);
 assert.ok(!JSON.stringify(readinessConfiguration(prod)).includes("sample"));
});

test("production activation requires configured restore capability and both requested flags fail closed",async()=>{
 const {protectionConfiguration}=await import("../lib/business/protection-config.js");
 const active={...prod,JNC_ENABLE_PRODUCTION_WRITES:"true"};
 for(const missing of ["JNC_OWNER_USER_ID","KV_REST_API_URL","KV_REST_API_TOKEN","JNC_BUSINESS_REDIS_URL","JNC_BUSINESS_REDIS_TOKEN","JNC_BACKUP_SIGNING_KEY"])assert.equal(businessWritesEnabled({...active,[missing]:""}),false);
 assert.equal(businessWritesEnabled({...active,JNC_BACKUP_SIGNING_KEY:"bad"}),false);
 assert.equal(businessWritesEnabled(active),true);
 const conflict={...active,JNC_ENABLE_PROTECTED_RESTORE:"true"};
 assert.equal(businessWritesEnabled(conflict),false);assert.equal(protectionConfiguration(conflict).restoreEnabled,false);
 const recover={...conflict,JNC_ENABLE_PRODUCTION_WRITES:"false"};
 assert.equal(businessWritesEnabled(recover),false);assert.equal(protectionConfiguration(recover).restoreEnabled,true);
 assert.doesNotMatch(JSON.stringify(readinessConfiguration(active)),/abababababab|sample-url|sample-token/);
});
