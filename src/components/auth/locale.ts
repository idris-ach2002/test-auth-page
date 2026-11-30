import type { Sector } from "@/components/sectors/sectors";
import type { CompanyStatus } from "@/components/company/company-status";

export type Locale = "fr" | "en";
export const isLocale = (value: string): value is Locale => value === "fr" || value === "en";
export const localized = (locale: Locale, path: string) => "/" + locale + path;

const sectorNames: Record<Sector, [string, string]> = {
  ARTIFICIAL_INTELLIGENCE: ["Intelligence artificielle", "Artificial intelligence"],
  ECOLOGY: ["Écologie", "Ecology"], FINANCE: ["Finance", "Finance"],
  SOFTWARE: ["Logiciel", "Software"], SPACE: ["Spatial", "Space"],
  HEALTHCARE: ["Santé", "Healthcare"], INDUSTRY: ["Industrie", "Industry"],
  CONSTRUCTION: ["Construction", "Construction"], ENERGY: ["Énergie", "Energy"],
  RESOURCES: ["Ressources", "Resources"], REAL_ESTATE: ["Immobilier", "Real estate"],
  HOSPITALITY: ["Hôtellerie", "Hospitality"], SOCIAL: ["Social", "Social"],
  NEW_TECHNOLOGIES: ["Nouvelles technologies", "New technologies"],
  EDUCATION: ["Éducation", "Education"], FOOD: ["Alimentation", "Food"],
  AGRICULTURE: ["Agriculture", "Agriculture"], SPORTS: ["Sport", "Sports"],
  MEDIA: ["Médias", "Media"], COMMUNICATIONS: ["Communication", "Communications"],
  CULTURE: ["Culture", "Culture"], ENTERTAINMENT: ["Divertissement", "Entertainment"],
  TRANSPORT: ["Transport", "Transport"], COMPUTER_HARDWARE: ["Matériel informatique", "Computer hardware"],
  SERVICES: ["Services", "Services"], CONSUMER_GOODS: ["Biens de consommation", "Consumer goods"],
  DISTRIBUTION: ["Distribution", "Distribution"], TELECOMMUNICATIONS: ["Télécommunications", "Telecommunications"],
  BIOTECHNOLOGY: ["Biotechnologie", "Biotechnology"], WEB3: ["Web3", "Web3"],
  LEGAL: ["Juridique", "Legal"], DEFENSE: ["Défense", "Defense"],
};
export function sectorName(sector: Sector, locale: Locale) {
  return sectorNames[sector][locale === "fr" ? 0 : 1];
}
export function statusName(status: CompanyStatus, locale: Locale) {
  if (status === "ACTIVE") return "";
  return status === "ACQUIRED" ? (locale === "fr" ? "Vendue" : "Sold") : (locale === "fr" ? "Fermée" : "Closed");
}
