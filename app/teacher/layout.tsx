import { portalMetadata } from "../lib/metadata";

export const generateMetadata = () => portalMetadata("Dashboard");

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return children;
}
