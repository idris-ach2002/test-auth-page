import type { Sector } from "@/components/sectors/sectors";
import { CompanyStatus } from "@/components/company/company-status";

type Company = {
  id: string;
  name: string;
  description: { fr: string; en: string };
  sectors: Sector[];
  status: CompanyStatus;
};

// Fictional demonstration data, served from the API rather than the UI.
const companies: Company[] = [
  { id: "1", name: "Doctolib", description: { fr: "Plateforme de santé facilitant la prise de rendez-vous et la gestion des consultations.", en: "Healthcare platform simplifying appointments and consultation management." }, sectors: ["HEALTHCARE", "SOFTWARE"], status: "ACTIVE" },
  { id: "2", name: "Nova Energy", description: { fr: "Des solutions énergétiques pour accompagner la transition écologique.", en: "Energy solutions supporting the ecological transition." }, sectors: ["ENERGY", "ECOLOGY"], status: "ACQUIRED" },
  { id: "3", name: "Atlas Digital", description: { fr: "Logiciels et services numériques pour les entreprises.", en: "Software and digital services for businesses." }, sectors: ["SOFTWARE", "SERVICES"], status: "ACTIVE" },
  { id: "4", name: "Orbit", description: { fr: "Technologies innovantes pour la mobilité de demain.", en: "Innovative technologies for tomorrow's mobility." }, sectors: ["TRANSPORT", "NEW_TECHNOLOGIES"], status: "CLOSED" },
  { id: "5", name: "Lumina", description: { fr: "Des outils pour rendre la formation accessible à tous.", en: "Tools making education accessible to everyone." }, sectors: ["EDUCATION", "SOFTWARE"], status: "ACTIVE" },
  { id: "6", name: "Finova", description: { fr: "Services financiers et analyse de données.", en: "Financial services and data analytics." }, sectors: ["FINANCE", "ARTIFICIAL_INTELLIGENCE"], status: "INACTIVE" },
  { id: "7", name: "Terra", description: { fr: "Solutions durables pour l'agriculture.", en: "Sustainable solutions for agriculture." }, sectors: ["AGRICULTURE", "ECOLOGY"], status: "ACTIVE" },
  { id: "8", name: "Helix", description: { fr: "Recherche et développement en biotechnologie.", en: "Biotechnology research and development." }, sectors: ["BIOTECHNOLOGY", "HEALTHCARE"], status: "ACTIVE" },
];

export function GET() {
  return Response.json(companies);
}
