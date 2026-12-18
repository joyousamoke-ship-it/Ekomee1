import { redirect } from "next/navigation";
import { getRole, homeFor } from "../lib/db/role";
import { portalMetadata } from "../lib/metadata";

export const generateMetadata = () => portalMetadata("Set up your school");

export default async function SetupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, role } = await getRole();

  if (!user) redirect("/login");
  if (role !== "school") redirect(homeFor(role));

  return <>{children}</>;
}
