import { useState } from "react";
import { PageHero } from "@/components/Layout";
import { ParticipateForms } from "@/components/Participate";

export default function ParticiperPage() {
  const initial = window.location.hash.includes("contribution") ? "contribution" : "billet";
  const [tab, setTab] = useState<"billet" | "ouvrier" | "contribution">(initial);
  return (
    <>
      <PageHero eyebrow="Engagement" title="Participer à ENVOL" subtitle="Conférence gratuite, sans billetterie : on s'engage comme ouvrier ou par une contribution volontaire." image="images/hero5-sm.webp" />
      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-10 md:py-14">
        <div className="rounded-3xl bg-white p-5 sm:p-8 shadow-soft border border-card-border"><ParticipateForms tab={tab} onTab={setTab} /></div>
      </section>
    </>
  );
}
