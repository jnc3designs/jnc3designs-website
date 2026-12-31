import ReleaseWorkspace from "../../../components/business/ReleaseWorkspace";
export default function ReleasePage(){
  const environment=process.env.VERCEL_ENV==="production"?"Production":process.env.VERCEL_ENV==="preview"?"Preview":"Development";
  return <ReleaseWorkspace environment={environment}/>;
}
