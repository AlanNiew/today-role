import { parseDateKey, toDateKey, weekdayLabel } from '../../core/date';
import { isKnownScene, isKnownStatus } from '../../core/stats';
import { SCENES, STATUSES, type Scene, type Status } from '../../core/types';
import { isOnboarded, markOnboarded } from '../../data/onboarding';

type TapEvent = { currentTarget: { dataset: { value?: string } } };
type NoteEvent = { detail: { value: string } };

const STATUS_TONES: Record<Status, string> = {
  兴奋: 'excited',
  开心: 'joy',
  紧绷: 'tense',
  烦躁: 'irritated',
  平稳: 'calm',
  低落: 'down',
  低电量: 'low',
  麻木: 'numb',
};

const STATUS_HELP =
  '兴奋＝激动、坐不住；开心＝心情好、想笑；紧绷＝心里发紧、放不下；' +
  '烦躁＝容易上火、被打断；平稳＝心情没有大起伏；低落＝心里发闷、提不起劲；' +
  '低电量＝累但还有感觉；麻木＝暂时没什么感觉。';

const SCENE_HELP =
  '工作/学习＝上班、开会、写材料、上课、备考；人际＝朋友/伴侣/同事等来往；' +
  '家庭＝和家人相处；独处＝一个人待着；身体＝睡眠/运动/饮食/身体感受。';

const STATUS_OPTIONS = STATUSES.map((label) => ({ label, tone: STATUS_TONES[label] }));
const SCENE_OPTIONS = SCENES.map((label) => ({ label }));

function greetingOf(hour: number): string {
  if (hour < 6) {
    return '夜深了';
  }
  if (hour < 11) {
    return '早上好';
  }
  if (hour < 14) {
    return '中午好';
  }
  if (hour < 18) {
    return '下午好';
  }
  return '晚上好';
}

