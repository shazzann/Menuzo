import type { BankTransferSettings, BillingPeriod, PaymentRequest, PlanPrice, ReferralSource, ShopCustomUrl } from './billing';
import type { AdminPaymentRequest, AdminShopSubscription, BillingPage, ShopBillingDetails } from './company-billing';
import type { AdminPromoCode, PromoCode, PromoCodeUsage, PromoPlan, PromoPreview } from './promo-codes';
import type { AdminPlan, AdminPlanInput } from './plans';
import type { QrGenerationHistoryRecord, QrShopRecord } from './qr-generator';
import type { ThemePlanTier } from '@/lib/theme-tiers';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type ShopThemeAssignment = {
  theme_id: string
  shop_id: string
  created_by: string | null
  created_at: string
}

export type ShopThemeRow = {
  id: string
  slug: string
  name: string
  tagline: string
  categories: string[]
  primary_color: string
  secondary_color: string
  accent_color: string
  /** Legacy Free / Pro flag, kept in step with plan_tier by the database. */
  is_premium: boolean
  plan_tier: ThemePlanTier
  sort_order: number
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface Database {
  public: {
    Tables: {
      subscription_plans: {
        Row: {
          id: string
          name: string
          slug: string
          monthly_price: number
          annual_price: number
          max_items: number
          max_categories: number
          features: Json
          is_active: boolean
          created_at: string
          updated_at: string
          description: string
          highlights: string[]
          excluded: string[]
          badge: string | null
          is_popular: boolean
          is_public: boolean
          sort_order: number
          has_custom_themes: boolean
          has_qr_branding: boolean
          has_custom_url: boolean
          has_advanced_analytics: boolean
          has_priority_support: boolean
          has_advanced_customization: boolean
          has_all_features: boolean
          updated_by: string | null
        }
        Insert: {
          id?: string
          name: string
          slug: string
          monthly_price?: number
          annual_price?: number
          max_items?: number
          max_categories?: number
          features?: Json
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          monthly_price?: number
          annual_price?: number
          max_items?: number
          max_categories?: number
          features?: Json
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      billing_periods: {
        Row: BillingPeriod
        Insert: Omit<BillingPeriod, 'active'> & { active?: boolean }
        Update: Partial<BillingPeriod>
        Relationships: []
      }
      referral_sources: {
        Row: ReferralSource
        Insert: Omit<ReferralSource, 'sort_order' | 'is_active' | 'created_at'> & Partial<Pick<ReferralSource, 'sort_order' | 'is_active' | 'created_at'>>
        Update: Partial<ReferralSource>
        Relationships: []
      }
      plan_prices: {
        Row: PlanPrice
        Insert: Omit<PlanPrice, 'updated_at' | 'updated_by'> & Partial<Pick<PlanPrice, 'updated_at' | 'updated_by'>>
        Update: Partial<PlanPrice>
        Relationships: []
      }
      bank_transfer_settings: {
        Row: BankTransferSettings
        Insert: Partial<BankTransferSettings>
        Update: Partial<BankTransferSettings>
        Relationships: []
      }
      billing_payment_requests: {
        Row: PaymentRequest
        Insert: Omit<PaymentRequest, 'id' | 'created_at' | 'status' | 'requested_slug' | 'customer_note' | 'rejection_reason' | 'reviewed_at'> &
          Partial<Pick<PaymentRequest, 'id' | 'created_at' | 'status' | 'requested_slug' | 'customer_note' | 'rejection_reason' | 'reviewed_at'>>
        Update: Partial<PaymentRequest>
        Relationships: []
      }
      shop_themes: {
        Row: ShopThemeRow
        Insert: Omit<ShopThemeRow, 'id' | 'created_by' | 'created_at' | 'updated_at' | 'tagline' | 'categories' | 'is_premium' | 'plan_tier' | 'sort_order'> &
          Partial<Pick<ShopThemeRow, 'tagline' | 'categories' | 'is_premium' | 'plan_tier' | 'sort_order'>>
        Update: Partial<Omit<ShopThemeRow, 'id' | 'created_by' | 'created_at' | 'updated_at'>>
        Relationships: []
      }
      shop_theme_assignments: {
        Row: ShopThemeAssignment
        Insert: Pick<ShopThemeAssignment, 'theme_id' | 'shop_id'>
        Update: Partial<Pick<ShopThemeAssignment, 'theme_id' | 'shop_id'>>
        Relationships: []
      }
      shop_custom_urls: {
        Row: ShopCustomUrl
        Insert: Omit<ShopCustomUrl, 'created_at'> & { created_at?: string }
        Update: Partial<ShopCustomUrl>
        Relationships: []
      }
      food_items: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          discount: number | null
          final_price: number
          id: string
          image: string | null
          is_available: boolean | null
          unavailable_until: string | null
          is_special_offer: boolean | null
          name: string
          original_price: number
          pricing_type: 'fixed' | 'variants' | null
          shop_id: string
          tagline: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          discount?: number | null
          final_price: number
          id?: string
          image?: string | null
          is_available?: boolean | null
          unavailable_until?: string | null
          is_special_offer?: boolean | null
          name: string
          original_price: number
          pricing_type?: 'fixed' | 'variants' | null
          shop_id: string
          tagline?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          discount?: number | null
          final_price?: number
          id?: string
          image?: string | null
          is_available?: boolean | null
          unavailable_until?: string | null
          is_special_offer?: boolean | null
          name?: string
          original_price?: number
          pricing_type?: 'fixed' | 'variants' | null
          shop_id?: string
          tagline?: string | null
        }
        Relationships: []
      }
      food_item_options: {
        Row: {
          id: string
          food_item_id: string
          shop_id: string
          name: string
          description: string | null
          price: number
          is_available: boolean
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          food_item_id: string
          shop_id: string
          name: string
          description?: string | null
          price: number
          is_available?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          food_item_id?: string
          shop_id?: string
          name?: string
          description?: string | null
          price?: number
          is_available?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          subscription_expires_at: string | null
          subscription_plan: string | null
          subscription_status: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id: string
          subscription_expires_at?: string | null
          subscription_plan?: string | null
          subscription_status?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          subscription_expires_at?: string | null
          subscription_plan?: string | null
          subscription_status?: string | null
        }
        Relationships: []
      }
      shops: {
        Row: {
          banner: string | null
          category_order: string[] | null
          contact_number: string | null
          contacts: Json | null
          created_at: string
          description: string | null
          email: string | null
          facebook: string | null
          id: string
          instagram: string | null
          is_open: boolean | null
          location: string | null
          logo: string | null
          name: string
          tagline: string | null
          user_id: string
          website: string | null
          theme: Json | null
          opening_hours: Json | null
          username: string | null
          view_count: number | null
          qr_scan_count: number | null
        }
        Insert: {
          banner?: string | null
          category_order?: string[] | null
          contact_number?: string | null
          contacts?: Json | null
          created_at?: string
          description?: string | null
          email?: string | null
          facebook?: string | null
          id?: string
          instagram?: string | null
          is_open?: boolean | null
          location?: string | null
          logo?: string | null
          name?: string
          tagline?: string | null
          user_id: string
          website?: string | null
          theme?: Json | null
          username?: string | null
          opening_hours?: Json | null
          view_count?: number | null
          qr_scan_count?: number | null
        }
        Update: {
          banner?: string | null
          category_order?: string[] | null
          contact_number?: string | null
          contacts?: Json | null
          created_at?: string
          description?: string | null
          email?: string | null
          facebook?: string | null
          id?: string
          instagram?: string | null
          is_open?: boolean | null
          location?: string | null
          logo?: string | null
          name?: string
          tagline?: string | null
          user_id?: string
          website?: string | null
          theme?: Json | null
          username?: string | null
          opening_hours?: Json | null
          view_count?: number | null
          qr_scan_count?: number | null
        }
        Relationships: []
      }
      promo_codes: {
        Row: PromoCode
        Insert: Omit<PromoCode, 'id' | 'created_by' | 'created_by_email' | 'created_at' | 'updated_at' | 'description' | 'is_active'> & {
          id?: string
          description?: string
          is_active?: boolean
        }
        Update: Partial<Omit<PromoCode, 'id' | 'created_by' | 'created_by_email' | 'created_at' | 'updated_at'>>
        Relationships: []
      }
      promo_code_redemptions: {
        Row: {
          id: string
          promo_code_id: string
          shop_id: string
          user_id: string
          plan: PromoPlan
          discount_percent: number
          redeemed_at: string
        }
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
      shop_daily_stats: {
        Row: {
          id: string
          shop_id: string
          date: string
          views: number
          qr_scans: number
        }
        Insert: {
          id?: string
          shop_id: string
          date: string
          views?: number
          qr_scans?: number
        }
        Update: {
          id?: string
          shop_id?: string
          date?: string
          views?: number
          qr_scans?: number
        }
        Relationships: [
          {
            foreignKeyName: "shop_daily_stats_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          }
        ]
      }
      qr_generation_history: {
        Row: {
          id: string
          shop_id: string
          paper_size: 'A3' | 'A4' | 'A5' | 'A6'
          grid_layout: string
          design_theme: 'shop_theme' | 'classic'
          orientation: 'portrait' | 'landscape'
          cutting_guides: boolean
          menuzo_footer: boolean
          created_at: string
        }
        Insert: {
          id?: string
          shop_id: string
          paper_size: 'A3' | 'A4' | 'A5' | 'A6'
          grid_layout: string
          design_theme: 'shop_theme' | 'classic'
          orientation: 'portrait' | 'landscape'
          cutting_guides?: boolean
          menuzo_footer?: boolean
          created_at?: string
        }
        Update: never
        Relationships: [
          {
            foreignKeyName: "qr_generation_history_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: Record<string, never>
    Functions: {
      admin_list_promo_codes: { Args: Record<string, never>; Returns: AdminPromoCode[] }
      admin_list_promo_code_usage: { Args: { p_promo_code_id: string }; Returns: PromoCodeUsage[] }
      preview_promo_code: {
        Args: { p_code: string; p_shop_id: string; p_plan: string; p_period_id?: string | null }
        Returns: PromoPreview
      }
      submit_payment_request_with_promo: {
        Args: {
          p_shop_id: string
          p_period_id: string
          p_payer_name: string
          p_transfer_reference: string
          p_transferred_on: string
          p_expected_amount: number
          p_expected_currency: string
          p_expected_months: number
          p_requested_slug: string | null
          p_customer_note: string | null
          p_plan_slug: string
          p_promo_code: string
          p_expected_discounted_amount: number
        }
        Returns: PaymentRequest
      }
      admin_search_shops_for_qr: {
        Args: { p_query?: string; p_limit?: number; p_offset?: number }
        Returns: { rows: QrShopRecord[]; total: number }
      }
      admin_get_shop_for_qr: {
        Args: { p_shop_id: string }
        Returns: QrShopRecord | null
      }
      admin_list_qr_generation_history: {
        Args: {
          p_query?: string
          p_date_from?: string | null
          p_date_to?: string | null
          p_paper_size?: string | null
          p_design_theme?: string | null
          p_sort?: string
          p_limit?: number
          p_offset?: number
        }
        Returns: { rows: QrGenerationHistoryRecord[]; total: number }
      }
      admin_create_qr_generation_record: {
        Args: {
          p_shop_id: string
          p_paper_size: string
          p_grid_layout: string
          p_design_theme: string
          p_orientation: string
          p_cutting_guides: boolean
          p_menuzo_footer: boolean
        }
        Returns: Database['public']['Tables']['qr_generation_history']['Row']
      }
      admin_get_shop_billing: {
        Args: { p_shop_id: string; p_status: string; p_offset: number }
        Returns: ShopBillingDetails
      }
      is_company_billing_admin: { Args: Record<string, never>; Returns: boolean }
      admin_list_plans: { Args: Record<string, never>; Returns: AdminPlan[] }
      admin_save_plan: { Args: { p_plan: AdminPlanInput; p_create: boolean }; Returns: AdminPlan }
      admin_set_plan_price: {
        Args: { p_plan_slug: string; p_period_id: string; p_amount: number }
        Returns: PlanPrice
      }
      admin_dashboard_stats: { Args: Record<string, never>; Returns: Json }
      admin_dashboard_revenue: { Args: { p_range: string }; Returns: Json }
      admin_dashboard_overview: { Args: Record<string, never>; Returns: Json }
      admin_list_shop_cards: { Args: Record<string, never>; Returns: Json }
      admin_get_shop_details: { Args: { p_shop_id: string }; Returns: Json }
      admin_get_shop_activity: { Args: { p_shop_id: string }; Returns: Json }
      ensure_my_profile: { Args: Record<string, never>; Returns: undefined }
      plan_hidden_food_item_ids: { Args: { p_shop_id: string }; Returns: string[] }
      admin_shop_theme_usage: { Args: Record<string, never>; Returns: { theme_id: string; shop_count: number }[] }
      admin_list_billing_requests: {
        Args: { p_status: string; p_query: string; p_offset: number; p_referral_source?: string }
        Returns: BillingPage<AdminPaymentRequest>
      }
      admin_list_shop_subscriptions: {
        Args: { p_query: string; p_offset: number }
        Returns: BillingPage<AdminShopSubscription>
      }
      admin_review_billing_payment: {
        Args: { p_request_id: string; p_decision: string; p_reason: string | null; p_custom_slug: string | null; p_receipt_verified: boolean; p_referral_source?: string | null }
        Returns: PaymentRequest
      }
      admin_change_subscription_status: {
        Args: { p_shop_id: string; p_status: string; p_reason: string }
        Returns: undefined
      }
      admin_revoke_subscription: {
        Args: { p_shop_id: string; p_reason: string }
        Returns: undefined
      }
      admin_set_subscription_expiry: {
        Args: { p_shop_id: string; p_expires_at: string; p_reason: string }
        Returns: undefined
      }
      admin_assign_shop_url: {
        Args: { p_shop_id: string; p_slug: string }
        Returns: undefined
      }
      submit_payment_request: {
        Args: {
          p_shop_id: string
          p_period_id: string
          p_payer_name: string
          p_transfer_reference: string
          p_transferred_on: string
          p_expected_amount: number
          p_expected_currency: string
          p_expected_months: number
          p_requested_slug?: string | null
          p_customer_note?: string | null
          p_plan_slug?: string | null
        }
        Returns: PaymentRequest
      }
      get_shop_menu_url: {
        Args: { p_shop_id: string }
        Returns: { menu_slug: string | null }
      }
      resolve_menu_shop_url: {
        Args: { p_slug: string }
        Returns: Database['public']['Tables']['shops']['Row'] & { menu_slug: string | null }
      }
      resolve_menu_shop: {
        Args: { p_slug: string }
        Returns: Database['public']['Tables']['shops']['Row'][]
      }
      increment_shop_visits: {
        Args: {
          p_shop_id: string
          p_is_qr: boolean
        }
        Returns: undefined
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
