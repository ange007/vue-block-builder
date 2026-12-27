import { ref, inject, provide, type InjectionKey, type Ref } from 'vue';

export type BillingPeriod = 'monthly' | 'yearly';

export const PB_BILLING_PERIOD_KEY: InjectionKey<Ref<BillingPeriod>> = Symbol('pb:billing-period');

/**
 * Called by the Price section's render template: provides a shared billing period ('monthly' | 'yearly', default
 * 'monthly') to its price-card children, so the toggle lives once at section level.
 */
export function providePriceBilling(): Ref<BillingPeriod> {
  const period = ref<BillingPeriod>('monthly');

  provide(PB_BILLING_PERIOD_KEY, period);

  return period;
}

/**
 * Called by PriceCard's render template (child). Returns undefined when not
 * rendered under a Price section that provides it (e.g. price-card previewed
 * standalone) — callers should treat that the same as 'monthly'.
 */
export function usePriceBilling(): Ref<BillingPeriod> | undefined {
  return inject(PB_BILLING_PERIOD_KEY, undefined);
}
