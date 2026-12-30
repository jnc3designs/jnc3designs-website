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

  return Boolean(
    configuredKey &&
      providedKey &&
      providedKey === configuredKey
  );
}

export async function POST(request) {
  if(process.env.VERCEL_ENV!=="production")return reply({status:"read_only",message:"Preview Bridge endpoint is read-only."},403);
  if (!isBridgeAuthorized(request)) {
    return NextResponse.json(
      {
        status: "unauthorized",
        message: "Invalid or missing Bridge key.",
      },
      {
        status: 401,
      }
    );
  }

  try {
    const payload = await request.json();

    if (
      !payload ||
      !Array.isArray(payload.printers)
    ) {
      return NextResponse.json(
        {
          status: "invalid_request",
          message:
            "Request body must contain a printers array.",
        },
        {
          status: 400,
        }
      );
    }

    const state = {
      version: payload.version || "1.0",
      timestamp:
        payload.timestamp ||
        new Date().toISOString(),
      receivedAt: new Date().toISOString(),
      printers: payload.printers,
    };

    await client().set(PRINTER_STATE_KEY, state);

    return NextResponse.json(
      {
        status: "accepted",
        receivedAt: state.receivedAt,
        printerCount: state.printers.length,
      },
      {
        status: 202,
      }
    );
  } catch (error) {
    console.error(
      "Unable to store Bridge printer state:",
      error
    );

    return NextResponse.json(
      {
        status: "error",
        message:
          "Unable to store Bridge printer state.",
      },
      {
        status: 500,
      }
    );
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
