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
  return <Suspense fallback={null}><Protected params={params}/></Suspense>;
}
