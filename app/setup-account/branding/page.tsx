import { redirect } from "next/navigation";
import { getSchool } from "@/app/lib/db/schooldata";
import { logoUrl } from "@/app/lib/branding";
import { BrandingForm } from "@/app/components/branding/branding-form";

export default async function SetupBrandingPage() {
  const school = await getSchool();
  if (!school) redirect("/no-access");
  if (school.setup_completed) redirect("/dashboard/branding");

  return (
    <div className="min-h-screen bg-indigo-50 px-4 py-10 sm:py-12">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <div className="space-y-2 text-center">
          <p className="text-sm font-medium text-indigo-700">Optional</p>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Make it yours</h1>
          <p className="text-slate-600">Add your logo and pick a colour. You can change these later.</p>
        </div>
        <BrandingForm
          mode="setup"
          schoolId={school.id}
          schoolName={school.school_name}
          initialColor={school.brand_color}
          initialLogoUrl={logoUrl(school.logo_path)}
        />
      </div>
    </div>
  );
}
