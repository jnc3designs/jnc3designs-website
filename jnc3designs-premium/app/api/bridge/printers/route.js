import { timingSafeEqual } from "node:crypto";
import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { ownerTelemetryAccess, sanitizeSnapshot, BRIDGE_STATE_KEY } from "../../../../lib/bridgeTelemetry";
export const dynamic="force-dynamic";
export const runtime="nodejs";

function client() {
  if(!process.env.KV_REST_API_URL||!process.env.KV_REST_API_TOKEN)throw new Error("Storage unavailable");
  return new Redis({url:process.env.KV_REST_API_URL,token:process.env.KV_REST_API_TOKEN});
}
const PRINTER_STATE_KEY=BRIDGE_STATE_KEY;
const headers={"Cache-Control":"private, no-store, max-age=0","Vary":"Cookie"};
const reply=(body,status=200)=>NextResponse.json(body,{status,headers});

function isBridgeAuthorized(request) {
  const configuredKey = process.env.JNC_BRIDGE_API_KEY;
  const providedKey = request.headers.get("x-jnc-bridge-key");

  if(!configuredKey||!providedKey)return false;
  const expected=Buffer.from(configuredKey), supplied=Buffer.from(providedKey);
  return expected.length===supplied.length&&timingSafeEqual(expected,supplied);
}

export async function POST(request) {
  if(process.env.VERCEL_ENV!=="production")return reply({status:"read_only",message:"Preview Bridge endpoint is read-only."},403);
  if(!isBridgeAuthorized(request))return reply({status:"unauthorized",message:"Invalid or missing Bridge key."},401);
  try {
    const maxBytes=128*1024;
    if(Number(request.headers.get("content-length")||0)>maxBytes)return reply({status:"invalid_request",message:"Bridge request too large."},413);
    const reader=request.body?.getReader();
    if(!reader)return reply({status:"invalid_request",message:"Missing Bridge body."},400);
    let bytes=0, raw="";const decoder=new TextDecoder();
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>maxBytes){await reader.cancel();return reply({status:"invalid_request",message:"Bridge request too large."},413);}
      raw+=decoder.decode(value,{stream:true});
    }
    raw+=decoder.decode();
    let payload;try{payload=JSON.parse(raw);}catch{return reply({status:"invalid_request",message:"Invalid Bridge JSON."},400);}
    if(!payload||!Array.isArray(payload.printers)||payload.printers.length>100||payload.printers.some(p=>!p||typeof p.name!=="string"||!p.name.trim()))return reply({status:"invalid_request",message:"Expected up to 100 named printer records."},400);

    const state = {
      version: payload.version || "1.0",
      timestamp:
        payload.timestamp ||
        new Date().toISOString(),
      receivedAt: new Date().toISOString(),
      printers: payload.printers,
    };

    await client().set(PRINTER_STATE_KEY, state);

    return reply({status:"accepted",receivedAt:state.receivedAt,printerCount:state.printers.length},202);
  } catch {
    // Do not log printer job contents, authorization headers or storage exceptions.
    return reply({status:"error",message:"Unable to store Bridge printer state."},500);
  }
}

export async function GET() {
  try {
    const {userId}=await auth();
    const access=ownerTelemetryAccess(userId);
    if(access==="signed-out")return reply({status:"signed_out",message:"Sign in required."},401);
    if(access==="owner-not-configured")return reply({status:"owner_not_configured",message:"Configure JNC_OWNER_USER_ID for this environment to authorize read-only fleet telemetry.",accountId:userId},403);
    if(access!=="allowed")return reply({status:"forbidden",message:"Only the configured owner may read fleet telemetry."},403);
    const raw=await client().get(PRINTER_STATE_KEY);
    if(raw==null)return reply({status:"empty",message:"No Bridge snapshot has been received in this storage environment.",printers:[],receivedAt:null});
    const safe=sanitizeSnapshot(raw);
    if(!safe)return reply({status:"invalid",message:"Bridge snapshot format is invalid."},503);
    return reply({status:"snapshot",...safe});
  }catch{
    return reply({status:"unavailable",message:"Unable to read Bridge storage."},503);
  }
}
