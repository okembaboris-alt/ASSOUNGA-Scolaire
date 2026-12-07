export type SubscriptionPlan = 'lite' | 'premium'

export function isPremium(plan: SubscriptionPlan | null | undefined): boolean {
  return plan === 'premium'
}
