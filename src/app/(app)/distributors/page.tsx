import type { Metadata } from "next";
import { LeadDatabasePage, type LeadSearchParams } from "@/components/leads/lead-database-page";

export const metadata: Metadata = { title: "Distributor Database" };

export default function Page({ searchParams }: { searchParams: LeadSearchParams }) {
  return <LeadDatabasePage leadType="distributor" basePath="/distributors" title="Distributor Database" description="Distributors, stockists and wholesale partners." searchParams={searchParams} />;
}
