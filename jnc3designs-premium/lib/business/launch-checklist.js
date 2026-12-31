// Local planning evidence only, never an authorization or server write gate.
export const releaseChecklistVersion=140;
export const previewChecks=[
  {id:"workspace",title:"Current workspace and backup",detail:"Check current workspace and verify a downloaded checksum-only Preview backup. Confirm revision and record counts, or account for intentional changes."},
  {id:"mobile",title:"Mobile workflow",detail:"On your iPhone or iPad: sign in, open and close navigation, review a quote/order, inspect the printer fleet, and return to Release review. Check that buttons and forms are readable."},
  {id:"public",title:"Public website and private analytics separation",detail:"Check homepage, gallery, projects and suspended /supply redirect. Navigate from public site to admin; inspect browser Network for the public advertising tag not loading on admin. Do not share private record contents."},
  {id:"anonymous",title:"Signed-out access",detail:"In a signed-out or private window, verify /admin redirects to sign-in and the four protected GET APIs deny access. Platform protection alone is inconclusive."},
  {id:"nonowner",title:"Signed-in non-owner access",detail:"Use a separately approved non-owner test account. Confirm admin access is restricted and the four GET APIs deny access without returning records. Do not weaken owner protection or share account credentials."},
  {id:"usage",title:"Measured hosting and Redis usage",detail:"Compare actual recent Vercel and Redis usage to current plan limits and your expected operating hours. Review billing and overage settings; the estimator below is only a planning tool."},
  {id:"rollback",title:"Target and rollback plan",detail:"Identify the approved production commit, prior stable deployment, separate production authentication and storage scope, key retention and restrictions on old deployments. Confirm rollback does not revert data."},
];
export const productionChecks=[
  {id:"owner",title:"Production owner and configuration",detail:"Verify the live Clerk owner identity and intended storage, store the separate signing key securely, and ensure normal writes and restoration are locked on the verification deployment."},
  {id:"workspace",title:"Production workspace inspection",detail:"Check the current production key. For a missing key, confirm the approved clean setup; for an existing key, back up and review its records. Stop on errors or unexpected records; never delete a key to bypass recovery protection."},
  {id:"access",title:"Production access and privacy",detail:"Verify signed-out and approved non-owner denials, public pages and no public advertising tag in admin. Restrict outdated deployments before activating."},
  {id:"mobile",title:"Production mobile and printer read-only verification",detail:"Check navigation, quote/order views, and read-only fleet snapshot/freshness. No printer control or automatic order update."},
  {id:"usage",title:"Production provider limits and rollback",detail:"Review current plan usage, configured limits, known-good deployment, recovery key protection and rollback steps. Obtain separate owner approval before enabling writes."},
];
export function checklistItems(environment){return environment==="Preview"?previewChecks:environment==="Production"?productionChecks:[];}
export function normalizeChecklist(value,environment){
  const items=checklistItems(environment),checks={};
  for(const {id} of items){
    const t=value?.checks?.[id];
    if(typeof t==="string"&&t.length<=30&&Number.isFinite(Date.parse(t)))checks[id]=t;
  }
  const dataPlan=["clean","migration-review"].includes(value?.dataPlan)?value.dataPlan:"";
  return {checks,dataPlan};
}
export function checklistStorageKey(environment,deployment){
  if(!["Preview","Production"].includes(environment)||typeof deployment!=="string"||!/^[a-zA-Z0-9._-]{1,128}$/.test(deployment))return null;
  return "jnc-launch-review:"+releaseChecklistVersion+":"+environment+":"+deployment;
}
export function reviewSummary(value,environment,deployment){
  const normalized=normalizeChecklist(value,environment),items=checklistItems(environment);
  return {format:"jnc-launch-review",version:releaseChecklistVersion,environment,deployment:checklistStorageKey(environment,deployment)?deployment:null,
    reviewType:"manual-local-not-launch-approval",dataPlan:normalized.dataPlan||"undecided",checks:items.map(({id,title})=>({id,title,reviewedAt:normalized.checks[id]||null})),launchApproved:false};
}
