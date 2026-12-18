import type { Metadata } from "next";
import { getSchoolName } from "@/app/lib/db/role";

// Pages set `export const metadata = { title: "Students" }` and get "Students | School name".
// Pages with no title show "<defaultTitle> | School name".
export async function portalMetadata(defaultTitle = "Dashboard"): Promise<Metadata> {
  const schoolName = (await getSchoolName()) ?? "Eduvora";
  return {
    title: {
      default: `${defaultTitle} | ${schoolName}`,
      template: `%s | ${schoolName}`,
    },
  };
}
