import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Clock, Copy, Crown, ExternalLink, Landmark, Link2, Loader2, MessageCircle, RefreshCw, ShieldCheck, TicketPercent, X, XCircle, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useApp } from '@/store';
import { BillingService } from '@/services/billing.service';
import { SubscriptionService } from '@/services/subscription.service';
import { PromoCodeService } from '@/services/promo-code.service';
import { isPaidActive, getPlanLimits, getPlanDefinition, normalizePlanSlug, planDisplayName as planName, purchasablePlans, PLAN_FEATURE_LABELS, BUILT_IN_PLANS } from '@/lib/subscription';
import { usePlanCatalog } from '@/lib/plan-catalog';
import { billingErrorMessage, discountedAmount, formatPaymentAmount, isCheckoutReady, paymentWhatsAppUrl, periodsForPlan, placeholderPeriods } from '@/lib/billing';
import { getTodayDateString } from '@/lib/timeUtils';
import type { BankTransferSettings, BillingPeriod, PaymentRequest, PlanPrice, ShopCustomUrl } from '@/types/billing';
import type { PromoPreview } from '@/types/promo-codes';
import { toast } from 'sonner';
import { SubscriptionPlanComparison, type ComparisonPlan } from '@/components/subscription/SubscriptionPlanComparison';

const steps = ['Select period', 'Bank transfer', 'Verify payment'];
const panel = 'rounded-2xl border border-border bg-card p-5 sm:p-7';

