import {ClerkProvider} from "@clerk/nextjs";
import "../globals.css";
import {auth} from "@clerk/nextjs/server";
import {businessWritesEnabled,readinessConfiguration} from "../../lib/business/readiness";
import {workspaceKey} from "../../lib/business/scope";
import OwnerSignOut from "../../components/OwnerSignOut";
import CommandCenterShell from "../../components/command-center/CommandCenterShell";
import "./command-center.css";
import {BusinessProvider} from "../../components/business/useBusiness";

export const metadata = {
  title: "JNC3 Command Center | JNC OS",
  robots: { index: false, follow: false },
};

export const dynamic="force-dynamic";
export default async function AdminLayout({ children }) {
  const {userId}=await auth();
  try {workspaceKey(userId);} catch {
    return <html lang="en"><body><ClerkProvider><main className="cc-content" style={{maxWidth:760,margin:"48px auto"}}><section className="cc-panel"><h1>Command Center access restricted</h1><p>Only the configured owner may access this deployed workspace. Check owner and environment configuration before continuing.</p>{userId&&!process.env.JNC_OWNER_USER_ID&&<p>Signed-in account ID: <code>{userId}</code></p>}<p>No business workspace was loaded.</p><OwnerSignOut/></section></main></ClerkProvider></body></html>;
  }
  return <html lang="en"><body><ClerkProvider><BusinessProvider writesEnabled={businessWritesEnabled()}><CommandCenterShell writesEnabled={businessWritesEnabled()} environment={readinessConfiguration().environment}>{children}</CommandCenterShell></BusinessProvider></ClerkProvider></body></html>;
}
