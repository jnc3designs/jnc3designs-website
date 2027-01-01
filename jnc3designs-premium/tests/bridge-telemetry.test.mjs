import test from "node:test";
import assert from "node:assert/strict";
import {sanitizeSnapshot,mappedFleet,combinedHealth,ownerTelemetryAccess} from "../lib/bridgeTelemetry.js";
import {applyBusinessAction,emptyWorkspace} from "../lib/business/model.js";
const now=Date.parse("2026-12-30T00:00:00Z");
const ts=(seconds=0)=>new Date(now-seconds*1000).toISOString();
const sample=(name,extra={})=>({name,state:"RUNNING",job:"Test plate",lastSeen:ts(30),progress:45,remainingMinutes:60,nozzleTemperature:220,bedTemperature:60,currentLayer:10,totalLayers:30,...extra});
const snapshot=(printers,receivedAt=ts(20))=>sanitizeSnapshot({version:"1.0",receivedAt,timestamp:ts(30),printers});
let id=0;const apply=(s,a,v)=>applyBusinessAction(s,a,v,{now:ts(),id:()=>String(++id)});
test("owner gate rejects signed-out, unspecified and other accounts",()=>{
  assert.equal(ownerTelemetryAccess(null,{JNC_OWNER_USER_ID:"owner"}),"signed-out");
  assert.equal(ownerTelemetryAccess("owner",{}),"owner-not-configured");
  assert.equal(ownerTelemetryAccess("other",{JNC_OWNER_USER_ID:"owner"}),"forbidden");
  assert.equal(ownerTelemetryAccess("owner",{JNC_OWNER_USER_ID:"owner"}),"allowed");
});
test("allowlist strips private connector fields and invalid values",()=>{
  const s=sanitizeSnapshot({receivedAt:ts(),printers:[null,{...sample("A"),serial:"secret",ip:"secret",accessCode:"secret",progress:999,remainingMinutes:-1,nozzleTemperature:"bad",job:{file:"secret"},lastSeen:"invalid"}]});
  assert.equal(s.printers.length,1);assert.equal(s.printers[0].progress,null);assert.equal(s.printers[0].remainingMinutes,null);
  assert.equal(s.printers[0].lastSeen,null);assert.equal(s.printers[0].job,"");assert.equal(s.printers[0].serial,undefined);assert.equal(s.printers[0].ip,undefined);
  assert.equal(sanitizeSnapshot({printers:"bad"}),null);
});
test("freshness requires both cloud receipt and actual printer reading; estimate anchored to lastSeen",()=>{
  assert.equal(combinedHealth(ts(30),ts(30),now),"live");
  assert.equal(combinedHealth(ts(30),ts(150),now),"stale");
  assert.equal(combinedHealth(ts(300),ts(10),now),"offline");
  assert.equal(combinedHealth(ts(0),null,now),"offline");
  assert.equal(combinedHealth(ts(-60),ts(0),now),"offline");
  let s=apply(emptyWorkspace(),"bridge.map",{slotId:"slot-1",bridgeName:"A"});
  const f=mappedFleet(s,snapshot([sample("A")]),now);
  assert.equal(f.fresh,1);assert.equal(f.printing,1);
  assert.equal(f.fleet[0].finishAt,new Date(now-30000+3600000).toISOString());
  assert.equal(mappedFleet(s,snapshot([sample("A")],ts(300)),now).fresh,0);
  assert.equal(mappedFleet(s,snapshot([sample("A")]),now,false).fleet[0].finishAt,null);
});
test("explicit mapping preserves existing workspace, six names, rejects duplicate and ambiguous reports",()=>{
  let s=emptyWorkspace();delete s.bridgeMappings;
  s=apply(s,"planner.rename",{id:"slot-6",name:"Sixth printer"});
  const reports=snapshot([sample("Bambu P1S"),sample("Sixth-A")]);
  assert.equal(mappedFleet(s,reports,now).fresh,0);
  s=apply(s,"bridge.map",{slotId:"slot-1",bridgeName:"Bambu P1S"});
  s=apply(s,"bridge.map",{slotId:"slot-6",bridgeName:"Sixth-A"});
  assert.throws(()=>apply(s,"bridge.map",{slotId:"slot-2",bridgeName:"  sixth-a  "}),/already assigned/);
  const f=mappedFleet(s,reports,now);assert.equal(f.fleet.length,6);assert.equal(f.fresh,2);assert.equal(f.fleet[5].name,"Sixth printer");
  const ambiguous=mappedFleet(s,snapshot([sample("Bambu P1S"),sample("bambu p1s")]),now);
  assert.equal(ambiguous.fresh,0);assert.equal(ambiguous.fleet[0].ambiguous,true);
  s=apply(s,"bridge.map",{slotId:"slot-1",bridgeName:""});assert.equal(s.bridgeMappings.length,1);
});
test("stale, ready and unknown reports never fabricate estimated completion",()=>{
  let s=apply(emptyWorkspace(),"bridge.map",{slotId:"slot-1",bridgeName:"A"});
  for(const reading of [sample("A",{state:"IDLE"}),sample("A",{state:"unknown"}),sample("A",{lastSeen:ts(150)}),sample("A",{remainingMinutes:0})]){
    assert.equal(mappedFleet(s,snapshot([reading]),now).fleet[0].finishAt,null);
  }
});
