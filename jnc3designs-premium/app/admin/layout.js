import CommandCenterShell from "../../components/command-center/CommandCenterShell";
import "./command-center.css";
import {BusinessProvider} from "../../components/business/useBusiness";

export const metadata = {
  title: "JNC3 Command Center | JNC OS",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }) {
  return <BusinessProvider><CommandCenterShell>{children}</CommandCenterShell></BusinessProvider>;
}
