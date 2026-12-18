import { portalMetadata } from "../lib/metadata";

export const generateMetadata = () => portalMetadata("Dashboard");

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return children;
}
