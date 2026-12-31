import { randomUUID } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { applyBusinessAction, BusinessError } from "../../../../lib/business/model";
import {assertBusinessWritesEnabled} from "../../../../lib/business/readiness";
import { readWorkspace, writeWorkspace, workspaceKey } from "../../../../lib/business/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = {"Cache-Control":"private, no-store, max-age=0", "Vary":"Cookie"};
const reply = (body,status=200) => NextResponse.json(body,{status,headers});
const failure = (error) => {
  if (error instanceof BusinessError) return reply({error:error.message},error.status);
  // Never log business records, credentials or Redis response payloads.
  return reply({error:"Business storage is temporarily unavailable. No changes were confirmed."},503);
};
async function getKey() { const {userId}=await auth();return workspaceKey(userId); }
export async function GET() {
  try {return reply(await readWorkspace(await getKey()));}catch(error){return failure(error);}
}
export async function POST(request) {
  try {
    const key=await getKey();
    assertBusinessWritesEnabled();
    const origin=request.headers.get("origin");
    if (!origin || origin!==new URL(request.url).origin) return reply({error:"Invalid request origin."},403);
    const length=Number(request.headers.get("content-length")||0);
    if(length>32000)return reply({error:"Request too large."},413);
    const raw=await request.text();if(raw.length>32000)return reply({error:"Request too large."},413);
    let body;try{body=JSON.parse(raw);}catch{return reply({error:"Invalid JSON."},400);}
    if(!body||!Number.isSafeInteger(body.revision)||typeof body.action!=="string")return reply({error:"Invalid request."},400);
    const current=await readWorkspace(key);
    if(body.revision!==current.revision)return reply({error:"Records changed on another device. Refresh and try again."},409);
    const next=applyBusinessAction(current,body.action,body.value,{now:new Date().toISOString(),id:randomUUID});
    await writeWorkspace(key,current.revision,next);
    return reply(next);
  }catch(error){return failure(error);}
}
