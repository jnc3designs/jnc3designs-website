import test from "node:test";
import assert from "node:assert/strict";
import {isEmptyRequest} from "../lib/business/empty-request.js";
const url="https://example.test/api/admin/recovery";
test("accepts absent body and deployed-runtime empty stream including zero-byte chunks",async()=>{
 assert.equal(await isEmptyRequest(new Request(url,{method:"POST"})),true);
 const body=new ReadableStream({start(c){c.enqueue(new Uint8Array(0));c.close();}});
 const request=new Request(url,{method:"POST",body,duplex:"half",headers:{"Content-Length":"0"}});
 assert.notEqual(request.body,null);
 assert.equal(await isEmptyRequest(request),true);
 assert.equal(await isEmptyRequest(new Request(url,{method:"POST",body:""})),true);
});
test("rejects uploads even without a content length or with misleading zero length",async()=>{
 for(const headers of [{},{"Content-Length":"0"},{"Content-Length":"4"}]){
  assert.equal(await isEmptyRequest(new Request(url,{method:"POST",body:"data",headers})),false);
 }
});
test("rejects invalid content length, stream errors and excessive empty chunks",async()=>{
 assert.equal(await isEmptyRequest(new Request(url,{method:"POST",headers:{"Content-Length":"garbage"}})),false);
 const broken=new ReadableStream({start(c){c.error(Error("broken"));}});
 assert.equal(await isEmptyRequest(new Request(url,{method:"POST",body:broken,duplex:"half"})),false);
 const empty=new ReadableStream({start(c){for(let i=0;i<20;i++)c.enqueue(new Uint8Array(0));c.close();}});
 assert.equal(await isEmptyRequest(new Request(url,{method:"POST",body:empty,duplex:"half"})),false);
});
