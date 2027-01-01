import {auth} from "@clerk/nextjs/server";
import {NextResponse} from "next/server";
import {Redis} from "@upstash/redis";
import {BusinessError} from "../../../../lib/business/model";
import {authorizeRecovery} from "../../../../lib/business/recovery";
import {runProtectedRestoreDrill} from "../../../../lib/business/protected-restore";
import {isEmptyRequest} from "../../../../lib/business/empty-request";
import {readWorkspace} from "../../../../lib/business/store";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const reply=(body,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store, max-age=0","Vary":"Cookie"}});
export async function POST(request){
  try{
    const {userId}=await auth();
    authorizeRecovery(userId);
    if(request.headers.get("origin")!==new URL(request.url).origin)return reply({error:"Invalid request origin."},403);
    // No payload accepted; the entire fixture is constructed on the server.
    if(!await isEmptyRequest(request))return reply({error:"Protected restore rehearsal accepts no uploaded data."},400);
    if(!process.env.KV_REST_API_URL||!process.env.KV_REST_API_TOKEN)return reply({error:"Preview storage is not configured."},503);
    const redis=new Redis({url:process.env.KV_REST_API_URL,token:process.env.KV_REST_API_TOKEN});
    return reply(await runProtectedRestoreDrill({userId,redis,readWorkspace}));
  }catch(error){
    if(error instanceof BusinessError)return reply({error:error.message},error.status);
    return reply({error:"Protected restore rehearsal not confirmed. Temporary synthetic data expires within 15 minutes of creation. No business records were changed."},503);
  }
}
