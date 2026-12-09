import { useEffect } from 'react';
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

/** The landing sections under the hero, split out so they load after first paint. */
export function BelowTheFold() {
  // If the page was opened at an anchor (e.g. /#pricing), scroll there once the
  // section exists, since it was not in the page when the browser looked.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  return (
    <>
      <ProblemSolutionSection />
      <FeaturesSection />
      <UseCasesSection />
      <HowItWorksSection />
      <QRShowcaseSection />
      <AnalyticsSection />
      <PricingSection />
      <FAQSection />
      <FinalCTASection />
    </>
  );
}
