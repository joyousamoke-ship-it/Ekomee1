import { portalMetadata } from "../lib/metadata";
import { getBrand } from "../lib/db/role";
import { BrandTheme } from "../components/branding/theme";

export const generateMetadata = () => portalMetadata("Dashboard");

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const brand = await getBrand();
  return (
    <>
      <BrandTheme color={brand?.brand_color} />
      {children}
    </>
  );
}
