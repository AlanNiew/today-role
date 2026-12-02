import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createFreeEntitlement,
  createMockProEntitlement,
  createProEntitlement,
  isProActive,
  normalizePlan,
  planLabel,
} from '../miniprogram/core/entitlement';

test('免费权益：未开通、标签为免费版', () => {
  const free = createFreeEntitlement('u');
  assert.equal(free.plan, 'free');
  assert.equal(isProActive(free), false);
  assert.equal(planLabel(free), '免费版');
});

test('mock 权益：仅开发测试使用，标签为 Mock Pro', () => {
  const pro = createMockProEntitlement('u', true);
  assert.equal(pro.plan, 'mock_pro');
  assert.equal(isProActive(pro), true);
  assert.equal(planLabel(pro), 'Mock Pro');
  assert.equal(planLabel(createMockProEntitlement('u', false)), '免费版');
});

test('真实 Pro 权益：支持到期时间，标签为 Pro', () => {
  const pro = createProEntitlement('u', 2000);
  assert.equal(pro.plan, 'pro');
  assert.equal(isProActive(pro, 1000), true);
  assert.equal(planLabel(pro, 1000), 'Pro');
  assert.equal(isProActive(pro, 2000), false);
  assert.equal(planLabel(pro, 3000), '免费版');
});

test('plan 归一化：未知值回退 free，pro / mock_pro 保留', () => {
  assert.equal(normalizePlan('pro'), 'pro');
  assert.equal(normalizePlan('mock_pro'), 'mock_pro');
  assert.equal(normalizePlan('free'), 'free');
  assert.equal(normalizePlan('vip'), 'free');
  assert.equal(normalizePlan(undefined), 'free');
});
