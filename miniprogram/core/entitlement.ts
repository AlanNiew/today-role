import type { Entitlement, Plan } from './types';

export type ProFeature = 'monthly-deep' | 'monthly-history' | 'monthly-action-plan';

export function createFreeEntitlement(userId: string): Entitlement {
  return { userId, isPro: false, plan: 'free' };
}

/** mock 开关：仅写本机，不接支付、不产生费用 */
export function createMockProEntitlement(userId: string, enabled: boolean): Entitlement {
  return enabled ? { userId, isPro: true, plan: 'mock_pro' } : createFreeEntitlement(userId);
}

/**
 * 真实 Pro 权益（预留在支付接入后使用）。
 * 到期时间由服务端下发；本地只读展示，不参与调价/校验。
 */
export function createProEntitlement(userId: string, expiresAt?: number): Entitlement {
  return { userId, isPro: true, plan: 'pro', expiresAt };
}

/** 存储/外部输入归一化：只认 free / pro / mock_pro，未知值回退免费。 */
export function normalizePlan(value: unknown): Plan {
  return value === 'pro' || value === 'mock_pro' ? value : 'free';
}

export function isProActive(
  entitlement: Entitlement | null | undefined,
  now = Date.now(),
): boolean {
  if (!entitlement || !entitlement.isPro) {
    return false;
  }
  if (typeof entitlement.expiresAt === 'number' && entitlement.expiresAt <= now) {
    return false;
  }
  return true;
}

export function canUseFeature(
  feature: ProFeature,
  entitlement: Entitlement | null | undefined,
  now = Date.now(),
): boolean {
  if (
    feature === 'monthly-deep' ||
    feature === 'monthly-history' ||
    feature === 'monthly-action-plan'
  ) {
    return isProActive(entitlement, now);
  }
  return false;
}

export function planLabel(entitlement: Entitlement | null | undefined, now = Date.now()): string {
  if (!isProActive(entitlement, now)) {
    return '免费版';
  }
  return entitlement?.plan === 'pro' ? 'Pro' : 'Mock Pro';
}
