import ReleaseWorkspace from "../../../components/business/ReleaseWorkspace";
import {readinessConfiguration} from "../../../lib/business/readiness";
export default function ReleasePage(){
  const configuration=readinessConfiguration();
  return <ReleaseWorkspace environment={configuration.environment} configuration={configuration}/>;
}
