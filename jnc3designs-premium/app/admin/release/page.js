import ReleaseWorkspace from "../../../components/business/ReleaseWorkspace";
export default function ReleasePage(){
  const environment=process.env.VERCEL_ENV==="production"?"Production":process.env.VERCEL_ENV==="preview"?"Preview":"Development";
  const configuration={
    owner:!!process.env.JNC_OWNER_USER_ID,
    branch:environment==="Preview"?!!process.env.VERCEL_GIT_COMMIT_REF:null,
    storage:!!(process.env.KV_REST_API_URL&&process.env.KV_REST_API_TOKEN),
  };
  return <ReleaseWorkspace environment={environment} configuration={configuration}/>;
}
