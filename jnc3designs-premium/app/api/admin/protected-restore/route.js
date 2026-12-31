import {auth} from "@clerk/nextjs/server";
import {NextResponse} from "next/server";
import {Redis} from "@upstash/redis";
import {BusinessError} from "../../../../lib/business/model";
import {authorizeRestoreRequest,restoreProduction} from "../../../../lib/business/protected-restore";
import {readBackupBody} from "../../../../lib/business/backup-body";
import {readWorkspace} from "../../../../lib/business/store";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const reply=(body,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store, max-age=0","Vary":"Cookie"}});
export async function POST(request){
  try{
    const {userId}=await auth();
    authorizeRestoreRequest(userId,request);
    const raw=await readBackupBody(request);
    const redis=new Redis({url:process.env.KV_REST_API_URL,token:process.env.KV_REST_API_TOKEN});
    return reply(await restoreProduction({userId,request,redis,readWorkspace,raw}));
  }catch(e){return e instanceof BusinessError?reply({error:e.message},e.status):reply({error:"Restore not confirmed. Keep edits locked and inspect current storage before taking further action."},503);}
}
