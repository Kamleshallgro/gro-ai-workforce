import { render, screen } from "@testing-library/react";
import { Users } from "lucide-react";
import { describe, expect, it } from "vitest";
import { StatCard } from "@/components/stat-card";
import { EmptyState, NotImplementedNotice } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { PageHeader } from "@/components/page-header";
import { ok, unavailable } from "@/lib/data/metric";

describe("StatCard", () => {
  it("shows a genuine zero for empty datasets", () => {
    render(<StatCard label="Total leads" metric={ok(0)} icon={Users} />);
    expect(screen.getByTestId("metric-total-leads")).toHaveTextContent("0");
  });
  it("shows Unavailable instead of a number when the source failed", () => {
    render(<StatCard label="Total leads" metric={unavailable("db down")} icon={Users} />);
    const el = screen.getByTestId("metric-total-leads");
    expect(el).toHaveTextContent("Unavailable");
    expect(el).not.toHaveTextContent(/\d/);
  });
  it("formats Indian number grouping", () => {
    render(<StatCard label="Total leads" metric={ok(1234567)} icon={Users} />);
    expect(screen.getByTestId("metric-total-leads")).toHaveTextContent("12,34,567");
  });
});

describe("state components", () => {
  it("NotImplementedNotice states the planned module", () => {
    render(<NotImplementedNotice plannedFor="Module 07B">Runtime missing</NotImplementedNotice>);
    expect(screen.getByText("Not implemented yet")).toBeInTheDocument();
    expect(screen.getByText(/Module 07B/)).toBeInTheDocument();
  });
  it("EmptyState renders title and description", () => {
    render(<EmptyState title="No leads" description="Add one" />);
    expect(screen.getByText("No leads")).toBeInTheDocument();
  });
  it("StatusBadge humanizes values", () => {
    render(<StatusBadge value="pending_verification" />);
    expect(screen.getByText("Pending Verification")).toBeInTheDocument();
  });
  it("PageHeader labels planned modules as not implemented", () => {
    render(<PageHeader title="CRM Pipeline" status="planned" />);
    expect(screen.getByText("Not implemented")).toBeInTheDocument();
  });
});
