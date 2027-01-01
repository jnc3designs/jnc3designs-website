import {auth} from "@clerk/nextjs/server";
import {NextResponse} from "next/server";
import {Redis} from "@upstash/redis";
import {BusinessError} from "../../../../lib/business/model";
import {authorizeFileRecoveryRequest,runIndependentBackupDrill} from "../../../../lib/business/recovery";
import {readBackupBody} from "../../../../lib/business/backup-body";
import {readWorkspace} from "../../../../lib/business/store";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const reply=(body,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store, max-age=0","Vary":"Cookie"}});
export async function POST(request){
  try{
    const {userId}=await auth();
    // Explicitly separate this upload from the no-upload verification / matched checks.
    authorizeFileRecoveryRequest(userId,request);
    const raw=await readBackupBody(request);
    if(!process.env.KV_REST_API_URL||!process.env.KV_REST_API_TOKEN)return reply({error:"Preview storage is not configured."},503);
    const redis=new Redis({url:process.env.KV_REST_API_URL,token:process.env.KV_REST_API_TOKEN});
    return reply(await runIndependentBackupDrill({userId,redis,readWorkspace,raw}));
  }catch(error){
    if(error instanceof BusinessError)return reply({error:error.message},error.status);
    // No logging of file content, paths, credentials, or underlying storage errors.
    return reply({error:"Independent file recovery not confirmed. Any acquired temporary copy expires within 15 minutes of creation. Active business records were not written."},503);
  }
}
