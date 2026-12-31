import {MAX_BACKUP_BYTES} from "./backup.js";
import {BusinessError} from "./model.js";
// Stream and count actual UTF-8 bytes before parsing. Never log request body.
export async function readBackupBody(request){
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")throw new BusinessError("Expected a JSON backup request.",415);
  const length=request.headers.get("content-length");
  if(length!==null){
    if(!/^\d+$/.test(length))throw new BusinessError("Invalid backup request length.",400);
    if(Number(length)>MAX_BACKUP_BYTES)throw new BusinessError("Backup exceeds the supported file size.",413);
  }
  if(!request.body)throw new BusinessError("Backup file is required.",400);
  const reader=request.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});
  let count=0;
  const chunks=[];
  try{
    for(let i=0;i<8192;i++){
      const {done,value}=await reader.read();
      if(done){
        const tail=decoder.decode();
        if(!count||(length!==null&&count!==Number(length)))throw new BusinessError("Backup request was empty or incomplete.",400);
        return chunks.join("")+tail;
      }
      count+=value.byteLength;
      if(count>MAX_BACKUP_BYTES)throw new BusinessError("Backup exceeds the supported file size.",413);
      chunks.push(decoder.decode(value,{stream:true}));
    }
    throw new BusinessError("Backup request could not be read safely.",400);
  }catch(error){
    void reader.cancel().catch(()=>{});
    if(error instanceof BusinessError)throw error;
    throw new BusinessError("Backup is not a valid UTF-8 JSON request.",400);
  }finally{reader.releaseLock();}
}