Page({
  data: {
    todayKey: '',
    todayMonthDay: '',
    todayWeekday: '',
    greeting: '你好',
    statusOptions: STATUS_OPTIONS,
    sceneOptions: SCENE_OPTIONS,
    selectedStatus: '' as Status | '',
    selectedScene: '' as Scene | '',
    note: '',
    /** 已记录时展示「状态 × 场景」，方便扫一眼今天记了什么 */
    todayCombo: '',
    /** 备注默认收起，把主按钮留在首屏 */
    noteExpanded: false,
    hasEntry: false,
    /** 补记模式：非空表示正在编辑该日期（YYYY-MM-DD），保存时写到这天 */
    editingDate: '',
    editingLabel: '',
    /** 首次引导：仅在全新用户（无任何记录）第一次进入时展示 */
    showOnboarding: false,
    onboardingStep: 1,
    onboardingDots: [1, 2, 3],
    saving: false,
    loading: true,
  },

  async onShow() {
    const app = getApp<IAppOption>();
    const pending = app.globalData.pendingEditDate;
    if (pending) {
      // 一次性参数：读取后立刻清空，避免返回首页时又进入补记
      app.globalData.pendingEditDate = undefined;
      await this.loadEntryFor(pending, true);
      await this.maybeShowOnboarding();
      return;
    }
    await this.loadEntryFor(toDateKey(new Date()), false);
    await this.maybeShowOnboarding();
  },

  /**
   * 老用户升级（已有记录）不打扰，直接标记为已看过；
   * 全新用户才展示 3 步引导。
   */
  async maybeShowOnboarding() {
    if (isOnboarded()) {
      return;
    }
    try {
      const repository = getApp<IAppOption>().globalData.repository;
      const entries = await repository.listEntries();
      if (entries.length > 0) {
        markOnboarded();
        return;
      }
      this.setData({ showOnboarding: true, onboardingStep: 1 });
    } catch (error) {
      console.error('检查首次引导失败', error);
    }
  },

  /**
   * 载入某一天的状态/场景/备注。
   * editing=true 时进入补记模式，页头仍显示今天，顶部横幅标明正在补记的日期。
   */
  async loadEntryFor(dateKey: string, editing: boolean) {
    const today = new Date();
    const todayKey = toDateKey(today);
    const todayDate = parseDateKey(todayKey);
    const targetDate = parseDateKey(dateKey);
    this.setData({
      todayKey,
      todayMonthDay: `${todayDate.getMonth() + 1}月${todayDate.getDate()}日`,
      todayWeekday: weekdayLabel(todayDate),
      greeting: greetingOf(today.getHours()),
      editingDate: editing ? dateKey : '',
      editingLabel: editing ? `${targetDate.getMonth() + 1}月${targetDate.getDate()}日` : '',
      loading: true,
    });
    try {
      const repository = getApp<IAppOption>().globalData.repository;
      const entry = await repository.getEntry(dateKey);
      this.setData({
        selectedStatus: entry ? entry.status : '',
        selectedScene: entry ? entry.scene : '',
        note: entry && entry.note ? entry.note : '',
        todayCombo: entry ? `${entry.status} × ${entry.scene}` : '',
        noteExpanded: Boolean(entry && entry.note),
        hasEntry: Boolean(entry),
        loading: false,
      });
    } catch (error) {
      console.error('读取记录失败', error);
      this.setData({ loading: false });
      wx.showToast({ title: '本地数据读取失败', icon: 'none' });
    }
  },

  onSelectStatus(event: TapEvent) {
    if (this.data.loading) {
      return;
    }
    const value = event.currentTarget.dataset.value;
    if (!value || !isKnownStatus(value)) {
      return;
    }
    this.setData({ selectedStatus: value });
  },

  onSelectScene(event: TapEvent) {
    if (this.data.loading) {
      return;
    }
    const value = event.currentTarget.dataset.value;
    if (!value || !isKnownScene(value)) {
      return;
    }
    this.setData({ selectedScene: value });
  },

  onShowStatusHelp() {
    wx.showModal({
      title: '状态怎么选',
      content: STATUS_HELP,
      showCancel: false,
      confirmText: '知道了',
    });
  },

  onShowSceneHelp() {
    wx.showModal({
      title: '场景怎么选',
      content: SCENE_HELP,
      showCancel: false,
      confirmText: '知道了',
    });
  },

  onNoteInput(event: NoteEvent) {
    this.setData({ note: event.detail.value.slice(0, 100) });
  },

  onExpandNote() {
    this.setData({ noteExpanded: true });
  },

  onCollapseNote() {
    this.setData({ noteExpanded: false });
  },

  /** 退出补记模式，回到今天的记录 */
  async onCancelEdit() {
    await this.loadEntryFor(toDateKey(new Date()), false);
  },

  onOnboardingNext() {
    this.setData({ onboardingStep: Math.min(3, this.data.onboardingStep + 1) });
  },

  onOnboardingFinish() {
    markOnboarded();
    this.setData({ showOnboarding: false });
  },

  onOnboardingSkip() {
    markOnboarded();
    this.setData({ showOnboarding: false });
  },

  /** 已记录时直接查看今日碎片，不必再保存一次 */
  onOpenTodayResult() {
    wx.navigateTo({ url: `/pages/today-result/today-result?date=${this.data.todayKey}` });
  },

  async onSave() {
    if (this.data.saving) {
      return;
    }
    const { selectedStatus, selectedScene, note, editingDate } = this.data;
    if (!selectedStatus) {
      wx.showToast({ title: '先选一个状态', icon: 'none' });
      return;
    }
    if (!selectedScene) {
      wx.showToast({ title: '再选一个场景', icon: 'none' });
      return;
    }

    const now = new Date();
    const isEditing = Boolean(editingDate);
    const saveDate = isEditing ? editingDate : toDateKey(now);

    // 跨天保护：页面可能在前一天打开、过零点后才点保存。
    // 这时按「此刻的日期」落库并刷新页头，避免把记录写到昨天。
    // 补记模式按用户选定的日期保存，不做跨天改写。
    const crossedDay = !isEditing && saveDate !== this.data.todayKey;

    this.setData({ saving: true });
    try {
      const repository = getApp<IAppOption>().globalData.repository;
      let hasEntry = this.data.hasEntry;
      if (crossedDay) {
        const existing = await repository.getEntry(saveDate);
        hasEntry = Boolean(existing);
        const saveDateValue = parseDateKey(saveDate);
        this.setData({
          todayKey: saveDate,
          todayMonthDay: `${saveDateValue.getMonth() + 1}月${saveDateValue.getDate()}日`,
          todayWeekday: weekdayLabel(saveDateValue),
          greeting: greetingOf(now.getHours()),
          todayCombo: existing ? `${existing.status} × ${existing.scene}` : '',
          hasEntry,
        });
      }

      await repository.upsertEntry({
        date: saveDate,
        status: selectedStatus,
        scene: selectedScene,
        note,
      });
      this.setData({ hasEntry: true, saving: false });

      if (isEditing) {
        wx.showToast({ title: '已保存补记', icon: 'none' });
        wx.navigateTo({
          url: `/pages/today-result/today-result?date=${saveDate}&mode=history`,
        });
        return;
      }

      if (crossedDay) {
        wx.showToast({ title: '已跨天，记录到今天', icon: 'none' });
      }
      wx.navigateTo({
        url: `/pages/today-result/today-result?date=${saveDate}&saved=${hasEntry ? 'updated' : 'created'}`,
      });
    } catch (error) {
      console.error('保存记录失败', error);
      this.setData({ saving: false });
      const message = error instanceof Error ? error.message : '保存失败，请重试';
      wx.showToast({ title: message, icon: 'none' });
    }
  },
});
