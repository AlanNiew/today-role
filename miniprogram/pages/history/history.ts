import { monthLabel, parseDateKey, toDateKey, weekdayLabel } from '../../core/date';
import { groupEntriesByMonthDesc } from '../../core/stats';

interface HistoryRow {
  date: string;
  /** 当月第几天，例如 18 */
  day: string;
  weekday: string;
  status: string;
  scene: string;
  note: string;
}

interface HistoryGroup {
  month: string;
  monthLabel: string;
  rows: HistoryRow[];
}

type TapEvent = { currentTarget: { dataset: { date?: string } } };
type PickerEvent = { detail: { value: string } };

Page({
  data: {
    loading: true,
    count: 0,
    groups: [] as HistoryGroup[],
    /** 补记日期选择器的上限：不允许补未来 */
    todayKey: '',
  },

  async onShow() {
    this.setData({ loading: true, todayKey: toDateKey(new Date()) });
    try {
      const repository = getApp<IAppOption>().globalData.repository;
      const entries = await repository.listEntries();
      const groups = groupEntriesByMonthDesc(entries).map((group) => ({
        month: group.month,
        monthLabel: monthLabel(group.month),
        rows: group.entries.map((entry) => {
          const date = parseDateKey(entry.date);
          return {
            date: entry.date,
            day: String(date.getDate()),
            weekday: weekdayLabel(date),
            status: entry.status,
            scene: entry.scene,
            note: entry.note ?? '',
          };
        }),
      }));
      this.setData({ loading: false, count: entries.length, groups });
    } catch (error) {
      console.error('读取历史记录失败', error);
      this.setData({ loading: false });
      wx.showToast({ title: '本地数据读取失败', icon: 'none' });
    }
  },

  /** 打开某一天的只读回看（mode=history） */
  onOpenEntry(event: TapEvent) {
    const date = event.currentTarget.dataset.date;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return;
    }
    wx.navigateTo({ url: `/pages/today-result/today-result?date=${date}&mode=history` });
  },

  /** 补记一个没有记录的日期：选日期后交给首页进入编辑模式 */
  onPickDate(event: PickerEvent) {
    const date = event.detail.value;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return;
    }
    this.startEditing(date);
  },

  /** 编辑已有记录（catchtap，避免触发行点击的只读回看） */
  onEditEntry(event: TapEvent) {
    const date = event.currentTarget.dataset.date;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return;
    }
    this.startEditing(date);
  },

  startEditing(date: string) {
    getApp<IAppOption>().globalData.pendingEditDate = date;
    wx.switchTab({ url: '/pages/index/index' });
  },

  onGoRecord() {
    wx.switchTab({ url: '/pages/index/index' });
  },
});
