import ReleaseWorkspace from "../../../components/business/ReleaseWorkspace";
import {readinessConfiguration} from "../../../lib/business/readiness";
import {protectionConfiguration} from "../../../lib/business/protection-config";
export default function ReleasePage(){
  const configuration=readinessConfiguration();
  return <ReleaseWorkspace environment={configuration.environment} configuration={configuration} protection={protectionConfiguration()}/>;
}
