import { createMockProEntitlement, isProActive, planLabel } from '../../core/entitlement';
import type { PurchaseProduct } from '../../core/purchase';
import { readDevUnlock } from '../../data/dev-unlock';

type PurchaseTapEvent = { currentTarget: { dataset: { id?: string } } };

Page({
  data: {
    loading: true,
    purchasing: false,
    isPro: false,
    planText: '免费版',
    /** off / mock / wxpay：页面只读，不决定通道 */
    mode: 'off',
    products: [] as PurchaseProduct[],
    /** 本机调试解锁：只用于展示「模拟开通」调试入口，不代表可购买 */
    devUnlocked: false,
  },

  async onShow() {
    this.setData({ loading: true });
    try {
      const app = getApp<IAppOption>();
      const [products, entitlement] = await Promise.all([
        app.globalData.purchases.listProducts(),
        app.globalData.repository.getEntitlement(),
      ]);
      const isPro = isProActive(entitlement);
      this.setData({
        loading: false,
        products,
        isPro,
        planText: planLabel(entitlement),
        mode: app.globalData.purchases.mode,
        devUnlocked: readDevUnlock(),
      });
    } catch (error) {
      console.error('读取付费信息失败', error);
      this.setData({ loading: false });
      wx.showToast({ title: '读取失败，请重试', icon: 'none' });
    }
  },

  /** 真实商品购买入口：当前 mode=off 时没有商品，不会被触发 */
  async onPurchase(event: PurchaseTapEvent) {
    const id = event.currentTarget.dataset.id;
    if (!id || this.data.purchasing) {
      return;
    }
    this.setData({ purchasing: true });
    try {
      const result = await getApp<IAppOption>().globalData.purchases.purchase(id);
      if (result.ok) {
        wx.showToast({ title: '已开通', icon: 'success' });
        await this.onShow();
      } else {
        wx.showToast({ title: result.message, icon: 'none' });
      }
    } catch (error) {
      console.error('购买失败', error);
      wx.showToast({ title: '购买失败，请重试', icon: 'none' });
    } finally {
      this.setData({ purchasing: false });
    }
  },

  /** 开发调试：模拟开通 / 关闭 Mock Pro（仅本机解锁后可见） */
  onToggleMock() {
    if (this.data.purchasing) {
      return;
    }
    if (!readDevUnlock()) {
      wx.showToast({ title: '未解锁调试', icon: 'none' });
      return;
    }
    const next = !this.data.isPro;
    wx.showModal({
      title: next ? '模拟开通 Pro' : '关闭 Mock Pro',
      content: next
        ? '仅在本机写入 mock 权益，不接微信支付，不会产生任何费用。'
        : '将恢复免费版展示；已有记录不会被删除。',
      confirmText: next ? '模拟开通' : '关闭',
      success: async (result) => {
        if (!result.confirm) {
          return;
        }
        this.setData({ purchasing: true });
        try {
          const repository = getApp<IAppOption>().globalData.repository;
          const userId = await repository.getUserId();
          const nextEntitlement = createMockProEntitlement(userId, next);
          await repository.setEntitlement(nextEntitlement);
          wx.showToast({ title: next ? '已模拟开通' : '已关闭', icon: 'success' });
          await this.onShow();
        } catch (error) {
          console.error('更新权益失败', error);
          wx.showToast({ title: '操作失败，请重试', icon: 'none' });
        } finally {
          this.setData({ purchasing: false });
        }
      },
    });
  },

  onBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack();
    } else {
      wx.switchTab({ url: '/pages/settings/settings' });
    }
  },
});
