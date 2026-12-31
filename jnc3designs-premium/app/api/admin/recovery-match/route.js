import {auth} from "@clerk/nextjs/server";
import {NextResponse} from "next/server";
import {Redis} from "@upstash/redis";
import {BusinessError} from "../../../../lib/business/model";
import {authorizeRecovery,runMatchedBackupDrill} from "../../../../lib/business/recovery";
import {proofBody} from "../../../../lib/business/recovery-request";
import {readWorkspace} from "../../../../lib/business/store";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const reply=(body,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store, max-age=0","Vary":"Cookie"}});
export async function POST(request){
  try{
    const {userId}=await auth();
    authorizeRecovery(userId);
    if(request.headers.get("origin")!==new URL(request.url).origin)return reply({error:"Invalid request origin."},403);
    const proof=await proofBody(request);
    if(!proof)return reply({error:"Only a verified backup revision and checksum are accepted."},400);
    if(!process.env.KV_REST_API_URL||!process.env.KV_REST_API_TOKEN)return reply({error:"Preview storage is not configured."},503);
    const redis=new Redis({url:process.env.KV_REST_API_URL,token:process.env.KV_REST_API_TOKEN});
    return reply(await runMatchedBackupDrill({userId,redis,readWorkspace,proof}));
  }catch(error){
    if(error instanceof BusinessError)return reply({error:error.message},error.status);
    return reply({error:"Matched recovery rehearsal not confirmed. Any acquired temporary copy expires within 15 minutes of creation. No active business records were changed."},503);
  }
}
