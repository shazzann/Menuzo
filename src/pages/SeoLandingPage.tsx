import { LandingPage } from './LandingPage';
import { useApp } from '@/store';
import { useEffect } from 'react';

const SEO_CONTENT = {
  'seo-qr-menu': {
    title: 'Menuzo | QR Menu for Restaurants',
    description: 'Create beautiful, contactless QR menus for your restaurant. Update items instantly and give customers a modern dining experience.',
    h1: 'The Best QR Menu for Restaurants',
    path: '/qr-menu',
  },
  'seo-digital-menu': {
    title: 'Menuzo | Digital Restaurant Menus',
    description: 'Replace your printed menus with a stunning digital restaurant menu. Boost sales with photos and instant updates.',
    h1: 'Digital Restaurant Menus Made Simple',
    path: '/digital-menu',
  },
  'seo-restaurant-menu': {
    title: 'Menuzo | Modern Restaurant Menu Solution',
    description: 'The complete digital menu solution for modern restaurants. Manage food items, pricing, and QR codes from one dashboard.',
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
