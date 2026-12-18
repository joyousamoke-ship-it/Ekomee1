'use client'
import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/app/lib/client";
import { toast } from "sonner";
import Link from "next/link";

const inputClass =
  "w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-[#1E293B] outline-none placeholder:text-gray-400 focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/25";

export function LoginForm(){
  const [email,setEmail]=useState<string>("");
  const [password,setPassword]=useState<string>("");
  const [loading,setLoading]=useState<boolean>(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleLogin() {
    try {
      setLoading(true);

      const { error } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Login Successful")
      router.push("/dashboard");

    } catch (err) {
      toast.error("Something went wrong, try again")
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          handleLogin();
        }}
      >
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          aria-label="Email address"
          placeholder="Email address"
          className={inputClass}
        />

        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          aria-label="Password"
          placeholder="Password"
          className={inputClass}
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl cursor-pointer bg-[#0D9488] py-3 font-medium text-white transition hover:bg-[#134E4A] disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading && (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          )}
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-[#64748B]">
        Are you new?{" "}
        <Link href="/register" className="text-[#0D9488] font-medium cursor-pointer hover:text-[#134E4A]">
          Register
        </Link>
      </p>
    </div>
  );
}
