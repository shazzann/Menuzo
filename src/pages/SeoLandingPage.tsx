import { LandingPage } from './LandingPage';
import { useApp } from '@/store';
import { useEffect } from 'react';

// Keep titles and descriptions in step with STATIC_PAGES in api/_lib/seo.js, which the
// server sends to search engines.
const SEO_CONTENT = {
  'seo-qr-menu': {
    title: 'QR Code Menu for Restaurants in Sri Lanka | Menuzo',
    description: 'Create a QR code menu for your restaurant or café in Sri Lanka. Guests scan and see your latest dishes and prices, with no app to install. Start free.',
    h1: 'The Best QR Menu for Restaurants',
    path: '/qr-menu',
  },
  'seo-digital-menu': {
    title: 'Digital Menu for Cafés & Restaurants in Sri Lanka | Menuzo',
    description: 'Replace printed menus with a digital menu your guests open on their phones. Add photos, change prices and mark dishes sold out instantly. Start free.',
    h1: 'Digital Restaurant Menus Made Simple',
    path: '/digital-menu',
  },
  'seo-restaurant-menu': {
    title: 'Online Restaurant Menu Maker for Sri Lanka | Menuzo',
    description: 'Make an online restaurant menu with photos, categories and prices in LKR, then share it with one QR code. Manage everything from one dashboard.',
    h1: 'Modern Restaurant Menu Solution',
    path: '/restaurant-menu',
  },
};

export function SeoLandingPage() {
  const { state } = useApp();
  const currentSeoKey = state.currentView as keyof typeof SEO_CONTENT;
  const seo = SEO_CONTENT[currentSeoKey];

  useEffect(() => {
    if (!seo) return;
    document.title = seo.title;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', seo.description);
    }

    const canonical = document.querySelector('link[rel="canonical"]');
    const prevCanonical = canonical?.getAttribute('href') || 'https://menuzo.lk/';
    if (canonical) {
      canonical.setAttribute('href', `https://menuzo.lk${seo.path}`);
    }

    return () => {
      if (canonical) {
        canonical.setAttribute('href', prevCanonical);
      }
    };
  }, [seo]);

  return <LandingPage heroHeadline={seo?.h1} />;
}
