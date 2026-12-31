import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const file=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("public and admin are distinct root documents; public Ads tag is not in admin root",()=>{
 assert.equal(existsSync(new URL("../app/layout.js",import.meta.url)),false);
 const publicLayout=file("app/(public)/layout.js"),adminLayout=file("app/admin/layout.js");
 for(const layout of [publicLayout,adminLayout]){assert.match(layout,/<html lang="en">/);assert.match(layout,/<body>/);assert.match(layout,/<ClerkProvider>/);}
 assert.match(publicLayout,/googletagmanager\.com\/gtag/);
 assert.doesNotMatch(adminLayout,/gtag|googletagmanager|AW-17972991441/);
});
test("private paths have no-store, no-referrer and noindex headers; public pages do not inherit the rules",async()=>{
 const {default:config}=await import("../next.config.js");
 const headers=await config.headers();
 assert.deepEqual(headers.map(h=>h.source),["/admin/:path*","/api/admin/:path*","/api/bridge/:path*"]);
 for(const h of headers){
  const pairs=Object.fromEntries(h.headers.map(x=>[x.key,x.value]));
  assert.match(pairs["Cache-Control"],/private.*no-store/);
  assert.equal(pairs["Referrer-Policy"],"no-referrer");
  assert.match(pairs["X-Robots-Tag"],/noindex/);
 }
});
