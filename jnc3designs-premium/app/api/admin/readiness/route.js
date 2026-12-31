import {auth} from "@clerk/nextjs/server";
import {NextResponse} from "next/server";
import {Redis} from "@upstash/redis";
import {workspaceKey} from "../../../../lib/business/scope";
import {BusinessError} from "../../../../lib/business/model";
import {inspectScopedReadiness} from "../../../../lib/business/readiness";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const reply=(body,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store, max-age=0","Vary":"Cookie"}});
export async function GET(){
  try{
    const {userId}=await auth();
    workspaceKey(userId);
    if(!process.env.KV_REST_API_URL||!process.env.KV_REST_API_TOKEN)return reply({error:"Business storage not configured."},503);
    const redis=new Redis({url:process.env.KV_REST_API_URL,token:process.env.KV_REST_API_TOKEN});
    return reply(await inspectScopedReadiness({userId,redis}));
  }catch(error){
    if(error instanceof BusinessError)return reply({error:error.message},error.status);
    return reply({error:"Readiness storage check unavailable."},503);
  }
}
