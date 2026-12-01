"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { AuthShell } from "./auth-shell";
import { localized, type Locale } from "./locale";
import { messages } from "./messages";
import styles from "./auth.module.css";

export function Dashboard({ locale, name, email }: { locale: Locale; name: string; email: string }) {
  const t = messages(locale), router = useRouter();
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function logout() {
    setBusy(true); setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) setError(t.generic);
      else { sessionStorage.removeItem("stolos-mfa-pending"); router.replace(localized(locale, "/login")); router.refresh(); }
    } catch { setError(t.generic); }
    finally { setBusy(false); }
  }
  return <AuthShell locale={locale}>
    <h1 className={styles.heading}>{t.connected}</h1>
    <p className={styles.description}>{name}<br/>{email}</p>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <Button variant="primary" size="lg" alignment="center" textSize="base" className="w-full" isLoading={busy} onClick={() => void logout()}>{t.logout}</Button>
  </AuthShell>;
}
