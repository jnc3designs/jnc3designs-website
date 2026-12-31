// Shared local/server validation for the explicit Preview file recovery rehearsal.
// This is not authentication of the file's provenance or a live import validator.
import {verifyBackup,createBackup,collections,MAX_BACKUP_BYTES} from "./backup.js";
import {decodeWorkspace} from "./decode.js";
import {BusinessError} from "./model.js";
const exactKeys=(value,keys)=>value!==null&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
export async function validateIndependentBackup(raw){
  if(typeof raw!=="string"||new TextEncoder().encode(raw).length>MAX_BACKUP_BYTES)throw new BusinessError("Backup exceeds the supported file size.",413);
  let file;
  try{file=JSON.parse(raw);}catch{throw new BusinessError("Backup is not valid JSON.",400);}
  if(!exactKeys(file,["format","version","environment","exportedAt","sha256","workspace"]))throw new BusinessError("Use an unmodified JNC3 release-review backup file.",400);
  if(file.environment!=="Preview")throw new BusinessError("Only backups labeled Preview are accepted for this test. Never submit a production backup here.",400);
  if(typeof file.exportedAt!=="string"||file.exportedAt.length>40||!Number.isFinite(Date.parse(file.exportedAt)))throw new BusinessError("Invalid backup export date.",400);
  if(!exactKeys(file.workspace,["revision",...collections]))throw new BusinessError("Backup collections do not match the supported workspace format.",400);
  // The file is untrusted, even when its checksum matches. Avoid rendering or
  // executing record content. Existing format/structural checks are not a complete
  // schema, business correctness, or provenance guarantee.
  try{
    const verified=await verifyBackup(raw);
    if(verified.errors.length)throw new BusinessError("Backup checksum or structural checks failed.",400);
    const restored=decodeWorkspace(file.workspace);
    const reconstructed=await createBackup(restored,"Preview");
    if(reconstructed.sha256!==file.sha256)throw new BusinessError("Workspace reader changed the reconstructed backup.",400);
    return {backup:file,summary:{revision:verified.revision,counts:verified.counts,records:Object.values(verified.counts).reduce((a,b)=>a+b,0),exportedAt:file.exportedAt}};
  }catch(error){
    if(error instanceof BusinessError)throw error;
    throw new BusinessError("Backup could not be validated safely.",400);
  }
}
