import { startTransition, useEffect, useState } from 'react';
import { whenIdle } from '@/lib/idle';
import { ProblemSolutionSection } from './ProblemSolutionSection';
import { FeaturesSection } from './FeaturesSection';
import { UseCasesSection } from './UseCasesSection';
import { HowItWorksSection } from './HowItWorksSection';
import { QRShowcaseSection } from './QRShowcaseSection';
import { AnalyticsSection } from './AnalyticsSection';
import { PricingSection } from './PricingSection';
import { FAQSection } from './FAQSection';
import { FinalCTASection } from './FinalCTASection';

export { Footer } from './Footer';

// Created once, so mounting the next section does not re-render the ones already there.
const sections = [
  <ProblemSolutionSection />,
  <FeaturesSection />,
  <UseCasesSection />,
  <HowItWorksSection />,
  <QRShowcaseSection />,
  <AnalyticsSection />,
  <PricingSection />,
  <FAQSection />,
  <FinalCTASection />,
];

/** Turns off content-visibility for the landing sections, so every one has its real height. */
function showAllSections() {
  document.documentElement.classList.add('cv-off');
}

export interface BelowTheFoldProps {
  /** Called once every section is in the page. */
  onComplete?: () => void;
}

/**
 * The landing sections under the hero, split out so they load after first paint.
 *
 * Mounting all nine at once blocked a slow phone's main thread for about half a
 * second right after the hero appeared, so they mount one per idle moment instead.
 * Each sits in a .cv-auto wrapper, so the browser skips layout and paint for the
 * ones that are off screen (see index.css). Off-screen sections then only have an
 * estimated height, so before any jump to an anchor the real layout is switched back
 * on (showAllSections); otherwise the jump would land in the wrong place.
 */
export function BelowTheFold({ onComplete }: BelowTheFoldProps) {
  // Opened at an anchor (e.g. /#pricing): mount everything at once so the target exists.
  const [count, setCount] = useState(() => (window.location.hash ? sections.length : 1));

  useEffect(() => {
    if (count >= sections.length) {
      onComplete?.();
      return;
    }
    // A transition lets React split the render into short slices instead of one long task.
    return whenIdle(() => startTransition(() => setCount(c => c + 1)), 500);
  }, [count, onComplete]);

  // Scroll to the anchor once the section exists, since it was not in the page
  // when the browser looked.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    showAllSections();
    document.getElementById(id)?.scrollIntoView();
  }, []);

  // In-page links (navbar, footer) measure where their section is; make that real first.
  // Capture phase, so this runs before the link's own click handler.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('a[href^="#"]')) showAllSections();
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return (
    <>
      {sections.slice(0, count).map((section, i) => (
        <div key={i} className="cv-auto">{section}</div>
      ))}
    </>
  );
}
