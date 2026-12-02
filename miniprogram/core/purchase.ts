import { createFreeEntitlement, createMockProEntitlement, isProActive } from './entitlement';
import type { Repository } from './repository/types';
import type { Entitlement } from './types';

/**
 * 收费通道预留位（当前不接真实支付）。
 * 页面只依赖 PurchaseService；将来接入微信支付时新增 WxpayPurchaseService，
 * 服务端负责下单、回调与权益下发，本地不保存可信的 `isPro`。
 */
export type MonetizationMode = 'off' | 'mock' | 'wxpay';

export interface PurchaseProduct {
  id: string;
  title: string;
  /** 展示价，真实接入后由后台/服务端下发 */
  priceText: string;
  period: 'month';
  note?: string;
}

export type PurchaseFailureCode = 'unavailable' | 'cancelled' | 'failed' | 'not-implemented';

export type PurchaseResult =
  | { ok: true; entitlement: Entitlement }
  | { ok: false; code: PurchaseFailureCode; message: string };

export interface PurchaseService {
  readonly mode: MonetizationMode;
  listProducts(): Promise<PurchaseProduct[]>;
  purchase(productId: string): Promise<PurchaseResult>;
  /** 恢复购买：真实通道应由服务端校验后返回权益；当前 mock 读取本机权益 */
  restore(): Promise<Entitlement | null>;
  /** 仅 mock 模式：关闭模拟权益；其他模式返回 unavailable */
  cancelMock(): Promise<PurchaseResult>;
}

const MOCK_PRODUCT: PurchaseProduct = {
  id: 'mock_pro_month',
  title: 'Mock Pro（开发测试）',
  priceText: '¥0 模拟',
  period: 'month',
  note: '仅写本机，不接微信支付，不产生费用',
};

function unavailable(message = 'Pro 暂未开放'): PurchaseResult {
  return { ok: false, code: 'unavailable', message };
}

export interface PurchaseDeps {
  repository: Repository;
  /** 只有本机解锁（开发调试）时才允许 mock 通道产生权益 */
  isDevUnlocked: () => boolean;
}

class OffPurchaseService implements PurchaseService {
  readonly mode = 'off' as const;

  async listProducts(): Promise<PurchaseProduct[]> {
    return [];
  }

  async purchase(): Promise<PurchaseResult> {
    return unavailable();
  }

  async restore(): Promise<Entitlement | null> {
    return null;
  }

  async cancelMock(): Promise<PurchaseResult> {
    return unavailable();
  }
}

class MockPurchaseService implements PurchaseService {
  readonly mode = 'mock' as const;

  constructor(private readonly deps: PurchaseDeps) {}

  async listProducts(): Promise<PurchaseProduct[]> {
    return this.deps.isDevUnlocked() ? [MOCK_PRODUCT] : [];
  }

  async purchase(productId: string): Promise<PurchaseResult> {
    if (!this.deps.isDevUnlocked()) {
      return unavailable();
    }
    if (productId !== MOCK_PRODUCT.id) {
      return { ok: false, code: 'failed', message: '未知商品' };
    }
    const userId = await this.deps.repository.getUserId();
    const entitlement = createMockProEntitlement(userId, true);
    await this.deps.repository.setEntitlement(entitlement);
    return { ok: true, entitlement };
  }

  async restore(): Promise<Entitlement | null> {
    const entitlement = await this.deps.repository.getEntitlement();
    return isProActive(entitlement) ? entitlement : null;
  }

  async cancelMock(): Promise<PurchaseResult> {
    if (!this.deps.isDevUnlocked()) {
      return unavailable();
    }
    const userId = await this.deps.repository.getUserId();
    const entitlement = createFreeEntitlement(userId);
    await this.deps.repository.setEntitlement(entitlement);
    return { ok: true, entitlement };
  }
}

class WxpayPurchaseService implements PurchaseService {
  readonly mode = 'wxpay' as const;

  constructor() {
    throw new Error(
      'WxpayPurchaseService 尚未实现：需要企业/个体工商户主体、微信支付商户号与后端下单/回调，详见 docs/development-notes.md 的收费预留说明。',
    );
  }

  async listProducts(): Promise<PurchaseProduct[]> {
    throw new Error('WxpayPurchaseService 尚未实现');
  }

  async purchase(): Promise<PurchaseResult> {
    throw new Error('WxpayPurchaseService 尚未实现');
  }

  async restore(): Promise<Entitlement | null> {
    throw new Error('WxpayPurchaseService 尚未实现');
  }

  async cancelMock(): Promise<PurchaseResult> {
    throw new Error('WxpayPurchaseService 尚未实现');
  }
}

export function createPurchaseService(mode: MonetizationMode, deps: PurchaseDeps): PurchaseService {
  switch (mode) {
    case 'mock':
      return new MockPurchaseService(deps);
    case 'wxpay':
      return new WxpayPurchaseService();
    case 'off':
    default:
      return new OffPurchaseService();
  }
}
