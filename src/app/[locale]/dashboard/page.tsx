import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Dashboard } from "@/components/auth/dashboard";
import { isLocale, localized } from "@/components/auth/locale";

export function generateStaticParams() { return [{ locale: "fr" }, { locale: "en" }]; }

async function Protected({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect(localized(locale, "/login"));
  return <Dashboard locale={locale} name={session.user.name} email={session.user.email}/>;
}
export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  // On Workers, Cache Components are disabled. Wait for the session check
  // before streaming so an anonymous document request can receive a 307.
  if (process.env.STOLOS_CLOUDFLARE === "1") return <Protected params={params}/>;
  return <Suspense fallback={null}><Protected params={params}/></Suspense>;
}
