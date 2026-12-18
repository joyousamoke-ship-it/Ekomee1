import { redirect } from "next/navigation";
import { getRole, homeFor } from "../lib/db/role";
import { LoginForm } from "../components/login/form";

export default async function LoginPage() {
  const { user, role } = await getRole();

  if (user) {
    redirect(homeFor(role));
  }

  return (
    <div className="flex flex-col pt-20 min-h-screen text-[#1E293B] items-center bg-[#F8FAFC] px-4">
      <h1 className="text-3xl lg:text-4xl font-bold">Login</h1>
      <LoginForm />
    </div>
  );
}
