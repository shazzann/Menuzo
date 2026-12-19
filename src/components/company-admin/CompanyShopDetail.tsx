import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '@/store';
import {
  ArrowLeft, MapPin, Phone, Mail, Eye, QrCode, Users, Calendar, CreditCard, Share2,
  BarChart3, UtensilsCrossed, Image as ImageIcon, LogIn, Tag, EyeOff, Star, Layers,
  RefreshCw, Monitor, Smartphone, Tablet, HelpCircle,
} from 'lucide-react';
import { getShopThemeStyles, isBrandTheme } from '@/lib/themeUtils';
import { planLabel } from '@/lib/subscription';
import { shopCardExpiry, shopCardPlan, shopCardStatus } from '@/lib/shop-cards';
import { ANALYTICS_RANGE_LABELS, summarizeShopViews, type AnalyticsRange } from '@/lib/shopAnalytics';
import { formatPaymentAmount } from '@/lib/billing';
import {
  activityLabel, describeUserAgent, formatDateTime, formatDay, shopMenuUrl,
  type AdminShopActivity, type AdminShopDetails,
} from '@/lib/shop-details';
import { CompanyBillingService, companyBillingError } from '@/services/company-billing.service';
import type { AdminPaymentRequest } from '@/types/company-billing';
import { ShopPlanBadge, ShopStatusBadge } from './ShopCard';

type TabId = 'overview' | 'subscription' | 'analytics' | 'menu' | 'media' | 'logins';

const tabs: { id: TabId; label: string; icon: ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <Eye className="w-4 h-4" /> },
  { id: 'subscription', label: 'Subscription', icon: <CreditCard className="w-4 h-4" /> },
  { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'menu', label: 'Menu Stats', icon: <UtensilsCrossed className="w-4 h-4" /> },
  { id: 'media', label: 'Media', icon: <ImageIcon className="w-4 h-4" /> },
  { id: 'logins', label: 'Login Stats', icon: <LogIn className="w-4 h-4" /> },
];

const paymentStatus: Record<string, { label: string; className: string }> = {
  approved: { label: 'Accepted', className: 'bg-emerald-600 text-white' },
  pending: { label: 'Pending', className: 'bg-amber-600 text-white' },
  rejected: { label: 'Rejected', className: 'bg-red-700 text-white' },
};

function Loading({ text }: { text: string }) {
  return <p role="status" className="py-10 text-center text-sm text-muted-foreground">{text}</p>;
}

function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm">
      <p className="text-red-500">{message}</p>
      <button onClick={onRetry} className="mt-3 rounded-lg bg-muted px-3 py-1.5 text-xs font-medium hover:bg-muted/70">Try again</button>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-xl bg-muted p-6 text-center text-sm text-[hsl(var(--shop-surface-muted))]">{text}</p>;
}

