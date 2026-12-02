"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { AuthShell, StolosMark } from "./auth-shell";
import { localized, type Locale } from "./locale";
import { messages, authError } from "./messages";
import { useCooldown, postAuth } from "./cooldown";
import styles from "./auth.module.css";

const resetKey = "stolos-reset-email";

export function ForgotPassword({ locale }: { locale: Locale }) {
  const t = messages(locale);
  const [submitted, setSubmitted] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const { register, handleSubmit, setError: fieldError, formState: { errors } } = useForm<{ email: string }>({ defaultValues: { email: "" } });
  const { seconds, start } = useCooldown("stolos-reset-cooldown");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = sessionStorage.getItem(resetKey);
      if (saved) setSubmitted(saved);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  async function send(email: string) {
    if (inFlight.current) return;
    if (Number(localStorage.getItem("stolos-reset-cooldown") || 0) > Date.now()) {
      setError(t.tooMany); return;
    }
    inFlight.current = true; setBusy(true); setError("");
    try {
      const result = await postAuth("request-password-reset", {
        email,
        redirectTo: window.location.origin + localized(locale, "/reset-password"),
      });
      if (result.error) {
        setError(authError(result.error, t));
        if (result.error.status === 429) start(result.retryAfter || 30);
      } else {
        start();
        sessionStorage.setItem(resetKey, email);
        setSubmitted(email);
      }
    } catch { setError(t.generic); }
    finally { inFlight.current = false; setBusy(false); }
  }
  async function submit(values: { email: string }) {
    const parsed = z.string().trim().email(t.invalidEmail).safeParse(values.email);
    if (!parsed.success) { fieldError("email", { message: t.invalidEmail }); return; }
    await send(parsed.data);
  }
  return <AuthShell locale={locale}>
    <h1 className={styles.heading}>{submitted ? t.checkMail : t.forgotTitle}</h1>
    <p className={styles.description}>{submitted ? t.checkHint : t.forgotHint}</p>
    {submitted ? <div className={styles.actions}>
      <button className={styles.link} disabled={busy || seconds > 0} onClick={() => void send(submitted)}>{t.resendLink}{seconds > 0 ? " (" + seconds + " s)" : ""}</button>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <Link className={styles.link} href={localized(locale, "/login")} onClick={() => sessionStorage.removeItem(resetKey)}>{t.back}</Link>
    </div> : <form className={styles.form} onSubmit={event => void handleSubmit(submit)(event)} noValidate>
      <input type="email" autoComplete="email" aria-label={t.email} placeholder={t.email} className={styles.field} aria-invalid={!!errors.email} {...register("email")}/>
      {errors.email && <p role="alert" className={styles.error}>{errors.email.message}</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <Button type="submit" variant="primary" size="lg" alignment="center" textSize="base" className="w-full" disabled={seconds > 0} isLoading={busy}>{t.sendLink}{seconds > 0 ? " (" + seconds + " s)" : ""}</Button>
      <Link className={styles.link} href={localized(locale, "/login")}>{t.back}</Link>
    </form>}
  </AuthShell>;
}

export function ResetPassword({ locale }: { locale: Locale }) {
  const t = messages(locale);
  const params = useSearchParams(), token = params.get("token");
  const [error, setError] = useState(""), [success, setSuccess] = useState(false);
  const { register, handleSubmit, setError: fieldError, formState: { errors, isSubmitting } } = useForm<{ password: string; confirm: string }>({ defaultValues: { password: "", confirm: "" } });
  const submit = handleSubmit(async values => {
    setError("");
    const parsed = z.object({ password: z.string().min(8, t.invalidPassword), confirm: z.string() }).refine(v => v.password === v.confirm, { path: ["confirm"], message: t.mismatch }).safeParse(values);
    if (!parsed.success) { parsed.error.issues.forEach(i => fieldError(i.path[0] as "password" | "confirm", { message: i.message })); return; }
    if (!token) { setError(t.invalidToken); return; }
    try {
      const result = await authClient.resetPassword({ token, newPassword: parsed.data.password });
      if (result.error) setError(authError(result.error, t));
      else { sessionStorage.removeItem(resetKey); setSuccess(true); }
    } catch { setError(t.generic); }
  });
  return <AuthShell locale={locale}>
    <h1 className={styles.heading}>{success ? t.saved : t.newTitle}</h1>
    {!success && (!token || params.has("error")) ? <div className={styles.actions}>
      <p className={styles.error} role="alert">{t.invalidToken}</p>
      <Link className={styles.link} href={localized(locale, "/forgot-password")} onClick={() => sessionStorage.removeItem(resetKey)}>{t.sendLink}</Link>
    </div> : !success ? <>
      <p className={styles.description}>{t.newHint}</p>
      <form className={styles.form} noValidate onSubmit={submit}>
        <PasswordInput label={t.newPassword} visibilityLabels={t} autoComplete="new-password" errorMessage={errors.password?.message} {...register("password")}/>
        <PasswordInput label={t.confirm} visibilityLabels={t} autoComplete="new-password" errorMessage={errors.confirm?.message} {...register("confirm")}/>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        {error === t.invalidToken && <Link className={styles.link} href={localized(locale, "/forgot-password")} onClick={() => sessionStorage.removeItem(resetKey)}>{t.sendLink}</Link>}
        <Button type="submit" variant="primary" size="lg" alignment="center" textSize="base" className="w-full" isLoading={isSubmitting}>{t.save}</Button>
      </form>
    </> : null}
    <div className={styles.actions} style={{ marginTop: 24 }}><Link className={styles.link} href={localized(locale, "/login")}>{t.back}</Link></div>
  </AuthShell>;
}

export function EmailPreview({ locale }: { locale: Locale }) {
  const t = messages(locale);
  return <main className={styles.screen} lang={locale}>
    <header className="absolute top-12 flex items-center gap-2"><StolosMark className="h-10 w-10"/> <strong className="text-xl">Stolos</strong></header>
    <article className={styles.panel} style={{ background: "#1d1b32", textAlign: "center" }}>
      <h1 className={styles.heading}>{t.emailPreview}</h1>
      <p className={styles.description} style={{ marginTop: 24 }}>{t.emailBody}</p>
      <Button asChild variant="primary" size="lg" alignment="center" textSize="base"><Link href="/code">{t.openMailbox}</Link></Button>
      <p className={styles.footer}>{t.previewNote}</p>
      <div className={styles.actions} style={{ marginTop: 24 }}><Link href={localized(locale, "/login")} className={styles.link}>{t.back}</Link></div>
    </article>
  </main>;
}
