import test from "node:test";
import assert from "node:assert/strict";
import {checklistItems,checklistStorageKey,normalizeChecklist,reviewSummary} from "../lib/business/launch-checklist.js";
const timestamp="2026-12-31T19:00:00.000Z";
test("independent release checklist keys are versioned, deployment scoped and unavailable without an identifier",()=>{
 assert.notEqual(checklistStorageKey("Preview","dpl_abc"),checklistStorageKey("Preview","dpl_def"));
 assert.notEqual(checklistStorageKey("Preview","dpl_abc"),checklistStorageKey("Production","dpl_abc"));
 for(const env of ["Development","unknown"])assert.equal(checklistStorageKey(env,"dpl_abc"),null);
 assert.equal(checklistStorageKey("Preview",null),null);
 assert.equal(checklistStorageKey("Preview","bad/id"),null);
});
test("manual review accepts known check identifiers and valid timestamps only; never carries approval or private fields",()=>{
 const value={checks:{workspace:timestamp,mobile:"invalid",secret:timestamp},dataPlan:"clean",launchApproved:true,token:"secret"};
 assert.deepEqual(normalizeChecklist(value,"Preview"),{checks:{workspace:timestamp},dataPlan:"clean"});
 const report=reviewSummary(value,"Preview","dpl_abc");
 assert.equal(report.launchApproved,false);assert.equal(report.checks.length,checklistItems("Preview").length);
 assert.equal(report.checks.find(c=>c.id==="workspace").reviewedAt,timestamp);
 assert.equal(report.checks.find(c=>c.id==="mobile").reviewedAt,null);
 assert.ok(!JSON.stringify(report).includes("secret"));
 assert.notEqual(checklistItems("Preview").length,checklistItems("Production").length);
 assert.equal(reviewSummary({dataPlan:"migrate everything"},"Production","dpl_def").dataPlan,"undecided");
});
test("corrupt local state never confirms reviews",()=>{
 for(const data of [null,{},[],1,"bad",{checks:{workspace:1,mobile:true,usage:""}}])
  assert.deepEqual(normalizeChecklist(data,"Preview"),{checks:{},dataPlan:""});
});
