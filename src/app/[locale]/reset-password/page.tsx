import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ResetPassword } from "@/components/auth/password-flow";
import { isLocale } from "@/components/auth/locale";
export function generateStaticParams() { return [{ locale: "fr" }, { locale: "en" }]; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <Suspense fallback={null}><ResetPassword locale={locale}/></Suspense>;
}
