import {auth} from "@clerk/nextjs/server";
import {NextResponse} from "next/server";
import {Redis} from "@upstash/redis";
import {BusinessError} from "../../../../lib/business/model";
import {authorizeProtectedOperation,signedProductionExport} from "../../../../lib/business/protected-restore";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const reply=(body,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store, max-age=0","Vary":"Cookie"}});
export async function GET(){
  try{
    const {userId}=await auth();
    authorizeProtectedOperation(userId,process.env);
    const redis=new Redis({url:process.env.KV_REST_API_URL,token:process.env.KV_REST_API_TOKEN});
    return reply(await signedProductionExport({userId,redis}));
  }catch(e){return e instanceof BusinessError?reply({error:e.message},e.status):reply({error:"Signed export not confirmed."},503);}
}
