import type { Metadata } from "next";
import { Advisor } from "@/components/home/advisor";
import { homeFr } from "@/components/home/content.fr";
import { Faq } from "@/components/home/faq";
import { Fiskabox } from "@/components/home/fiskabox";
import { Footer } from "@/components/home/footer";
import { Header } from "@/components/home/header";
import { Hero } from "@/components/home/hero";
import { Pillar } from "@/components/home/pillar";
import { Pricing } from "@/components/home/pricing";
import { Referral } from "@/components/home/referral";
import { Steps } from "@/components/home/steps";

const t = homeFr;

export const metadata: Metadata = {
  title: t.meta.title,
  description: t.meta.description,
};

export default function Home() {
  return (
    <>
      <Header t={t.nav} />
      <main>
        <Hero t={t.hero} />
        <Steps t={t.steps} />
        <Advisor t={t.advisor} />
        <Fiskabox t={t.fiskabox} />
        <Pillar t={t.pillar} />
        <Pricing t={t.pricing} />
        <Referral t={t.referral} />
        <Faq t={t.faq} />
      </main>
      <Footer t={t.footer} />
    </>
  );
}
