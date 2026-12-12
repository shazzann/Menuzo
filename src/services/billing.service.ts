import { getSupabase } from '@/lib/supabase-lazy';
import type {
  BankTransferSettings,
  BillingPeriod,
  PaymentRequest,
  PaidPlanSlug,
  PlanPrice,
  ShopCustomUrl,
  SubmitPaymentRequestInput,
} from '@/types/billing';

export const BillingService = {
  async getPeriods(): Promise<BillingPeriod[]> {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('billing_periods')
      .select('*')
      .eq('active', true)
      .order('months');

    if (error) throw error;
    return data || [];
  },

  async getPlanPrices(): Promise<PlanPrice[]> {
    const supabase = await getSupabase();
    const { data, error } = await supabase.from('plan_prices').select('*');
    if (error) throw error;
    return data || [];
  },

  async setPlanPrice(plan: PaidPlanSlug, periodId: string, amount: number): Promise<PlanPrice> {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('admin_set_plan_price', {
      p_plan_slug: plan, p_period_id: periodId, p_amount: amount,
    });
    if (error) throw error;
    if (!data) throw new Error('The price could not be saved. Please try again.');
    return data;
  },

  async getBankDetails(): Promise<BankTransferSettings | null> {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('bank_transfer_settings')
      .select('*')
      .eq('id', true)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async getRequests(shopId: string): Promise<PaymentRequest[]> {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('billing_payment_requests')
      .select('*')
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;
    return data || [];
  },

  async getCustomUrl(shopId: string): Promise<ShopCustomUrl | null> {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('shop_custom_urls')
      .select('*')
      .eq('shop_id', shopId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async submitRequest(input: SubmitPaymentRequestInput): Promise<PaymentRequest> {
    const supabase = await getSupabase();
    if (input.promoCode) {
      const { data, error } = await supabase.rpc('submit_payment_request_with_promo', {
        p_shop_id: input.shopId,
        p_period_id: input.periodId,
        p_payer_name: input.payerName.trim(),
        p_transfer_reference: input.transferReference.trim(),
        p_transferred_on: input.transferredOn,
        p_expected_amount: input.expectedAmount,
        p_expected_currency: input.expectedCurrency,
        p_expected_months: input.expectedMonths,
        p_requested_slug: input.requestedSlug?.trim().toLowerCase() || null,
        p_customer_note: input.customerNote?.trim() || null,
        p_plan_slug: input.planSlug || 'plus',
        p_promo_code: input.promoCode.trim().toUpperCase(),
        p_expected_discounted_amount: input.expectedDiscountedAmount ?? input.expectedAmount,
      });
      if (error) throw error;
      if (!data) throw new Error('Your payment request could not be saved. Please try again.');
      return data;
    }
    const { data, error } = await supabase.rpc('submit_payment_request', {
      p_shop_id: input.shopId,
      p_period_id: input.periodId,
      p_payer_name: input.payerName.trim(),
      p_transfer_reference: input.transferReference.trim(),
      p_transferred_on: input.transferredOn,
      p_expected_amount: input.expectedAmount,
      p_expected_currency: input.expectedCurrency,
      p_expected_months: input.expectedMonths,
      p_requested_slug: input.requestedSlug?.trim().toLowerCase() || null,
      p_customer_note: input.customerNote?.trim() || null,
      p_plan_slug: input.planSlug || 'plus',
    });

    if (error) throw error;
    if (!data) throw new Error('Your payment request could not be saved. Please try again.');
    return data;
  },
};
