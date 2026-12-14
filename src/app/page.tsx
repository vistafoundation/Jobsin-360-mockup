import { JobsinAuthApp } from "@/components/JobsinAuthApp";

export default async function HomePage({ searchParams }: {
  searchParams: Promise<{ space?: string; panel?: string }>;
}) {
  const { space, panel } = await searchParams;
  return <JobsinAuthApp key={panel ?? "individual"} returnToIndividual={space === "individual"} initialPanel={panel === "Invitations" || panel === "Join organization" ? panel : undefined} />;
}