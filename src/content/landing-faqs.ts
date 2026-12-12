// The landing page FAQ. scripts/prerender.mjs also publishes these as FAQPage
// structured data, so search engines see exactly the questions shown on the page.
export const LANDING_FAQS: { q: string; a: string }[] = [
  {
    q: 'Do I need a credit card to sign up?',
    a: 'No. You can create and publish a menu on the Free plan without entering card details.'
  },
  {
    q: 'Can customers order and pay through the menu?',
    a: 'Not today. Menuzo is a digital menu, not an ordering or payment system. Guests browse the menu and place their orders with your staff.'
  },
  {
    q: 'How do I update my menu?',
    a: 'Edit a dish, change a price or mark an item sold out from your dashboard. The published menu updates, and your QR code stays the same.'
  },
  {
    q: 'Does it work offline?',
    a: 'Guests need an internet connection to open and browse the online menu.'
  },
  {
    q: 'Can I use my own domain name?',
    a: 'Custom menu links are available on eligible paid plans. The Free plan uses a Menuzo menu link.'
  }
];
