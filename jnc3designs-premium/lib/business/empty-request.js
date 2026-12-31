// Next/Vercel may expose an empty POST as a non-null ReadableStream.
// Check actual bytes, never parse or buffer uploaded content.
export async function isEmptyRequest(request){
  const length=request.headers.get("content-length");
  if(length!==null&&!/^0+$/.test(length.trim()))return false;
  if(request.body===null)return true;
  const reader=request.body.getReader();
  try{
    // Bound empty chunks as well as bytes. Fail closed on unexpected streams.
    for(let i=0;i<16;i++){
      const {done,value}=await reader.read();
      if(done)return true;
      if(value?.byteLength!==0){
        void reader.cancel().catch(()=>{});
        return false;
      }
    }
    void reader.cancel().catch(()=>{});
    return false;
  }catch{
    return false;
  }finally{
    reader.releaseLock();
  }
}
