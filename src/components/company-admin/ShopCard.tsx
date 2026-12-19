import { Clock, Eye, MapPin } from 'lucide-react';
import type { ManagedShop } from '@/types';
import { getShopThemeStyles } from '@/lib/themeUtils';
import { planLabel } from '@/lib/subscription';

// Solid pills so the status stays readable on any shop theme.
const statusStyles: Record<string, string> = {
  active: 'bg-emerald-600 text-white',
  expired: 'bg-amber-600 text-white',
  suspended: 'bg-red-700 text-white',
};

const statusLabels: Record<string, string> = { active: 'Active', expired: 'Expired', suspended: 'Suspended' };


export function ShopStatusBadge({ status }: { status: ManagedShop['status'] }) {
  return (
    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shadow-sm ring-1 ring-white/60 ${statusStyles[status] ?? statusStyles.expired}`}>
      {statusLabels[status] ?? status}
    </span>
  );
}

export function ShopPlanBadge({ plan }: { plan: string }) {
  return (
    <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-card text-card-foreground border border-border">
      {planLabel(plan)}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-center p-2 rounded-lg bg-card text-card-foreground">
      <p className="text-xs text-[hsl(var(--shop-surface-muted))]">{label}</p>
      <p className="text-sm font-semibold">{value.toLocaleString()}</p>
    </div>
  );
}

interface ShopCardProps {
  shop: ManagedShop;
  onView: (shop: ManagedShop) => void;
}

/** A shop in Shop Management, drawn in that shop's own theme colours. */
export function ShopCard({ shop, onView }: ShopCardProps) {
  return (
    <div
      className="group bg-background text-foreground border border-border/50 rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-xl hover:shadow-primary/20"
      style={getShopThemeStyles(shop.theme)}
    >
      <div className="relative h-24 bg-gradient-to-br from-primary/20 to-primary/5">
        {shop.banner && (
          <img src={shop.banner} alt="" className="absolute inset-0 w-full h-full object-cover opacity-80 mix-blend-overlay" />
        )}
        <div className="absolute top-3 right-3 z-10">
          <ShopStatusBadge status={shop.status} />
        </div>
        <div className="absolute -bottom-6 left-4 z-10">
          {shop.logo ? (
            <div className="w-14 h-14 rounded-xl shadow-lg border-4 border-card overflow-hidden bg-card">
              <img src={shop.logo} alt={`${shop.name} logo`} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-14 h-14 rounded-xl flex items-center justify-center text-primary-foreground text-lg font-bold shadow-lg border-4 border-card bg-primary">
              {shop.name.charAt(0)}
            </div>
          )}
        </div>
      </div>

      <div className="pt-8 px-4 pb-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="min-w-0">
            <h3 className="font-semibold text-sm truncate">{shop.name}</h3>
            <p className="text-xs text-muted-foreground truncate">{shop.owner}</p>
          </div>
          <ShopPlanBadge plan={shop.plan} />
        </div>

        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-3">
          <MapPin className="w-3 h-3 shrink-0" />
          <span className="truncate">{shop.location}</span>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-3">
          <Stat label="Monthly Views" value={shop.monthlyViews ?? 0} />
          <Stat label="Items" value={shop.menuItems} />
          <Stat label="Categories" value={shop.categories ?? 0} />
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mb-3">
          <Clock className="w-3 h-3" />
          Expires: {shop.expiresAt}
        </div>

        <div className="pt-3 border-t border-border/50">
          <button
            onClick={() => onView(shop)}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium transition-colors hover:brightness-110"
          >
            <Eye className="w-3.5 h-3.5" /> View
          </button>
        </div>
      </div>
    </div>
  );
}