export function SubscriptionPage() {
  const { state, dispatch } = useApp();
  const { user, shop } = state;
  const foodItems = state.foodItems || [];
  const categories = state.categories || [];
  const [periods, setPeriods] = useState<BillingPeriod[]>(placeholderPeriods);
  const [prices, setPrices] = useState<PlanPrice[]>([]);
  const [bank, setBank] = useState<BankTransferSettings | null>(null);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [customUrl, setCustomUrl] = useState<ShopCustomUrl | null>(null);
  // The plan picked on this page or on the landing page; null until the owner chooses.
  const [chosenPlan, setSelectedPlan] = useState<string | null>(() => {
    try {
      if (typeof sessionStorage !== 'undefined') {
        const intent = sessionStorage.getItem('menuzo_upgrade_intent');
        if (intent) return normalizePlanSlug(intent);
      }
    } catch {
      // Storage can be unavailable (private mode); fall back to the default plan.
    }
    return null;
  });
  const [selectedId, setSelectedId] = useState(() => {
    try {
      if (typeof sessionStorage !== 'undefined') {
        const saved = sessionStorage.getItem('menuzo_upgrade_period');
        if (saved === 'yearly' || saved === 'monthly') return saved;
      }
    } catch {}
    return 'monthly';
  });
  const [step, setStep] = useState(0);
  const [checkoutPeriod, setCheckoutPeriod] = useState<BillingPeriod | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [transferMade, setTransferMade] = useState(false);
  const [receiptSent, setReceiptSent] = useState(false);
  const [form, setForm] = useState({ payerName: '', reference: '', date: getTodayDateString(), slug: '', note: '' });
  // A checked promo code belongs to the plan and billing period it was checked for;
  // switching either drops it.
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<(PromoPreview & { plan: string; period: string }) | null>(null);
  const [promoChecking, setPromoChecking] = useState(false);
  const [promoError, setPromoError] = useState('');
  const generation = useRef(0);
  const submitLock = useRef(false);
  const pageActive = useRef(false);
  const userId = user?.id;
  const proActive = isPaidActive(user?.subscription);
  const catalog = usePlanCatalog();
  const buyablePlans = purchasablePlans();
  const currentPlanSlug = normalizePlanSlug(user?.subscription?.plan);
  // A plan that can no longer be bought falls back to the owner's own plan, then Plus, then the first one.
  const selectedPlan = [chosenPlan, proActive ? currentPlanSlug : null, 'plus', buyablePlans[0]?.slug]
    .find(slug => !!slug && buyablePlans.some(plan => plan.slug === slug)) ?? 'plus';
  const selectedPlanDef = getPlanDefinition(selectedPlan);
  const selectedTone = selectedPlanDef?.features.all_features && !selectedPlanDef.isPopular ? 'premium' : 'primary';
  const currentPlanDef = getPlanDefinition(currentPlanSlug);
  const currentPremium = proActive && !!currentPlanDef?.features.all_features && !currentPlanDef.isPopular;
  const planLimits = getPlanLimits(user?.subscription);
  const currentCategories = categories.filter(c => c.id !== 'all');

  // Compute price for currently selected period & plan
  // Prices come from plan_prices; the server re-checks the same row at submit time.
  const pricedPeriod = (plan: string, periodId: string): BillingPeriod | undefined => {
    const period = periodsForPlan(periods, prices, plan).find(item => item.id === periodId);
    return period ? { ...period, label: `${period.label} ${planName(plan)}` } : undefined;
  };
  const comparisonPlans: ComparisonPlan[] = buyablePlans.map(plan => ({ plan, periods: periodsForPlan(periods, prices, plan.slug) }));
  const freePlan = catalog.find(plan => plan.slug === 'free') ?? BUILT_IN_PLANS[0];
  const basePeriod = periods.find(period => period.id === selectedId);
  const currentPeriod = pricedPeriod(selectedPlan, selectedId);

  const selected = step === 0 ? currentPeriod : checkoutPeriod || undefined;
  const activePromo = promo?.plan === selectedPlan && promo.period === selected?.id ? promo : null;
  const payable = selected?.amount != null && activePromo ? discountedAmount(selected.amount, activePromo.discount_percent) : selected?.amount ?? null;
  const payableText = selected ? formatPaymentAmount(payable, selected.currency) : 'Price coming soon';
  const pending = requests.find(request => request.status === 'pending');
  const needsCustomUrl = !customUrl && !requests.some(request => request.status === 'approved');
  const requestedSlug = needsCustomUrl ? form.slug : null;
  const latest = requests[0];
  const showComparison = !proActive && !pending && step === 0;
  const priceUnchanged = step === 0 || (currentPeriod?.id === checkoutPeriod?.id && currentPeriod?.amount === checkoutPeriod?.amount
    && currentPeriod?.currency === checkoutPeriod?.currency && currentPeriod?.months === checkoutPeriod?.months);
  const ready = !loading && !loadError && priceUnchanged && !!basePeriod?.active && isCheckoutReady(selected, bank);

  const refresh = useCallback(async () => {
    if (!userId || !shop.id) return;
    const requestId = ++generation.current;
    try {
      const [availablePeriods, planPrices, details, history, alias, subscription] = await Promise.all([
        BillingService.getPeriods(), BillingService.getPlanPrices(), BillingService.getBankDetails(), BillingService.getRequests(shop.id),
        BillingService.getCustomUrl(shop.id), SubscriptionService.getSubscription(userId),
      ]);
      if (requestId !== generation.current || !pageActive.current) return;
      setPeriods(availablePeriods);
      setPrices(planPrices);
      setBank(details);
      setRequests(history);
      setCustomUrl(alias);
      dispatch({ type: 'SET_SHOP_MENU_URL', payload: { userId, shopId: shop.id, slug: alias?.slug || shop.username } });
      setSelectedId(current => availablePeriods.some(period => period.id === current) ? current : availablePeriods[0]?.id || '');
      dispatch({ type: 'SET_SUBSCRIPTION', payload: { userId, subscription } });
      setLoadError('');
    } catch {
      if (requestId === generation.current && pageActive.current) setLoadError('Payment details are unavailable right now. Please try refreshing in a moment.');
    } finally {
      if (requestId === generation.current && pageActive.current) setLoading(false);
    }
  }, [userId, shop.id, shop.username, dispatch]);

  useEffect(() => {
    let cancelled = false;
    pageActive.current = true;
    void Promise.resolve().then(() => { if (!cancelled) return refresh(); });
    const onFocus = () => { void refresh(); };
    window.addEventListener('focus', onFocus);
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 30000);
    return () => {
      cancelled = true;
      pageActive.current = false;
      window.removeEventListener('focus', onFocus);
      window.clearInterval(timer);
    };
  }, [refresh]);

  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); toast.success('Copied to clipboard'); }
    catch { toast.error('Could not copy. Please select and copy the text.'); }
  };

  const planDisplayName = planName(selectedPlan);

  const applyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    const periodId = selected?.id;
    if (!code || !shop.id || !periodId || promoChecking) return;
    setPromoChecking(true);
    setPromoError('');
    try {
      const preview = await PromoCodeService.preview(code, shop.id, selectedPlan, periodId);
      if (!pageActive.current) return;
      setPromo({ ...preview, plan: selectedPlan, period: periodId });
      setPromoInput(preview.code);
      setTransferMade(false);
      setReceiptSent(false);
      toast.success(`${preview.code} applied: ${Number(preview.discount_percent)}% off`);
    } catch (error) {
      if (pageActive.current) { setPromo(null); setPromoError(billingErrorMessage(error)); }
    } finally {
      if (pageActive.current) setPromoChecking(false);
    }
  };
  const removePromo = () => { setPromo(null); setPromoInput(''); setPromoError(''); setTransferMade(false); setReceiptSent(false); };
  const periodName = (id: string) => periods.find(period => period.id === id)?.label.toLowerCase() || id;

  // Shown when choosing a plan and again on the transfer step, so owners who upgrade
  // straight from the plan comparison can still enter a code. Not a <form>: the
  // transfer step is already one.
  const promoField = (
    <div className="rounded-xl border border-border p-4 space-y-3">
      <Label htmlFor="promo-code" className="flex items-center gap-2"><TicketPercent className="w-4 h-4 text-primary" />Promo code (optional)</Label>
      {activePromo ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span><strong className="font-mono">{activePromo.code}</strong> applied: {Number(activePromo.discount_percent)}% off {planDisplayName}</span>
          <Button type="button" variant="ghost" size="sm" className="ml-auto h-7 gap-1" onClick={removePromo}><X className="w-3.5 h-3.5" />Remove</Button>
        </div>
      ) : (
        <div className="flex gap-2">
          <Input id="promo-code" className="font-mono uppercase" placeholder="Enter or paste code" maxLength={32} autoComplete="off" value={promoInput} disabled={promoChecking || !shop.id}
            onChange={event => { setPromoInput(event.target.value.toUpperCase().replace(/\s/g, '')); setPromoError(''); }}
            onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void applyPromo(); } }} />
          <Button type="button" variant="outline" disabled={!promoInput.trim() || promoChecking || !shop.id || !selected} onClick={() => void applyPromo()}>{promoChecking ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Apply'}</Button>
        </div>
      )}
      {promo && !activePromo && <p className="text-xs text-muted-foreground">{promo.code} was checked for {planName(promo.plan)} ({periodName(promo.period)}). Apply it again for {planDisplayName}{selected ? ` (${periodName(selected.id)})` : ''}.</p>}
      {promoError && <p role="alert" className="text-sm text-destructive">{promoError}</p>}
      {activePromo && selected?.amount != null && <p className="text-sm">You pay <strong>{payableText}</strong> <span className="text-muted-foreground line-through">{formatPaymentAmount(selected.amount, selected.currency)}</span></p>}
    </div>
  );

  const whatsappUrl = ready && bank && selected ? paymentWhatsAppUrl(bank.whatsapp_number, [
    `Hello Menuzo, I would like to verify my ${planDisplayName} bank transfer.`,
    `Shop: ${shop.name} (${shop.username})`, `Account: ${user?.email || ''}`,
    `Plan: ${planDisplayName}`,
    `Period: ${selected.label}`,
    activePromo ? `Promo code: ${activePromo.code} (${Number(activePromo.discount_percent)}% off ${formatPaymentAmount(selected.amount, selected.currency)})` : '',
    `Amount: ${payableText}`,
    `Payer: ${form.payerName.trim()}`, `Reference: ${form.reference.trim()}`, `Transfer date: ${form.date}`,
    customUrl ? `Existing custom URL: ${window.location.host}/${customUrl.slug} (keep unchanged)`
      : requestedSlug ? `Requested URL: ${requestedSlug}` : '', 'I will attach my transfer receipt here.',
  ].filter(Boolean).join('\n')) : null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitLock.current || !ready || !selected || !transferMade || !receiptSent || pending || !shop.id) return;
    submitLock.current = true;
    setSubmitting(true);
    setSubmitError('');
    try {
      const request = await BillingService.submitRequest({
        shopId: shop.id,
        periodId: selected.id,
        expectedAmount: selected.amount!,
        expectedCurrency: selected.currency,
        expectedMonths: selected.months,
        payerName: form.payerName,
        transferReference: form.reference,
        transferredOn: form.date,
        requestedSlug,
        customerNote: form.note,
        planSlug: selectedPlan,
        ...(activePromo ? { promoCode: activePromo.code, expectedDiscountedAmount: payable } : {}),
      });
      if (!pageActive.current) return;
      setRequests(current => [request, ...current.filter(item => item.id !== request.id)]);
      toast.success('Verification request submitted');
      setStep(0);
      setTransferMade(false);
      setReceiptSent(false);
      setForm({ payerName: '', reference: '', date: getTodayDateString(), slug: '', note: '' });
      setPromo(null);
      setPromoInput('');
      void refresh();
    } catch (error) { if (pageActive.current) setSubmitError(billingErrorMessage(error)); }
    finally { submitLock.current = false; if (pageActive.current) setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-muted/20 pb-16">
      <header className="border-b border-border bg-background/95 sticky top-0 z-40 backdrop-blur-lg">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-3">
          <Button variant="ghost" size="icon" aria-label="Back to dashboard" onClick={() => dispatch({ type: 'SET_VIEW', payload: 'user-dashboard' })}><ArrowLeft className="w-5 h-5" /></Button>
          <div><h1 className="font-semibold">Subscription & payments</h1><p className="text-xs text-muted-foreground">{shop.name || 'Your Menuzo account'}</p></div>
          <Button className="ml-auto gap-2" size="sm" variant="outline" disabled={loading || submitting || !shop.id} onClick={() => { setLoading(true); void refresh(); }}><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />Refresh</Button>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-2 text-primary text-sm font-semibold">
            <Crown className="w-4 h-4" /> MENUZO SUBSCRIPTIONS
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            {showComparison ? 'Grow your restaurant with Menuzo.' : 'Choose your plan & billing.'}
          </h2>
          <p className="text-muted-foreground max-w-2xl">
            {showComparison
              ? 'Compare what you have on Free with the extra features, capacity, and benefits of Plus and Enterprise.'
              : 'Choose your period, pay by bank transfer, and send your receipt for verification. Benefits start upon approval.'}
          </p>
        </div>

        {loadError && <div role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">{loadError}</div>}
        {!shop.id && <p role="status" className="text-sm text-muted-foreground">Loading your shop details…</p>}

        {showComparison && (
          <SubscriptionPlanComparison
            free={freePlan}
            plans={comparisonPlans}
            periods={periods}
            selectedId={selectedId}
            loading={loading}
            ready={ready && !!shop.id}
            onSelect={id => { setSelectedId(id); setTransferMade(false); setReceiptSent(false); }}
            onKeepFree={() => dispatch({ type: 'SET_VIEW', payload: 'user-dashboard' })}
            onUpgrade={plan => {
              if (!ready || !currentPeriod || !shop.id) return;
              setSelectedPlan(plan);
              const computedPeriod = pricedPeriod(plan, currentPeriod.id);
              if (!computedPeriod || computedPeriod.amount === null) return;
              setCheckoutPeriod(computedPeriod);
              setTransferMade(false);
              setReceiptSent(false);
              setStep(1);
            }}
          />
        )}

        <div className={showComparison ? 'space-y-6' : 'grid lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start'}>
          <div className="space-y-6 min-w-0">
            {pending ? (
              <section className={`${panel} border-amber-500/30`} aria-live="polite">
                <Clock className="w-10 h-10 text-amber-500 mb-4" />
                <h3 className="text-xl font-bold mb-2">Payment verification pending</h3>
                <p className="text-sm text-muted-foreground">
                  We received your {pending.period_label.toLowerCase()} request. {proActive ? 'Your current subscription stays active until its expiry date.' : 'Your account stays on Free while we review the transfer.'}
                </p>
                <dl className="mt-5 grid sm:grid-cols-2 gap-4 text-sm">
                  <div><dt className="text-muted-foreground">Amount</dt><dd className="font-semibold">{formatPaymentAmount(pending.amount, pending.currency)}{pending.promo_code && pending.original_amount != null && <span className="ml-2 text-xs font-normal text-muted-foreground line-through">{formatPaymentAmount(pending.original_amount, pending.currency)}</span>}</dd></div>
                  {pending.promo_code && <div><dt className="text-muted-foreground">Promo code</dt><dd className="font-mono">{pending.promo_code} ({Number(pending.promo_discount_percent)}% off)</dd></div>}
                  <div><dt className="text-muted-foreground">Transfer reference</dt><dd className="font-mono break-all">{pending.transfer_reference}</dd></div>
                  <div className="sm:col-span-2"><dt className="text-muted-foreground">Request ID</dt><dd className="font-mono break-all text-xs mt-1">{pending.id}</dd></div>
                </dl>
                <p className="text-xs text-muted-foreground mt-5">This page checks for updates automatically. You can return here at any time.</p>
              </section>
            ) : (
              <>
                {latest?.status === 'rejected' && (
                  <section role="status" className={`${panel} border-destructive/30`}>
                    <div className="flex items-center gap-2 font-semibold text-destructive"><XCircle className="w-5 h-5" />Payment request rejected</div>
                    <p className="text-sm mt-2">{latest.rejection_reason || 'We could not verify this transfer. Please check your details and send a new request.'}</p>
                    <p className="text-sm text-muted-foreground mt-2">{proActive ? 'Your existing subscription is unchanged.' : 'Your plan remains Free.'} You can correct your payment details below.</p>
                  </section>
                )}
                {latest?.status === 'approved' && (
                  <section role="status" className={`${panel} border-emerald-500/30`}>
                    <div className="flex items-center gap-2 font-semibold text-emerald-600"><CheckCircle2 className="w-5 h-5" />Payment verified</div>
                    <p className="text-sm mt-2 text-muted-foreground">
                      {proActive ? `Your ${planName(currentPlanSlug)} subscription is active.` : user?.subscription.status === 'expired' ? 'Your subscription has expired. Choose a period below to renew.' : user?.subscription.status === 'cancelled' ? 'Your previous payment was verified, but your subscription has been cancelled. Your account is on Free.' : 'Your payment has been verified. We are waiting for your subscription to be activated.'}
                    </p>
                  </section>
                )}
                {!showComparison && (
                  <section className={panel}>
                    <ol className="grid grid-cols-3 gap-2 mb-8" aria-label="Upgrade progress">
                      {steps.map((label, index) => (
                        <li key={label} aria-current={step === index ? 'step' : undefined} className={`text-xs sm:text-sm ${step >= index ? 'text-foreground' : 'text-muted-foreground'}`}>
                          <span className={`flex h-8 w-8 items-center justify-center rounded-full mb-2 ${step >= index ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                            {step > index ? <Check className="w-4 h-4" /> : index + 1}
                          </span>
                          {label}
                        </li>
                      ))}
                    </ol>

                    {step === 0 && (
                      <div className="space-y-6">
                        <div>
                          <h3 className="text-xl font-bold">
                            {proActive && selectedPlan === currentPlanSlug ? `Renew ${planDisplayName}` : `Choose ${planDisplayName}`}
                          </h3>
                          <p className="text-sm text-muted-foreground mt-1">
                            Pay once for the selected period. No automatic renewals.
                          </p>
                          {proActive && (
                            <p className="text-sm text-primary mt-2">
                              Renew anytime. Once approved, monthly purchase adds 1 month and yearly purchase adds 12 months to your current expiry.
                            </p>
                          )}
                        </div>

                        {/* Plan Selector for Renewals/Upgrades */}
                        <div className="grid sm:grid-cols-2 gap-3">
                          {buyablePlans.map(plan => {
                            const premium = plan.features.all_features && !plan.isPopular;
                            const active = selectedPlan === plan.slug;
                            const unlocked = (Object.keys(PLAN_FEATURE_LABELS) as (keyof typeof PLAN_FEATURE_LABELS)[])
                              .filter(key => plan.features[key]).length;
                            return (
                              <button
                                key={plan.slug}
                                type="button"
                                onClick={() => setSelectedPlan(plan.slug)}
                                aria-pressed={active}
                                className={`p-4 rounded-xl border-2 text-left transition-all ${
                                  active
                                    ? premium ? 'border-purple-500 bg-purple-500/5' : 'border-primary bg-primary/5'
                                    : premium ? 'border-border hover:border-purple-500/40' : 'border-border hover:border-primary/40'
                                }`}
                              >
                                <div className="flex items-center justify-between mb-1">
                                  <span className={`font-bold text-sm ${premium ? 'text-purple-400' : ''}`}>{plan.name} Plan</span>
                                  {premium ? <Zap className="w-4 h-4 text-purple-400" /> : <Crown className="w-4 h-4 text-primary" />}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  {plan.maxItems.toLocaleString('en-US')} items · {plan.maxCategories.toLocaleString('en-US')} categories · {unlocked} premium {unlocked === 1 ? 'feature' : 'features'}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                        {!buyablePlans.length && <p className="text-sm text-muted-foreground">No paid plans are available right now.</p>}

                        <fieldset>
                          <legend className="sr-only">Subscription period</legend>
                          <div className="grid sm:grid-cols-2 gap-3">
                            {periods.map(period => {
                              const priced = pricedPeriod(selectedPlan, period.id);
                              const amount = priced?.amount ?? null;

                              return (
                                <label key={period.id} className={`relative cursor-pointer rounded-xl border-2 p-5 flex items-start gap-3 transition-colors ${selectedId === period.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'}`}>
                                  <input className="mt-1 accent-primary" type="radio" name="period" value={period.id} checked={selectedId === period.id} onChange={() => { setSelectedId(period.id); setTransferMade(false); setReceiptSent(false); }} />
                                  <span>
                                    <span className="block font-semibold">{period.label} {planDisplayName}</span>
                                    <span className="block text-xl font-bold mt-2">{formatPaymentAmount(amount, priced?.currency ?? period.currency)}</span>
                                    <span className="block text-xs text-muted-foreground mt-1">{period.months} {period.months === 1 ? 'month' : 'months'} of {planDisplayName}</span>
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </fieldset>

                        {!periods.length && <p className="text-sm text-muted-foreground">No subscription periods are available yet.</p>}

                        {promoField}

                        <ul className="grid sm:grid-cols-2 gap-3 text-sm">
                          {(selectedPlanDef ? [
                            `Up to ${selectedPlanDef.maxItems.toLocaleString('en-US')} menu items`,
                            `Up to ${selectedPlanDef.maxCategories.toLocaleString('en-US')} categories`,
                            ...(Object.keys(PLAN_FEATURE_LABELS) as (keyof typeof PLAN_FEATURE_LABELS)[])
                              .filter(key => selectedPlanDef.features[key]).map(key => PLAN_FEATURE_LABELS[key]),
                          ] : []).map(feature => (
                            <li key={feature} className="flex items-center gap-2">
                              <Check className={`w-4 h-4 ${selectedTone === 'premium' ? 'text-purple-400' : 'text-primary'}`} />
                              {feature}
                            </li>
                          ))}
                        </ul>

                        {!ready && <p className="text-sm bg-muted rounded-xl p-4 text-muted-foreground">Subscription payments are coming soon. Prices and bank details will appear here when ready.</p>}

                        <Button
                          className={`w-full sm:w-auto gap-2 ${selectedTone === 'premium' ? 'bg-purple-600 hover:bg-purple-700 text-white' : ''}`}
                          disabled={!selected || !shop.id}
                          onClick={() => {
                            setCheckoutPeriod(selected || null);
                            setTransferMade(false);
                            setReceiptSent(false);
                            setStep(1);
                          }}
                        >
                          Proceed to pay<ArrowRight className="w-4 h-4" />
                        </Button>
                      </div>
                    )}

                    {step === 1 && (
                      <form className="space-y-6" onSubmit={event => { event.preventDefault(); if (ready && transferMade) { setReceiptSent(false); setStep(2); } }}>
                        <div>
                          <h3 className="text-xl font-bold flex items-center gap-2"><Landmark className="w-5 h-5" />Make a bank transfer</h3>
                          <p className="text-sm text-muted-foreground mt-2">Transfer the exact amount below, then keep your receipt to send on WhatsApp.</p>
                        </div>
                        <div className="bg-muted/50 rounded-xl p-4 space-y-4">
                          <div className="flex justify-between gap-4 border-b border-border pb-4">
                            <span className="text-sm text-muted-foreground">{selected?.label}</span>
                            <strong>{payableText}</strong>
                          </div>
                          {activePromo && selected && <p className="-mt-2 text-xs text-muted-foreground">Promo {activePromo.code}: {Number(activePromo.discount_percent)}% off {formatPaymentAmount(selected.amount, selected.currency)}</p>}
                          {[['Bank', bank?.bank_name], ['Account name', bank?.account_name], ['Account number', bank?.account_number], ['Branch', bank?.branch]].map(([label, value]) => (
                            <div key={label} className="flex justify-between gap-4 items-center">
                              <div className="min-w-0">
                                <p className="text-xs text-muted-foreground">{label}</p>
                                <p className={`text-sm break-words ${value ? 'font-medium' : 'text-muted-foreground italic'}`}>{value || 'Details coming soon'}</p>
                              </div>
                              {value && <Button type="button" variant="ghost" size="icon" aria-label={`Copy ${label?.toLowerCase()}`} onClick={() => void copy(value)}><Copy className="w-4 h-4" /></Button>}
                            </div>
                          ))}
                        </div>

                        {promoField}

                        {!ready && <p role="status" className="text-sm text-amber-600">{!priceUnchanged ? 'Pricing has changed. Go back to review the latest period and amount before making a transfer.' : 'Bank payments are not available yet. Please wait for confirmed pricing and payment details before making a transfer.'}</p>}

                        <fieldset disabled={!ready} className="space-y-4 disabled:opacity-60">
                          <legend className="font-semibold mb-3">Your transfer details</legend>
                          <div className="space-y-2">
                            <Label htmlFor="payer-name">Account holder / payer name</Label>
                            <Input id="payer-name" required minLength={2} maxLength={120} value={form.payerName} onChange={event => setForm({ ...form, payerName: event.target.value })} autoComplete="name" />
                          </div>
                          <div className="grid sm:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label htmlFor="transfer-reference">Transfer reference</Label><Input id="transfer-reference" required minLength={3} maxLength={120} value={form.reference} onChange={event => setForm({ ...form, reference: event.target.value })} /></div>
                            <div className="space-y-2"><Label htmlFor="transfer-date">Transfer date</Label><Input id="transfer-date" type="date" required max={getTodayDateString()} value={form.date} onChange={event => setForm({ ...form, date: event.target.value })} /></div>
                          </div>
                          {needsCustomUrl ? (
                            <div className="space-y-2">
                              <Label htmlFor="preferred-url">Preferred custom menu URL (optional)</Label>
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">{window.location.host}/</span>
                                <Input id="preferred-url" placeholder="your-restaurant" maxLength={50} minLength={3} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Use 3–50 lowercase letters or numbers, separated by single hyphens." value={form.slug} onChange={event => setForm({ ...form, slug: event.target.value.toLowerCase() })} />
                              </div>
                              <p className="text-xs text-muted-foreground">Subject to availability. Your custom URL activates after approval and assignment. Your existing menu link keeps working.</p>
                            </div>
                          ) : (
                            <div className="rounded-xl bg-muted/50 p-4 space-y-2">
                              <p className="text-sm font-medium">{customUrl ? 'Keeping your custom URL' : 'Custom URL setup'}</p>
                              {customUrl && <p className="text-sm break-all">{window.location.host}/{customUrl.slug}</p>}
                              <p className="text-xs text-muted-foreground">{customUrl ? 'Renewing keeps this URL. You do not need to choose it again.' : 'You do not need to request a custom URL again when renewing. Contact support if your URL has not been assigned yet.'}</p>
                            </div>
                          )}
                          <div className="space-y-2"><Label htmlFor="payment-note">Note (optional)</Label><Textarea id="payment-note" maxLength={1000} value={form.note} onChange={event => setForm({ ...form, note: event.target.value })} /></div>
                          <label className="flex items-start gap-3 text-sm"><input type="checkbox" required checked={transferMade} onChange={event => setTransferMade(event.target.checked)} className="mt-1 accent-primary" />I have completed this bank transfer and kept the receipt.</label>
                        </fieldset>

                        <div className="flex flex-wrap gap-3">
                          <Button type="button" variant="outline" onClick={() => setStep(0)}>Back</Button>
                          <Button type="submit" disabled={!ready || !transferMade} className="gap-2">Continue to WhatsApp<ArrowRight className="w-4 h-4" /></Button>
                        </div>
                      </form>
                    )}

                    {step === 2 && (
                      <form onSubmit={submit} className="space-y-6">
                        <div>
                          <h3 className="text-xl font-bold">Send your receipt, then submit</h3>
                          <p className="text-sm text-muted-foreground mt-2">Open WhatsApp, attach your bank receipt to the prepared message, and send it. Then return here to submit your verification request.</p>
                        </div>
                        <div className="rounded-xl bg-muted/50 p-4 text-sm space-y-2">
                          <p><span className="text-muted-foreground">Plan: </span><strong>{planDisplayName}</strong></p>
                          <p><span className="text-muted-foreground">Period: </span>{selected?.label}</p>
                          <p><span className="text-muted-foreground">Amount: </span>{selected && payableText}</p>
                          {activePromo && <p><span className="text-muted-foreground">Promo code: </span><span className="font-mono">{activePromo.code}</span> ({Number(activePromo.discount_percent)}% off)</p>}
                          <p className="break-all"><span className="text-muted-foreground">Reference: </span>{form.reference}</p>
                        </div>
                        {!priceUnchanged && <p role="alert" className="text-sm text-amber-600">Pricing has changed. Go back to select a period and review the updated amount before submitting.</p>}
                        {whatsappUrl ? (
                          <Button asChild className="bg-emerald-600 text-white hover:bg-emerald-700 gap-2">
                            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"><MessageCircle className="w-4 h-4" />Open WhatsApp<ExternalLink className="w-4 h-4" /></a>
                          </Button>
                        ) : (
                          <p className="text-sm text-muted-foreground">WhatsApp payment support is not available yet.</p>
                        )}
                        <p className="text-xs text-muted-foreground">WhatsApp opens a draft. You attach and send the receipt yourself.</p>
                        <label className="flex items-start gap-3 text-sm"><input type="checkbox" required disabled={!ready || submitting} checked={receiptSent} onChange={event => setReceiptSent(event.target.checked)} className="mt-1 accent-primary" />I have sent my receipt and transfer details on WhatsApp.</label>
                        {submitError && <p role="alert" className="text-sm text-destructive">{submitError}</p>}
                        <div className="flex flex-wrap gap-3">
                          <Button type="button" variant="outline" disabled={submitting} onClick={() => setStep(1)}>Back</Button>
                          <Button type="submit" disabled={!ready || !receiptSent || submitting} className="gap-2">
                            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                            Submit verification request
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">Submitting a request does not activate paid access immediately. Your payment must be reviewed first.</p>
                      </form>
                    )}
                  </section>
                )}
              </>
            )}

            {(!showComparison || requests.length > 0) && (
              <section className={panel}>
                <h3 className="font-semibold mb-4">Payment requests</h3>
                {!requests.length ? (
                  <p className="text-sm text-muted-foreground">{loading ? 'Loading payment requests…' : loadError ? 'Payment history could not be loaded.' : 'No payment requests yet. Your submitted requests will appear here.'}</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {requests.map(request => (
                      <li key={request.id} className="py-4 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap justify-between gap-2">
                          <div>
                            <p className="font-medium text-sm">
                              {request.period_label} · {formatPaymentAmount(request.amount, request.currency)}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {new Date(request.created_at).toLocaleDateString()} · {request.transfer_reference}
                            </p>
                          </div>
                          <span className={`self-start rounded-full px-3 py-1 text-xs font-medium ${request.status === 'approved' ? 'bg-emerald-500/10 text-emerald-600' : request.status === 'rejected' ? 'bg-destructive/10 text-destructive' : 'bg-amber-500/10 text-amber-600'}`}>
                            {request.status === 'approved' ? 'Payment verified' : request.status === 'pending' ? 'Pending review' : 'Rejected'}
                          </span>
                        </div>
                        {request.rejection_reason && <p className="text-xs text-muted-foreground mt-2">{request.rejection_reason}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>

          {!showComparison && (
            <aside className="space-y-5">
              <section className={`${panel} ${currentPremium ? 'bg-purple-500/10 border-purple-500/30' : 'bg-primary/5 border-primary/20'}`}>
                <Crown className={`w-7 h-7 mb-4 ${currentPremium ? 'text-purple-400' : 'text-primary'}`} />
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Current plan</p>
                <h3 className="text-2xl font-bold mt-1">
                  {proActive ? `${planName(currentPlanSlug)} active` : 'Free'}
                </h3>
                <p className="text-sm text-muted-foreground mt-2">
                  {proActive && user?.subscription.expiresAt
                    ? `Active until ${new Date(user.subscription.expiresAt).toLocaleDateString()}`
                    : user?.subscription.status === 'expired'
                    ? 'Your paid subscription has expired. Your standard menu link is still available.'
                    : 'Keep sharing your menu. Upgrade when you are ready.'}
                </p>

                {/* Plan Usage in Sidebar */}
                <div className="mt-4 pt-4 border-t border-border/50 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Food items:</span>
                    <span className="font-semibold">{foodItems.length} / {planLimits.items}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Categories:</span>
                    <span className="font-semibold">{currentCategories.length} / {planLimits.categories}</span>
                  </div>
                </div>
              </section>

              <section className={panel}>
                <Link2 className="w-6 h-6 text-primary mb-3" />
                <h3 className="font-semibold">Your custom URL</h3>
                {customUrl ? (
                  <>
                    <p className="text-xs text-emerald-600 mt-2 mb-3">Your purchased URL stays active after subscription expires</p>
                    <a className="text-sm text-primary break-all hover:underline" href={`/${customUrl.slug}`} target="_blank" rel="noopener noreferrer">{window.location.host}/{customUrl.slug}</a>
                    <Button className="w-full mt-4 gap-2" variant="outline" size="sm" onClick={() => void copy(`${window.location.origin}/${customUrl.slug}`)}><Copy className="w-4 h-4" />Copy custom URL</Button>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground mt-2">
                    {proActive ? 'Your custom URL will appear here once assigned.' : 'Available after your Plus or Enterprise subscription is activated and your requested URL is assigned.'}
                  </p>
                )}
                <div className="mt-5 pt-4 border-t border-border">
                  <p className="text-xs text-muted-foreground mb-1">Original link · redirects to your current menu</p>
                  <a href={`/${shop.username}`} className="text-xs break-all hover:underline" target="_blank" rel="noopener noreferrer">{window.location.host}/{shop.username}</a>
                </div>
              </section>

              <p className="text-xs text-muted-foreground px-2 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Payment approval unlocks paid features and your assigned custom URL.
              </p>
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}
