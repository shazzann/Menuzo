import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { SectionHeader } from './SectionHeader';

const FAQS = [
  {
    q: 'Do I need a credit card to sign up?',
    a: 'No. You can create and publish a menu on the Free plan without entering card details.',
  },
  {
    q: 'Can customers order and pay through the menu?',
    a: 'Not today. Menuzo is a digital menu, not an ordering or payment system. Guests browse the menu and place their orders with your staff.',
  },
  {
    q: 'How do I update my menu?',
    a: 'Edit a dish, change a price or mark an item sold out from your dashboard. The published menu updates, and your QR code stays the same.',
  },
  {
    q: 'Does it work offline?',
    a: 'Guests need an internet connection to open and browse the online menu.',
  },
  {
    q: 'Can I use my own domain name?',
    a: 'Custom menu links are available on eligible paid plans. The Free plan uses a Menuzo menu link.',
  },
];

export function FAQSection() {
  return (
    <section id="faq" className="py-12 md:py-20 lg:py-24 px-4">
      <div className="max-w-3xl mx-auto">
        <SectionHeader label="FAQ" title="Common questions" className="mb-8 md:mb-12" />

        <Accordion type="single" collapsible className="w-full border-t border-border">
          {FAQS.map((faq, i) => (
            <AccordionItem key={faq.q} value={`item-${i}`} className="border-border">
              <AccordionTrigger className="py-5 text-left text-base md:text-lg font-medium hover:no-underline hover:text-foreground/80 transition-colors">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="pb-5 text-base leading-relaxed text-muted-foreground">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
