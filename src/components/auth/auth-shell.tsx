"use client";

import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { SectorTag } from "@/components/sectors/sector-tag";
import type { Sector } from "@/components/sectors/sectors";
import type { CompanyStatus } from "@/components/company/company-status";
import { type Locale, sectorName, statusName } from "./locale";
import styles from "./auth.module.css";

type Company = { id: string; name: string; description: Record<Locale, string>; sectors: Sector[]; status: CompanyStatus };

export function StolosMark({ className }: { className?: string }) {
  return <svg className={className} width="128" height="128" viewBox="0 0 128 128" fill="none" aria-label="Stolos" role="img">
    <g stroke="currentColor" strokeWidth="7" strokeLinecap="round">
      <path d="M75 11C40 12 22 42 27 68c4 24 24 39 47 36"/>
      <path d="M22 30C2 57 16 93 47 108c30 14 65-1 75-33"/>
      <path d="M38 43c-9 22 7 47 31 49 23 2 38-16 40-36"/>
    </g><circle cx="76" cy="11" r="7" fill="currentColor"/><circle cx="109" cy="56" r="7" fill="currentColor"/>
  </svg>;
}

function CompanyBackdrop({ locale }: { locale: Locale }) {
  const { data = [] } = useQuery<Company[]>({
    queryKey: ["companies"],
    queryFn: async () => {
      const response = await fetch("/api/companies");
      if (!response.ok) throw new Error("Unable to load companies");
      return response.json();
    },
    staleTime: 300_000,
  });
  return <div className={styles.backdrop} aria-hidden="true">
    {[data.slice(0, 4), data.slice(4, 8)].map((column, i) =>
      <div className={styles.column} key={i}>
        {column.map(company => <article className={styles.company} key={company.id}>
          <div className={styles.companyHeader}><span className={styles.avatar}>{company.name[0]}</span><strong>{company.name}</strong><span className={styles.status}>{statusName(company.status, locale)}</span></div>
          <p>{company.description[locale]}</p>
          <div className="flex flex-wrap gap-2">{company.sectors.map(sector => <SectorTag key={sector} sector={sector} label={sectorName(sector, locale)} isMonochrome variant="empty-small"/>)}</div>
        </article>)}
      </div>
    )}
  </div>;
}

export function AuthShell({ children, locale }: { children: ReactNode; locale: Locale }) {
  const [queryClient] = useState(() => new QueryClient());
  return <QueryClientProvider client={queryClient}>
    <main className={styles.screen} lang={locale}>
      <CompanyBackdrop locale={locale}/>
      <StolosMark className={styles.logo}/>
      <section className={styles.panel}>{children}</section>
    </main>
  </QueryClientProvider>;
}
