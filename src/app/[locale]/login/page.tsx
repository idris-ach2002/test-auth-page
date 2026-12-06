import { notFound } from "next/navigation";
import { LoginFlow } from "@/components/auth/login-flow";
import { isLocale } from "@/components/auth/locale";
export function generateStaticParams() { return [{ locale: "fr" }, { locale: "en" }]; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <LoginFlow locale={locale}/>;
}
