import type { Metadata } from "next";
import { LeadDatabasePage, type LeadSearchParams } from "@/components/leads/lead-database-page";

export const metadata: Metadata = { title: "Clinic Database" };

export default function Page({ searchParams }: { searchParams: LeadSearchParams }) {
  return <LeadDatabasePage leadType="clinic" basePath="/clinics" title="Clinic Database" description="Ayurveda clinics, wellness centres and hospitals." searchParams={searchParams} />;
}
