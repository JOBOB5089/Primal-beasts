import Image from "next/image";
import { redirect } from "next/navigation";
import { adminConfigured, founderOrNull } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await founderOrNull()) redirect("/admin");
  const configured = adminConfigured();
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6">
        <Image src="/images/brand/logo.png" alt="Primal Beasts" width={180} height={83} className="mx-auto h-auto w-40" priority />
        <h1 className="mt-4 text-center font-display text-3xl tracking-wide">Founder sign-in</h1>
        <p className="mt-1 text-center text-xs text-muted">Private area. There is no public registration.</p>
        {configured ? (
          <LoginForm />
        ) : (
          <p className="mt-6 rounded border border-fire/40 bg-fire/10 p-3 text-sm text-fire-2">
            Admin access is not configured on this server. Set <code>ADMIN_USERNAME</code>, <code>ADMIN_PASSWORD_HASH</code> and <code>SESSION_SECRET</code> (see README).
          </p>
        )}
      </div>
    </main>
  );
}
