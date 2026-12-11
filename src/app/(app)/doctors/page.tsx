import type { Metadata } from "next";
import { LeadDatabasePage, type LeadSearchParams } from "@/components/leads/lead-database-page";

export const metadata: Metadata = { title: "Doctor Database" };

export default function Page({ searchParams }: { searchParams: LeadSearchParams }) {
  return <LeadDatabasePage leadType="doctor" basePath="/doctors" title="Doctor Database" description="Ayurvedic doctors and medical practitioners — professional details only." searchParams={searchParams} />;
}
