import test from "node:test";
import assert from "node:assert/strict";
import {emptyWorkspace,applyBusinessAction} from "../lib/business/model.js";
import {inspectWorkspace,createBackup,verifyBackup} from "../lib/business/backup.js";
test("backup round trip includes every collection; corruption fails verification",async()=>{
 let i=0;const deps={id:()=>String(++i),now:"2026-12-30T00:00:00Z"};
 const data=applyBusinessAction(emptyWorkspace(),"customer.create",{name:"Test only"},deps);
 const backup=await createBackup(data,"Preview");
 const verified=await verifyBackup(JSON.stringify(backup));
 assert.deepEqual(verified.errors,[]);assert.equal(verified.counts.customers,1);assert.equal(verified.revision,1);
 backup.workspace.customers[0].name="Edited";assert.match((await verifyBackup(JSON.stringify(backup))).errors.join(),/Checksum/);
});
test("backup rejects invalid files, revisions, duplicate records, broken references and overpayments",async()=>{
 const data=emptyWorkspace();
 data.customers=[{id:"a"},{id:"a"}];data.orders=[{id:"o",customerId:"missing",totalCents:100,payments:[{amountCents:101}]}];
 assert.match(inspectWorkspace(data).errors.join(),/duplicate/);
 assert.match(inspectWorkspace(data).errors.join(),/references/);
 assert.match(inspectWorkspace(data).errors.join(),/payment/);
 await assert.rejects(createBackup(data,"Preview"));
 await assert.rejects(verifyBackup("{}"),/Unsupported/);
 await assert.rejects(verifyBackup("bad"),/JSON/);
});
