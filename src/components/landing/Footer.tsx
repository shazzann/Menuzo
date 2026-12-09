import { Globe } from 'lucide-react';
import { useApp } from '@/store';

export function Footer() {
  const { dispatch } = useApp();

  const handleNavigate = (view: 'terms' | 'privacy' | 'contact' | 'about') => {
    dispatch({ type: 'SET_VIEW', payload: view });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="py-12 md:py-16 px-4 border-t border-border bg-background text-foreground">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">
          <div className="col-span-2 lg:col-span-2">
            {/* Light Mode Logo */}
            <img loading="lazy" decoding="async" src="/Landing/opt/logo-light.webp" alt="Menuzo" width="320" height="160" className="h-8 w-auto mb-4 dark:hidden" />
            {/* Dark Mode Logo */}
            <img loading="lazy" decoding="async" src="/Landing/opt/logo-dark.webp" alt="Menuzo" width="320" height="160" className="h-8 w-auto mb-4 hidden dark:block" />
            <p className="text-sm text-muted-foreground max-w-xs">
              QR menus for cafés and restaurants in Sri Lanka
            </p>
          </div>
          
          <div>
            <h4 className="text-sm font-medium mb-4">Product</h4>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li><a href="#features" className="hover:text-foreground transition-colors">Features</a></li>
              <li><a href="#how-it-works" className="hover:text-foreground transition-colors">How it works</a></li>
              <li><a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a></li>
              <li><a href="#faq" className="hover:text-foreground transition-colors">FAQ</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="text-sm font-medium mb-4">Resources</h4>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li><a href="#faq" className="hover:text-foreground transition-colors">Help center</a></li>
              <li><a href="/qr-menu" className="hover:text-foreground transition-colors">QR menus</a></li>
              <li><a href="/digital-menu" className="hover:text-foreground transition-colors">Digital menus</a></li>
              <li><a href="/restaurant-menu" className="hover:text-foreground transition-colors">Restaurant guide</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="text-sm font-medium mb-4">Company</h4>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li>
                <button 
                  type="button" 
                  onClick={() => handleNavigate('about')}
                  className="hover:text-foreground transition-colors text-left"
                >
                  About Us
                </button>
              </li>
              <li>
                <button 
                  type="button" 
                  onClick={() => handleNavigate('contact')}
                  className="hover:text-foreground transition-colors text-left"
                >
                  Contact
                </button>
              </li>
              <li><a href="/brand-book" className="hover:text-foreground transition-colors">Brand book</a></li>
            </ul>
          </div>
        </div>
        
        <div className="pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>
            © {new Date().getFullYear()} Menuzo. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <button 
              type="button" 
              onClick={() => handleNavigate('terms')}
              className="hover:text-foreground transition-colors"
            >
              Terms & Conditions
            </button>
            <button 
              type="button" 
              onClick={() => handleNavigate('privacy')}
              className="hover:text-foreground transition-colors"
            >
              Privacy Policy
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Globe className="w-4 h-4" strokeWidth={1.5} />
              Sri Lanka (LKR)
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
