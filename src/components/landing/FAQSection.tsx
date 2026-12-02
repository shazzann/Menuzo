import { useState } from 'react';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { FREE_PLAN_LIMITS, PLUS_GRACE_DAYS, PLUS_PLAN_LIMITS } from '@/lib/subscription';
import { getPublicEmailUrl, getPublicWhatsAppUrl } from '@/lib/contact';
import { FinalCTASection } from '@/components/landing/FinalCTASection';

const faqs = [
  {
    q: 'Do printed QR codes need replacing when prices or dishes change?',
    a: 'Never. Your printed PNG or SVG QR code keeps the same link while price edits and Sold out toggles update immediately online.',
  },
  {
    q: 'Do customers need to download an app to view the menu?',
    a: 'No app is required. Guests scan your table QR code and browse your menu directly in their phone browser while ordering with your staff as usual.',
  },
  {
    q: 'Are multiple categories and portion sizes supported?',
    a: `Yes. Free supports up to ${FREE_PLAN_LIMITS.categories} categories and Plus supports ${PLUS_PLAN_LIMITS.categories}, with optional Regular/Large portion pricing under individual dishes.`,
  },
  {
    q: 'What happens if my menu grows beyond the Free plan?',
    a: `Start free with up to ${FREE_PLAN_LIMITS.items} items and ${FREE_PLAN_LIMITS.categories} categories—no card required. Upgrade to Plus anytime for ${PLUS_PLAN_LIMITS.items} items and ${PLUS_PLAN_LIMITS.categories} categories, with a ${PLUS_GRACE_DAYS}-day grace period if a paid plan expires.`,
  },
  {
    q: 'How do custom themes, QR styling, and custom URLs work?',
    a: 'Free plans include 5 preset themes and a standard square QR code. Plus adds custom brand colors, rounded QR patterns with your logo, and a custom URL.',
  },
  {
    q: 'Can I track menu visits and QR scans?',
    a: 'Yes. Free accounts show basic view counts, and Plus adds 7-day and 30-day charts separating total menu views from QR scans.',
  },
  {
    q: 'How can I contact Menuzo?',
    a: 'Select Contact sales in Pricing or Support in the footer to reach our team via WhatsApp or email (menuzoapp@gmail.com).',
  },
];

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const supportHref =
    getPublicWhatsAppUrl('Hello Menuzo, I have a question about digital menus for my restaurant.') ||
    getPublicEmailUrl('Menuzo Question');

  return (
    <section id="faq" className="bg-[#F6F5F1] dark:bg-[#111317]">
      <div className="landing-section">
        <div className="landing-container grid grid-cols-1 lg:grid-cols-[0.75fr_1.25fr] gap-8 lg:gap-12 items-start">
          {/* Left: Editorial Intro & Direct Support */}
          <div className="max-w-sm">
            <span className="inline-block text-xs font-mono uppercase tracking-wider text-[#C2530A] dark:text-primary mb-2">
              FAQ
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground mb-3">
              Common questions, answered clearly
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed mb-5">
              Everything restaurant and café owners ask before putting Menuzo on their tables.
            </p>
            <a
              href={supportHref}
              target={supportHref.startsWith('http') ? '_blank' : undefined}
              rel={supportHref.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#C2530A] dark:text-primary hover:underline min-h-[44px] sm:min-h-0"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              Ask our team directly
            </a>
          </div>

          {/* Right: Clean Accordion */}
          <div className="w-full border-t border-border bg-card rounded-2xl border px-5 sm:px-6">
            {faqs.map((faq, index) => {
              const isOpen = openIndex === index;
              const panelId = `landing-faq-panel-${index}`;
              const buttonId = `landing-faq-trigger-${index}`;

              return (
                <div key={faq.q} className="border-b border-border last:border-b-0">
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(isOpen ? null : index)}
                      className="w-full min-h-[52px] py-4 flex items-center justify-between gap-4 text-left text-sm sm:text-base font-medium text-foreground hover:text-[#C2530A] dark:hover:text-primary transition-colors cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-muted-foreground transition-transform duration-150 ${
                          isOpen ? 'rotate-180 text-primary' : ''
                        }`}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="pb-4 text-sm text-muted-foreground leading-relaxed"
                    >
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <FinalCTASection />
    </section>
  );
}
