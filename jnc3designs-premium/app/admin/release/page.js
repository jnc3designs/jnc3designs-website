import ReleaseWorkspace from "../../../components/business/ReleaseWorkspace";
import {readinessConfiguration,productionActivationChecks} from "../../../lib/business/readiness";
import {protectionConfiguration} from "../../../lib/business/protection-config";
export default function ReleasePage(){
  const configuration=readinessConfiguration();
  return <ReleaseWorkspace environment={configuration.environment} configuration={configuration} protection={protectionConfiguration()} activation={productionActivationChecks()} deployment={process.env.VERCEL_DEPLOYMENT_ID||process.env.VERCEL_URL||null}/>;
}
