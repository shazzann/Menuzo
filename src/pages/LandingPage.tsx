import { lazy, Suspense, useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { Navbar } from '@/components/landing/Navbar';
import { HeroSection } from '@/components/landing/HeroSection';

// Everything below the hero loads as a separate chunk, so the first paint only
// waits for the navbar and hero. The chunk starts downloading as soon as this
// module runs, so it is usually ready before anyone scrolls.
const sections = import('@/components/landing/BelowTheFold');
const BelowTheFold = lazy(() => sections.then(m => ({ default: m.BelowTheFold })));
const Footer = lazy(() => sections.then(m => ({ default: m.Footer })));

// Only the navbar and hero are prerendered (scripts/prerender.mjs): a phone can lay out
// and paint that small page at once, while the full page took about half a second more
// on a slow CPU. React uses the server value (false) for the prerender and while
// hydrating it, then re-renders with true, so the sections mount right after hydration.
// Pages rendered only in the browser get true straight away.
const noSubscription = () => () => {};
const useSectionsReady = () => useSyncExternalStore(noSubscription, () => true, () => false);

export interface LandingPageProps {
  heroHeadline?: string;
}

export function LandingPage({ heroHeadline }: LandingPageProps = {}) {
  const showSections = useSectionsReady();
  // The footer waits for the last section, so it never shows up halfway down the page.
  const [sectionsComplete, setSectionsComplete] = useState(false);
  const onSectionsComplete = useCallback(() => setSectionsComplete(true), []);
  // Hydration is done once this runs, so the hero has already kept its prerendered look
  // and everything mounted from now on animates as usual (see lite-motion.tsx).
  useEffect(() => {
    document.getElementById('root')?.removeAttribute('data-prerendered');
  }, []);

  const placeholder = <div className="min-h-screen" aria-hidden="true" />;
  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/30 selection:text-primary">
      <Navbar />
      <main className="relative">
        <HeroSection headline={heroHeadline} />
        {showSections ? (
          <Suspense fallback={placeholder}>
            <BelowTheFold onComplete={onSectionsComplete} />
          </Suspense>
        ) : placeholder}
      </main>
      {sectionsComplete && (
        <Suspense fallback={null}>
          <Footer />
        </Suspense>
      )}
    </div>
  );
}
