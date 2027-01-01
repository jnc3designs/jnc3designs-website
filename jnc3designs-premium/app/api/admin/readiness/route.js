import {auth} from "@clerk/nextjs/server";
import {NextResponse} from "next/server";
import {createBusinessRedis,createLegacyRedis} from "../../../../lib/business/store";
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
    const redis=createBusinessRedis();
    const legacyRedis=process.env.VERCEL_ENV==="production"?createLegacyRedis():null;
    return reply(await inspectScopedReadiness({userId,redis,legacyRedis}));
  }catch(error){
    if(error instanceof BusinessError)return reply({error:error.message},error.status);
    return reply({error:"Readiness storage check unavailable."},503);
  }
}
