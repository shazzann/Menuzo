import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApp } from '@/store';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { motion, AnimatePresence } from './lite-motion';
import { LayoutDashboard } from 'lucide-react';
import { SwitchAccountButton } from '@/components/shared/SwitchAccountButton';

export function Navbar() {
  const { state, dispatch } = useApp();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Features', href: '#features' },
    { name: 'How it Works', href: '#how-it-works' },
    { name: 'Pricing', href: '#pricing' },
    { name: 'FAQ', href: '#faq' },
  ];

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (state.currentView !== 'landing' && href.startsWith('#')) {
      dispatch({ type: 'SET_VIEW', payload: 'landing' });
      setTimeout(() => {
        const element = document.querySelector(href);
        if (element) {
          const offset = 80;
          const elementPosition = element.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({
            top: elementPosition - offset,
            behavior: 'smooth'
          });
        }
      }, 50);
      return;
    }
    const element = document.querySelector(href);
    if (element) {
      const offset = 80;
      const elementPosition = element.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: elementPosition - offset,
        behavior: 'smooth'
      });
    }
  };

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? 'bg-background/80 backdrop-blur-lg border-b border-border py-2' : 'bg-transparent py-4'}`}>
        <div className="relative flex items-center justify-between px-4 max-w-7xl mx-auto w-full">
          <div className="flex items-center z-10">
            {/* Light Mode Logo. The 240px files are plenty for a 32px-tall logo on a 3x screen. */}
            <img 
              src="/logo/logo-light-sm.webp" srcSet="/logo/logo-light-xs.webp 128w, /logo/logo-light-sm.webp 240w" sizes="64px" 
              alt="Menuzo" 
              width="240" 
              height="120" 
              className="h-8 w-auto cursor-pointer dark:hidden" 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} 
            />
            {/* Dark Mode Logo. Lazy, so light-mode visitors never download it while it is hidden. */}
            <img 
              src="/logo/logo-dark-sm.webp" srcSet="/logo/logo-dark-xs.webp 128w, /logo/logo-dark-sm.webp 240w" sizes="64px" 
              alt="Menuzo" 
              loading="lazy"
              width="240" 
              height="120" 
              className="h-8 w-auto cursor-pointer hidden dark:block" 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} 
            />
          </div>
          
          {/* Desktop Navigation - Truly Centered */}
          <div className="hidden md:flex items-center absolute left-1/2 -translate-x-1/2">
            <div className="flex items-center gap-6 lg:gap-8 text-sm font-medium text-muted-foreground">
              {navLinks.map((link) => (
                <a 
                  key={link.name}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className="hover:text-primary transition-colors whitespace-nowrap"
                >
                  {link.name}
                </a>
              ))}
            </div>
          </div>

          <div className="hidden md:flex items-center gap-3 z-10">
            <ThemeToggle />

            {state.authChecking && !state.user ? (
              <div className="h-9 w-40 rounded-[14px] bg-muted/60 animate-pulse" aria-label="Checking sign-in" />
            ) : state.user ? (
              <>
              <SwitchAccountButton />
              <Button
                size="sm"
                onClick={() => dispatch({ type: 'SET_VIEW', payload: 'user-dashboard' })}
                className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-[14px] font-semibold px-5 shadow-lg shadow-primary/20 gap-2"
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => dispatch({ type: 'SET_VIEW', payload: 'login' })}
                  className="font-medium"
                >
                  Log in
                </Button>
                <Button
                  size="sm"
                  onClick={() => dispatch({ type: 'SET_VIEW', payload: 'signup' })}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-[14px] font-semibold px-5 shadow-lg shadow-primary/20"
                >
                  Start Free
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <button 
              className="p-2 text-foreground"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-background/95 backdrop-blur-xl md:hidden pt-24 px-6 pb-6 flex flex-col"
          >
            <div className="flex flex-col gap-6 text-lg font-medium">
              {navLinks.map((link) => (
                <a 
                  key={link.name}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className="text-foreground hover:text-primary transition-colors py-2 border-b border-border/50"
                >
                  {link.name}
                </a>
              ))}
            </div>
            
            <div className="mt-auto flex flex-col gap-4 pt-6 border-t border-border/50">
              {state.authChecking && !state.user ? (
                <div className="h-11 w-full rounded-[14px] bg-muted/60 animate-pulse" aria-label="Checking sign-in" />
              ) : state.user ? (
                <>
                <p className="text-sm text-muted-foreground break-all">{state.user.email}</p>
                <SwitchAccountButton />
                <Button
                  size="lg"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    dispatch({ type: 'SET_VIEW', payload: 'user-dashboard' });
                  }}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-[14px] font-semibold shadow-lg shadow-primary/20 gap-2 w-full"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Go to Dashboard
                </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      dispatch({ type: 'SET_VIEW', payload: 'login' });
                    }}
                    className="rounded-[14px] font-semibold"
                  >
                    Log in
                  </Button>
                  <Button
                    size="lg"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      dispatch({ type: 'SET_VIEW', payload: 'signup' });
                    }}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-[14px] font-semibold shadow-lg shadow-primary/20"
                  >
                    Start for free
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
