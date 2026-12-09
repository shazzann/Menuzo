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
      <nav className={`fixed top-0 left-0 right-0 z-50 h-16 flex items-center border-b transition-colors duration-200 ${isScrolled ? 'bg-background/90 backdrop-blur-md border-border' : 'bg-transparent border-transparent'}`}>
        <div className="relative flex items-center justify-between px-4 max-w-7xl mx-auto w-full">
          <div className="flex items-center z-10">
            {/* Light Mode Logo */}
            <img 
              src="/Landing/opt/logo-light.webp" 
              alt="Menuzo" 
              width="320" 
              height="160" 
              className="h-8 w-auto cursor-pointer dark:hidden" 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} 
            />
            {/* Dark Mode Logo */}
            <img 
              src="/Landing/opt/logo-dark.webp" 
              alt="Menuzo" 
              width="320" 
              height="160" 
              className="h-8 w-auto cursor-pointer hidden dark:block" 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} 
            />
          </div>
          
          {/* Desktop Navigation - Truly Centered */}
          <div className="hidden md:flex items-center absolute left-1/2 -translate-x-1/2">
            <div className="flex items-center gap-8 text-sm text-muted-foreground">
              {navLinks.map((link) => (
                <a 
                  key={link.name}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className="hover:text-foreground transition-colors whitespace-nowrap"
                >
                  {link.name}
                </a>
              ))}
            </div>
          </div>

          <div className="hidden md:flex items-center gap-3 z-10">
            <ThemeToggle />

            {state.authChecking && !state.user ? (
              <div className="h-9 w-40 rounded-[10px] bg-muted" aria-label="Checking sign-in" />
            ) : state.user ? (
              <>
              <SwitchAccountButton />
              <Button
                size="sm"
                onClick={() => dispatch({ type: 'SET_VIEW', payload: 'user-dashboard' })}
                className="h-9 bg-primary text-primary-foreground hover:bg-primary/90 rounded-[10px] font-medium px-4 gap-2"
              >
                <LayoutDashboard className="w-4 h-4" strokeWidth={1.5} />
                Dashboard
              </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => dispatch({ type: 'SET_VIEW', payload: 'login' })}
                  className="h-9 font-normal text-muted-foreground hover:text-foreground hover:bg-transparent"
                >
                  Log in
                </Button>
                <Button
                  size="sm"
                  onClick={() => dispatch({ type: 'SET_VIEW', payload: 'signup' })}
                  className="h-9 bg-primary text-primary-foreground hover:bg-primary/90 rounded-[10px] font-medium px-4"
                >
                  Start free
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <button 
              className="p-2 text-foreground"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" strokeWidth={1.5} /> : <Menu className="w-5 h-5" strokeWidth={1.5} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-background md:hidden pt-20 px-6 pb-6 flex flex-col"
          >
            <div className="flex flex-col text-lg">
              {navLinks.map((link) => (
                <a 
                  key={link.name}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className="text-foreground hover:text-foreground/70 transition-colors py-3 border-b border-border"
                >
                  {link.name}
                </a>
              ))}
            </div>
            
            <div className="mt-auto flex flex-col gap-3">
              {state.authChecking && !state.user ? (
                <div className="h-11 w-full rounded-[10px] bg-muted" aria-label="Checking sign-in" />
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
                  className="h-12 bg-primary text-primary-foreground hover:bg-primary/90 rounded-[10px] font-medium gap-2 w-full"
                >
                  <LayoutDashboard className="w-4 h-4" strokeWidth={1.5} />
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
                    className="h-12 rounded-[10px] font-medium"
                  >
                    Log in
                  </Button>
                  <Button
                    size="lg"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      dispatch({ type: 'SET_VIEW', payload: 'signup' });
                    }}
                    className="h-12 bg-primary text-primary-foreground hover:bg-primary/90 rounded-[10px] font-medium"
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