/** A label and value on a card surface. */
function InfoRow({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-muted p-3 text-card-foreground">
      <div className="text-[hsl(var(--shop-surface-muted))]">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs text-[hsl(var(--shop-surface-muted))]">{label}</p>
        <p className="break-words text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

function StatBox({ icon, label, value, note }: { icon: ReactNode; label: string; value: ReactNode; note?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-muted p-4 text-card-foreground">
      <div className="text-primary">{icon}</div>
      <div>
        <p className="text-lg font-bold">{value}</p>
        <p className="text-xs text-[hsl(var(--shop-surface-muted))]">{label}</p>
        {note && <p className="text-[11px] text-[hsl(var(--shop-surface-muted))]">{note}</p>}
      </div>
    </div>
  );
}

function SubscriptionTab({ shopId, details }: { shopId: string; details: AdminShopDetails }) {
  const [payments, setPayments] = useState<AdminPaymentRequest[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const sub = details.subscription;
  const plan = shopCardPlan(sub.plan);
  const isFree = plan === 'free';

  useEffect(() => {
    let cancelled = false;
    CompanyBillingService.shopBilling(shopId, 'all', 0)
      .then(data => { if (!cancelled) { setPayments(data.payments.rows); setTotal(data.payments.total); setError(''); } })
      .catch(err => { if (!cancelled) setError(companyBillingError(err)); });
    return () => { cancelled = true; };
  }, [shopId, version]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <InfoRow icon={<CreditCard className="w-4 h-4" />} label="Plan" value={planLabel(plan)} />
        <InfoRow icon={<Calendar className="w-4 h-4" />} label={isFree ? 'On Free since' : 'Start date'}
          value={isFree ? formatDay(details.owner.joined_at ?? details.shop.created_at) : formatDay(sub.period_start, 'Not recorded')} />
        <InfoRow icon={<Calendar className="w-4 h-4" />} label="Expiry date" value={shopCardExpiry({ subscription_plan: sub.plan, subscription_expires_at: sub.expires_at })} />
        <InfoRow icon={<Eye className="w-4 h-4" />} label="Status" value={<ShopStatusBadge status={shopCardStatus({ subscription_plan: sub.plan, subscription_status: sub.status, subscription_expires_at: sub.expires_at })} />} />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold">Payment history</h4>
          {payments && total > payments.length && (
            <span className="text-xs text-muted-foreground">Latest {payments.length} of {total}</span>
          )}
        </div>
        {error ? <ErrorBox message={error} onRetry={() => { setError(''); setPayments(null); setVersion(v => v + 1); }} />
          : !payments ? <Loading text="Loading payments…" />
          : payments.length === 0 ? <Empty text="No payments from this shop yet." />
          : (
            <div className="overflow-x-auto rounded-xl bg-muted text-card-foreground">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[hsl(var(--shop-surface-border))] text-left text-xs text-[hsl(var(--shop-surface-muted))]">
                    <th className="px-3 py-2 font-medium">Reference</th>
                    <th className="px-3 py-2 font-medium">Date</th>
                    <th className="px-3 py-2 font-medium">Plan</th>
                    <th className="px-3 py-2 font-medium">Amount</th>
                    <th className="px-3 py-2 font-medium">Method</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map(payment => {
                    const status = paymentStatus[payment.status] ?? paymentStatus.pending;
                    return (
                      <tr key={payment.id} className="border-b border-[hsl(var(--shop-surface-border))] last:border-0">
                        <td className="px-3 py-2 font-mono text-xs break-all">{payment.transfer_reference}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{formatDay(payment.transferred_on || payment.created_at)}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{planLabel(payment.plan_slug || 'plus')} · {payment.period_label}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{formatPaymentAmount(Number(payment.amount), payment.currency)}</td>
                        <td className="px-3 py-2 whitespace-nowrap">Bank transfer</td>
                        <td className="px-3 py-2">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${status.className}`}>{status.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
      </div>
    </div>
  );
}

function AnalyticsTab({ details }: { details: AdminShopDetails }) {
  const [range, setRange] = useState<AnalyticsRange>('week');
  const summary = summarizeShopViews(details.daily_stats, range);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Date range">
        {(Object.keys(ANALYTICS_RANGE_LABELS) as AnalyticsRange[]).map(key => (
          <button
            key={key}
            onClick={() => setRange(key)}
            aria-pressed={range === key}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${range === key ? 'bg-primary text-primary-foreground' : 'bg-muted text-card-foreground hover:bg-muted/70'}`}
          >
            {ANALYTICS_RANGE_LABELS[key]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <StatBox icon={<Eye className="w-5 h-5" />} label="Page views" value={summary.views.toLocaleString()} />
        <StatBox icon={<QrCode className="w-5 h-5" />} label="QR scans" value={summary.qrScans.toLocaleString()} />
      </div>
      <div className="rounded-xl bg-muted p-3 text-card-foreground">
        <p className="mb-2 text-xs text-[hsl(var(--shop-surface-muted))]">Daily page views and QR scans (Sri Lanka time)</p>
        <div className="h-64 w-full min-w-0" role="img" aria-label={`Daily page views and QR scans, ${ANALYTICS_RANGE_LABELS[range]}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary.data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="hsl(var(--shop-surface-border))" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'hsl(var(--shop-surface-muted))' }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={12} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--shop-surface-muted))' }} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'hsl(var(--shop-surface-border))', opacity: 0.4 }}
                contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--shop-surface-border))', borderRadius: 8, fontSize: 12, color: 'hsl(var(--card-foreground))' }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="views" name="Page views" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
              <Bar dataKey="qrScans" name="QR scans" fill="hsl(var(--shop-surface-muted))" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <table className="sr-only">
          <caption>Daily page views and QR scans</caption>
          <thead><tr><th>Date</th><th>Page views</th><th>QR scans</th></tr></thead>
          <tbody>{summary.data.map(day => <tr key={day.date}><th>{day.date}</th><td>{day.views}</td><td>{day.qrScans}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

function DeviceIcon({ device }: { device: string }) {
  const className = 'w-5 h-5';
  if (device === 'Mobile') return <Smartphone className={className} />;
  if (device === 'Tablet') return <Tablet className={className} />;
  if (device === 'Desktop') return <Monitor className={className} />;
  return <HelpCircle className={className} />;
}

function LoginStatsTab({ shopId }: { shopId: string }) {
  const [data, setData] = useState<AdminShopActivity | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    CompanyBillingService.shopActivity(shopId)
      .then(result => { if (!cancelled) { setData(result); setError(''); } })
      .catch(err => { if (!cancelled) setError(companyBillingError(err)); });
    return () => { cancelled = true; };
  }, [shopId, version]);

  if (error) return <ErrorBox message={error} onRetry={() => { setError(''); setData(null); setVersion(v => v + 1); }} />;
  if (!data) return <Loading text="Loading sign-ins and activity…" />;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="space-y-3">
        <div>
          <h4 className="text-sm font-semibold">Login history</h4>
          <p className="text-xs text-muted-foreground">Owner sign-ins in the last 30 days, newest first</p>
        </div>
        {data.logins.length === 0 ? <Empty text="No sign-ins recorded in the last 30 days." /> : (
          <ul className="space-y-2">
            {data.logins.map((login, index) => {
              const info = describeUserAgent(login.user_agent);
              const software = [info.browser, info.os].filter(Boolean).join(' on ');
              return (
                <li key={`${login.at}-${index}`} className="flex items-center gap-3 rounded-xl bg-muted p-3 text-card-foreground">
                  <div className="text-[hsl(var(--shop-surface-muted))]"><DeviceIcon device={info.device} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{formatDateTime(login.at)}</p>
                    <p className="text-xs text-[hsl(var(--shop-surface-muted))]">
                      {info.device === 'Unknown' ? 'Unknown device' : info.device}{software ? ` · ${software}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">Success</span>
                    {login.active && <span className="text-[11px] text-[hsl(var(--shop-surface-muted))]">Still signed in</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-[11px] text-muted-foreground">
          Owners sign in with Google, so failed attempts happen at Google and are not recorded here.
        </p>
      </section>

      <section className="space-y-3">
        <div>
          <h4 className="text-sm font-semibold">Activity history</h4>
          <p className="text-xs text-muted-foreground">Menu, shop, subscription and payment changes in the last 30 days</p>
        </div>
        {data.activity.length === 0 ? <Empty text="No activity recorded in the last 30 days." /> : (
          <ul className="space-y-2">
            {data.activity.map((event, index) => (
              <li key={`${event.at}-${index}`} className="rounded-xl bg-muted p-3 text-card-foreground">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm">{event.description}</p>
                  <span className="shrink-0 rounded-full border border-[hsl(var(--shop-surface-border))] px-2 py-0.5 text-[11px] font-medium">
                    {activityLabel(event.type)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[hsl(var(--shop-surface-muted))]">
                  {formatDateTime(event.at)}
                  {event.details?.by === 'owner' ? ' · by owner' : event.details?.by === 'admin' ? ' · by admin' : ''}
                  {typeof event.details?.reference === 'string' ? ` · Ref ${event.details.reference}` : ''}
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="text-[11px] text-muted-foreground">
          Menu and shop edits are recorded since activity logging was added in Dec 2026. Payments and subscription changes include earlier records.
        </p>
      </section>
    </div>
  );
}

export function CompanyShopDetail() {
  const { state, dispatch } = useApp();
  const shop = state.selectedManagedShop;
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [details, setDetails] = useState<AdminShopDetails | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const shopId = shop?.id;

  useEffect(() => {
    if (!shopId) return;
    let cancelled = false;
    CompanyBillingService.shopDetails(shopId)
      .then(data => { if (!cancelled) { setDetails(data); setError(''); } })
      .catch(err => { if (!cancelled) setError(companyBillingError(err)); });
    return () => { cancelled = true; };
  }, [shopId, version]);

  if (!shop) return null;

  const retry = () => { setError(''); setDetails(null); setVersion(v => v + 1); };
  const sub = details?.subscription;
  const status = sub ? shopCardStatus({ subscription_plan: sub.plan, subscription_status: sub.status, subscription_expires_at: sub.expires_at }) : shop.status;
  const plan = sub ? shopCardPlan(sub.plan) : shop.plan;
  const location = details?.shop.location?.trim() || 'No location';
  const ownerName = details?.owner.name || (details?.owner.email ? details.owner.email.split('@')[0] : shop.owner);
  const monthViews = details ? summarizeShopViews(details.daily_stats, 'month').views : null;

  const share = async () => {
    const url = shopMenuUrl(details?.shop.menu_slug, window.location.origin);
    if (!url) { toast.error('This shop has no public menu link yet.'); return; }
    try {
      if (navigator.share) {
        await navigator.share({ title: shop.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success('Menu link copied', { description: url });
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') toast.error('Could not share the menu link.');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in-up bg-background text-foreground min-h-[calc(100vh-6rem)] -m-4 lg:-m-6 p-4 lg:p-6" data-shop-theme={isBrandTheme(shop.theme) ? 'brand' : 'custom'} style={getShopThemeStyles(shop.theme)}>
      {/* Back + Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => dispatch({ type: 'SET_COMPANY_ADMIN_SECTION', payload: 'shops' })}
          aria-label="Back to Shop Management"
          className="p-2 rounded-lg hover:bg-muted/50 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold">Shop Details</h1>
      </div>

      {/* Shop Hero */}
      <div className="bg-card text-card-foreground border border-border/50 rounded-2xl overflow-hidden">
        <div className="h-32 relative bg-primary/10">
          {shop.banner && (
            <img src={shop.banner} alt="" className="absolute inset-0 w-full h-full object-cover opacity-80 mix-blend-overlay" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute top-3 right-3 z-10">
            <button
              onClick={share}
              disabled={!details}
              aria-label="Share menu link"
              className="flex items-center gap-1.5 rounded-lg bg-black/30 px-3 py-2 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-black/40 disabled:opacity-60"
            >
              <Share2 className="w-4 h-4" /> Share
            </button>
          </div>
        </div>
        <div className="px-6 pb-6 -mt-10 relative z-10">
          <div className="flex flex-col sm:flex-row gap-4 sm:items-end">
            {shop.logo ? (
              <div className="w-20 h-20 rounded-2xl shadow-xl border-4 border-card overflow-hidden bg-card z-10 shrink-0">
                <img src={shop.logo} alt={`${shop.name} logo`} className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center text-2xl font-bold shadow-xl border-4 border-card z-10 shrink-0">
                {shop.name.charAt(0)}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold">{details?.shop.name?.trim() || shop.name}</h2>
                <ShopStatusBadge status={status} />
                <ShopPlanBadge plan={plan} />
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-[hsl(var(--shop-surface-muted))]">
                <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{ownerName}</span>
                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{details ? location : shop.location}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {error ? <ErrorBox message={error} onRetry={retry} /> : !details ? <Loading text="Loading shop details…" /> : (
        <>
          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Views (30 days)', value: (monthViews ?? 0).toLocaleString(), icon: <Eye className="w-4 h-4" /> },
              { label: 'QR Scans', value: details.shop.total_qr_scans.toLocaleString(), icon: <QrCode className="w-4 h-4" /> },
              { label: 'Total Views', value: details.shop.total_views.toLocaleString(), icon: <Users className="w-4 h-4" /> },
              { label: 'Menu Items', value: details.menu.items.toLocaleString(), icon: <UtensilsCrossed className="w-4 h-4" /> },
              { label: 'Plan', value: planLabel(plan), icon: <CreditCard className="w-4 h-4" /> },
              { label: 'Expires', value: shopCardExpiry({ subscription_plan: sub?.plan ?? null, subscription_expires_at: sub?.expires_at ?? null }), icon: <Calendar className="w-4 h-4" /> },
            ].map((stat) => (
              <div key={stat.label} className="bg-card text-card-foreground border border-border/50 rounded-xl p-3 text-center">
                <div className="flex justify-center mb-1.5 text-primary">{stat.icon}</div>
                <p className="text-sm font-bold">{stat.value}</p>
                <p className="text-[11px] text-[hsl(var(--shop-surface-muted))]">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="bg-card text-card-foreground border border-border/50 rounded-2xl">
            <div className="flex items-center gap-1 p-2 border-b border-[hsl(var(--shop-surface-border))] overflow-x-auto scrollbar-hide" role="tablist">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-[hsl(var(--shop-surface-muted))] hover:text-card-foreground hover:bg-muted/30'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-5">
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-[hsl(var(--shop-surface-muted))] uppercase tracking-wider">Owner & shop</h3>
                    <div className="space-y-3">
                      <InfoRow icon={<Users className="w-4 h-4" />} label="Owner" value={details.owner.name || 'Not provided'} />
                      <InfoRow icon={<Mail className="w-4 h-4" />} label="Email" value={details.owner.email || 'Not provided'} />
                      <InfoRow icon={<Phone className="w-4 h-4" />} label={details.owner.phone ? 'Phone' : 'Phone (shop contact)'}
                        value={details.owner.phone || details.shop.contact_number?.trim() || 'Not provided'} />
                      <InfoRow icon={<MapPin className="w-4 h-4" />} label="Location" value={details.shop.location?.trim() || 'Not provided'} />
                      <InfoRow icon={<Calendar className="w-4 h-4" />} label="Created" value={formatDay(details.shop.created_at)} />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-[hsl(var(--shop-surface-muted))] uppercase tracking-wider">Totals</h3>
                    <div className="space-y-3">
                      {[
                        { label: 'Total QR scans', value: details.shop.total_qr_scans },
                        { label: 'Total visitors / views', value: details.shop.total_views },
                        { label: 'Total menu items', value: details.menu.items },
                        { label: 'Total categories', value: details.menu.categories },
                      ].map((metric) => (
                        <div key={metric.label} className="flex items-center justify-between p-3 rounded-xl bg-muted text-card-foreground">
                          <span className="text-sm text-[hsl(var(--shop-surface-muted))]">{metric.label}</span>
                          <span className="text-sm font-bold">{metric.value.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'subscription' && <SubscriptionTab shopId={shop.id} details={details} />}

              {activeTab === 'analytics' && <AnalyticsTab details={details} />}

              {activeTab === 'menu' && (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                  <StatBox icon={<Layers className="w-5 h-5" />} label="Categories" value={details.menu.categories} />
                  <StatBox icon={<UtensilsCrossed className="w-5 h-5" />} label="Menu items" value={details.menu.items} />
                  <StatBox icon={<Tag className="w-5 h-5" />} label="Special offers" value={details.menu.special_offers} />
                  <StatBox icon={<Star className="w-5 h-5" />} label="Signature items" value="—" note="Not tracked yet" />
                  <StatBox icon={<EyeOff className="w-5 h-5" />} label="Hidden / unavailable" value={details.menu.hidden_or_unavailable}
                    note="Each item counted once" />
                </div>
              )}

              {activeTab === 'media' && (
                details.images.length === 0 ? <Empty text="No food images uploaded yet." /> : (
                  <div className="space-y-3">
                    <p className="text-xs text-[hsl(var(--shop-surface-muted))]">
                      {details.images.length} food {details.images.length === 1 ? 'image' : 'images'}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                      {details.images.map(item => (
                        <a key={item.id} href={item.image} target="_blank" rel="noreferrer"
                          className="group overflow-hidden rounded-xl bg-muted text-card-foreground">
                          <div className="aspect-square overflow-hidden">
                            <img src={item.image} alt={item.name} loading="lazy"
                              className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                          </div>
                          <div className="p-2">
                            <p className="truncate text-xs font-medium">{item.name}</p>
                            {item.category && <p className="truncate text-[11px] text-[hsl(var(--shop-surface-muted))]">{item.category}</p>}
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )
              )}

              {activeTab === 'logins' && <LoginStatsTab shopId={shop.id} />}
            </div>
          </div>
        </>
      )}

      {details && (
        <div className="flex justify-end">
          <button onClick={retry} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted/40">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      )}
    </div>
  );
}
