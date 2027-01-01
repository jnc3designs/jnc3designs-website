import {validRecoveryProof} from "./recovery.js";
export async function proofBody(request){
  const length=request.headers.get("content-length");
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>256))return null;
  if(!request.body)return null;
  const reader=request.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});
  let size=0,raw="";
  try{
    for(let i=0;i<32;i++){
      const {done,value}=await reader.read();
      if(done){raw+=decoder.decode();const parsed=JSON.parse(raw);return validRecoveryProof(parsed)?parsed:null;}
      size+=value.byteLength;
      if(size>256){void reader.cancel().catch(()=>{});return null;}
      raw+=decoder.decode(value,{stream:true});
    }
    void reader.cancel().catch(()=>{});
    return null;
  }catch{return null;}finally{reader.releaseLock();}
}
