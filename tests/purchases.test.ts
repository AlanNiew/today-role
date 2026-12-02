import assert from 'node:assert/strict';
import test from 'node:test';
import { APP_CONFIG } from '../miniprogram/config';
import { createPurchaseService, type PurchaseService } from '../miniprogram/core/purchase';
import { MemoryRepository } from '../miniprogram/core/repository/memory';

function makeService(mode: 'off' | 'mock' | 'wxpay', unlocked: boolean): PurchaseService {
  const repository = new MemoryRepository({ userId: 'u_test' });
  return createPurchaseService(mode, {
    repository,
    isDevUnlocked: () => unlocked,
  });
}

test('默认配置：收费通道为 off（不接支付）', () => {
  assert.equal(APP_CONFIG.monetizationMode, 'off');
});

test('off：没有商品、不能购买、不能关闭 mock', async () => {
  const service = makeService('off', true);
  assert.equal(service.mode, 'off');
  assert.deepEqual(await service.listProducts(), []);
  const result = await service.purchase('mock_pro_month');
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.code, 'unavailable');
  }
  assert.equal(await service.restore(), null);
  assert.equal((await service.cancelMock()).ok, false);
});

test('mock：未解锁时等同关闭，不暴露商品', async () => {
  const service = makeService('mock', false);
  assert.deepEqual(await service.listProducts(), []);
  const result = await service.purchase('mock_pro_month');
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.code, 'unavailable');
  }
});

test('mock：解锁后可模拟开通 / 恢复 / 关闭', async () => {
  const repository = new MemoryRepository({ userId: 'u_test' });
  const service = createPurchaseService('mock', {
    repository,
    isDevUnlocked: () => true,
  });

  const products = await service.listProducts();
  assert.equal(products.length, 1);
  assert.equal(products[0].id, 'mock_pro_month');

  const purchase = await service.purchase('mock_pro_month');
  assert.equal(purchase.ok, true);
  assert.equal((await repository.getEntitlement()).plan, 'mock_pro');
  assert.equal((await service.restore())?.isPro, true);

  const unknown = await service.purchase('unknown');
  assert.equal(unknown.ok, false);
  if (!unknown.ok) {
    assert.equal(unknown.code, 'failed');
  }

  const cancel = await service.cancelMock();
  assert.equal(cancel.ok, true);
  assert.equal((await repository.getEntitlement()).isPro, false);
  assert.equal(await service.restore(), null);
});

test('wxpay：预留但未实现，构造时抛明确错误', () => {
  assert.throws(() => makeService('wxpay', true), /WxpayPurchaseService 尚未实现/);
});
