import { lazy, Suspense } from 'react';
import { Navbar } from '@/components/landing/Navbar';
import { HeroSection } from '@/components/landing/HeroSection';

// Everything below the hero loads as a separate chunk, so the first paint only
// waits for the navbar and hero. The chunk starts downloading as soon as this
// module runs, so it is usually ready before anyone scrolls.
const sections = import('@/components/landing/BelowTheFold');
const BelowTheFold = lazy(() => sections.then(m => ({ default: m.BelowTheFold })));
const Footer = lazy(() => sections.then(m => ({ default: m.Footer })));

export interface LandingPageProps {
  heroHeadline?: string;
}

export function LandingPage({ heroHeadline }: LandingPageProps = {}) {
  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/30 selection:text-primary">
      <Navbar />
      <main className="relative">
        <HeroSection headline={heroHeadline} />
        <Suspense fallback={<div className="min-h-screen" aria-hidden="true" />}>
          <BelowTheFold />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </div>
  );
}
