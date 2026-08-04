import { createFileRoute } from "@tanstack/react-router";
import { Hero } from "@/components/neuro/Hero";
import { WhatIsEeg } from "@/components/neuro/WhatIsEeg";
import { HowItWorks } from "@/components/neuro/HowItWorks";
import { Engine } from "@/components/neuro/Engine";
import { Dataset } from "@/components/neuro/Dataset";
import { Demo } from "@/components/neuro/Demo";
import { Footer, Nav } from "@/components/neuro/Chrome";

const TITLE = "NeuroSpeak AI — Decode Thoughts from EEG Brain Waves";
const DESCRIPTION =
  "A brain computer interface that converts EEG signals into mathematical features and recognizes imagined words using real signal processing and machine learning.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main id="top" className="relative min-h-screen overflow-x-hidden bg-background">
      <Nav />
      <Hero />
      <div className="relative">
        <div className="pointer-events-none absolute inset-0 grid-floor opacity-[0.18] [mask-image:linear-gradient(to_bottom,transparent,black_10%,black_90%,transparent)]" />
        <div className="relative">
          <WhatIsEeg />
          <HowItWorks />
          <Engine />
          <Dataset />
          <Demo />
        </div>
      </div>
      <Footer />
    </main>
  );
}
