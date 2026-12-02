import { monthKey, monthLabel } from '../../core/date';
import { isProActive, planLabel } from '../../core/entitlement';
import { filterByMonth, isSnapshotFresh, percent, uniqueRecordedDays } from '../../core/stats';
import { STATUS_COLORS } from '../../core/theme';
import type { MonthlyCard, MonthlyInsights, SceneCount, Status } from '../../core/types';
import { STATUSES } from '../../core/types';
import { readDevUnlock } from '../../data/dev-unlock';

interface DistributionRow {
  status: Status;
  count: number;
  percent: number;
  color: string;
}

interface SceneRow extends SceneCount {
  percent: number;
}

Page({
  data: {
    loading: true,
    blocked: false,
    error: '',
    month: '',
    monthLabel: '',
    monthShort: '',
    recordedDays: 0,
    requiredDays: 10,
    progress: 0,
    message: '',
    distribution: [] as DistributionRow[],
    topScenes: [] as SceneRow[],
    tension: '',
    actionSuggestion: '',
    isPro: false,
    planText: '免费版',
    /** Mock Pro 只在开发者工具 / 体验版可见，正式版隐藏深度内容与 Pro 文案 */
    showPro: false,
    insights: null as MonthlyInsights | null,
  },

  async onShow() {
    this.setData({
      loading: true,
      blocked: false,
      error: '',
      distribution: [],
      topScenes: [],
      tension: '',
      actionSuggestion: '',
      isPro: false,
      planText: '免费版',
      showPro: false,
      insights: null,
    });
    try {
      const app = getApp<IAppOption>();
      const repository = app.globalData.repository;
      const today = new Date();
      const month = monthKey(today);
      const userId = await repository.getUserId();
      const entries = await repository.listEntries();
      const days = uniqueRecordedDays(filterByMonth(entries, month)).length;

      // 复用「今天生成且此后没有新记录」的月卡缓存，避免每次进入都全量重算。
      // 记录变更 / 跨天 / 清空 / 演示数据都会让缓存失效（清空与替换记录会主动删缓存）。
      const cached = await repository.getMonthlyCard(month);
      let card: MonthlyCard | null =
        cached && days >= 10 && isSnapshotFresh(cached.generatedAt, entries, today) ? cached : null;

      if (!card) {
        const result = await app.globalData.generator.generateMonthlyCard({
          entries,
          month,
          today,
          userId,
        });

        if (!result.ok) {
          this.setData({
            loading: false,
            blocked: true,
            month,
            monthLabel: monthLabel(month),
            monthShort: month.replace('-', '.'),
            recordedDays: result.recordedDays,
            requiredDays: result.requiredDays,
            progress: percent(result.recordedDays, result.requiredDays),
            message: result.message,
          });
          return;
        }

        card = result.value;
        await repository.saveMonthlyCard(card);
      }

      const entitlement = await repository.getEntitlement();
      const pro = isProActive(entitlement);
      // 真实 Pro 权益始终可见；未开通时仅在开发解锁下保留 mock 引导，正式用户看不到 Pro 文案
      const showPro = pro || readDevUnlock();

      let insights: MonthlyInsights | null = null;
      if (pro) {
        try {
          insights = await app.globalData.generator.buildMonthlyInsights({
            entries,
            card,
            month,
            today,
          });
        } catch (error) {
          console.error('生成 Pro 深度内容失败', error);
          wx.showToast({ title: '深度内容生成失败', icon: 'none' });
        }
      }

      const distribution = STATUSES.map((status) => ({
        status,
        count: card.statusDistribution[status],
        percent: percent(card.statusDistribution[status], days),
        color: STATUS_COLORS[status],
      }));
      const scenes = card.topScenes.map((item) => ({
        scene: item.scene,
        count: item.count,
        percent: percent(item.count, days),
      }));

      this.setData({
        loading: false,
        blocked: false,
        month,
        monthLabel: monthLabel(month),
        monthShort: month.replace('-', '.'),
        recordedDays: days,
        distribution,
        topScenes: scenes,
        tension: card.tension ?? '',
        actionSuggestion: card.actionSuggestion ?? '',
        isPro: pro,
        planText: showPro ? planLabel(entitlement) : '免费版',
        showPro,
        insights,
      });
    } catch (error) {
      console.error('生成月卡失败', error);
      this.setData({ loading: false, blocked: false, error: '生成失败，请稍后重试。' });
    }
  },

  onRefresh() {
    this.onShow();
  },

  onGoRecord() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  onOpenPaywall() {
    if (!this.data.showPro) {
      return;
    }
    wx.navigateTo({ url: '/pages/paywall/paywall' });
  },
});
