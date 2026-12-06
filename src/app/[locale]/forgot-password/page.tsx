import { notFound } from "next/navigation";
import { ForgotPassword } from "@/components/auth/password-flow";
import { isLocale } from "@/components/auth/locale";
export function generateStaticParams() { return [{ locale: "fr" }, { locale: "en" }]; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <ForgotPassword locale={locale}/>;
}
