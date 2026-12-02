import { Banknote, QrCode, Smartphone } from 'lucide-react';
import { LANDING_PROOF_ITEMS } from '@/data/landingProof';
import { Card } from '@/components/ui/card';

export function ProofSection() {
  if (LANDING_PROOF_ITEMS.length > 0) {
    return (
      <section id="trust" className="landing-section bg-background border-b border-border">
        <div className="landing-container">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Built for the way restaurants work
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {LANDING_PROOF_ITEMS.map((item) => (
              <Card key={item.id} className="p-6 rounded-2xl border-border bg-card shadow-xs flex flex-col justify-between gap-5">
                <div>
                  {item.logoUrl && (
                    <img
                      src={item.logoUrl}
                      alt={`${item.restaurantName} logo`}
                      width={120}
                      height={32}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="h-7 w-auto object-contain mb-4"
                    />
                  )}
                  <blockquote className="text-base text-foreground leading-relaxed">
                    “{item.quote}”
                  </blockquote>
                </div>

                <footer className="pt-4 border-t border-border flex items-center gap-3">
                  {item.photoUrl && (
                    <img
                      src={item.photoUrl}
                      alt={item.authorName}
                      width={40}
                      height={40}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-10 h-10 rounded-xl object-cover shrink-0 border border-border"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{item.authorName}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {[item.authorRole, item.restaurantName, item.city].filter(Boolean).join(', ')}
                    </p>
                  </div>
                </footer>
              </Card>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="trust"
      className="bg-muted/35 dark:bg-[#111317] border-b border-border py-4 sm:py-5"
    >
      <div className="landing-container">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
          <div className="flex items-center gap-3 py-2.5 sm:py-1 sm:pr-5">
            <img
              src="/Landing/spice-garden-kitchen-logo.webp"
              alt="Spice Garden Kitchen"
              width={32}
              height={32}
              loading="lazy"
              className="w-8 h-8 rounded-lg border border-border bg-white object-contain p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                Live sample
              </p>
              <p className="text-sm font-medium text-foreground truncate">
                Spice Garden Kitchen
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 py-2.5 sm:py-1 sm:px-5">
            <Smartphone className="w-4 h-4 text-[#C2530A] dark:text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">Instant browser menu</p>
              <p className="text-xs text-muted-foreground">No app install for guests</p>
            </div>
          </div>

          <div className="flex items-center gap-3 py-2.5 sm:py-1 sm:px-5">
            <QrCode className="w-4 h-4 text-[#C2530A] dark:text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">Permanent table QR</p>
              <p className="text-xs text-muted-foreground">Update prices without reprints</p>
            </div>
          </div>

          <div className="flex items-center gap-3 py-2.5 sm:py-1 sm:pl-5">
            <Banknote className="w-4 h-4 text-[#C2530A] dark:text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">0% order commission</p>
              <p className="text-xs text-muted-foreground">Flat LKR plans, free to start</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
