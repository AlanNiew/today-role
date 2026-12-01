import { formatMonthDay } from '../../core/date';
import { buildRoleProfile } from '../../core/profile';
import type { RoleCount, SceneRow, StatusRow, WeekPoint } from '../../core/profile';
import { SCENE_COLORS, STATUS_COLORS } from '../../core/theme';

interface RoleRow extends RoleCount {
  rank: string;
}

interface StatusRowView extends StatusRow {
  color: string;
}

interface SceneRowView extends SceneRow {
  color: string;
}

interface WeekBar extends WeekPoint {
  height: number;
}

Page({
  data: {
    loading: true,
    empty: true,
    totalDays: 0,
    firstLabel: '',
    lastLabel: '',
    averageScore: '',
    topRoles: [] as RoleRow[],
    statusRows: [] as StatusRowView[],
    sceneRows: [] as SceneRowView[],
    weeks: [] as WeekBar[],
    /** 记录不足 7 天时提示画像还在形成 */
    growing: false,
  },

  async onShow() {
    this.setData({ loading: true });
    try {
      const repository = getApp<IAppOption>().globalData.repository;
      const entries = await repository.listEntries();
      const profile = buildRoleProfile(entries, new Date());
      const maxWeekDays = Math.max(1, ...profile.weeks.map((week) => week.days));

      this.setData({
        loading: false,
        empty: profile.totalDays === 0,
        totalDays: profile.totalDays,
        firstLabel: profile.firstDate ? formatMonthDay(profile.firstDate) : '',
        lastLabel: profile.lastDate ? formatMonthDay(profile.lastDate) : '',
        averageScore: profile.averageScore === null ? '' : String(profile.averageScore),
        topRoles: profile.topRoles.map((role, index) => ({
          ...role,
          rank: `0${index + 1}`,
        })),
        statusRows: profile.statusRows.map((row) => ({
          ...row,
          color: STATUS_COLORS[row.status],
        })),
        sceneRows: profile.sceneRows.map((row) => ({
          ...row,
          color: SCENE_COLORS[row.scene],
        })),
        weeks: profile.weeks.map((week) => ({
          ...week,
          height: Math.max(6, Math.round((week.days / maxWeekDays) * 100)),
        })),
        growing: profile.totalDays > 0 && profile.totalDays < 7,
      });
    } catch (error) {
      console.error('读取角色资料卡失败', error);
      this.setData({ loading: false, empty: true });
      wx.showToast({ title: '本地数据读取失败', icon: 'none' });
    }
  },

  onGoRecord() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  onOpenHistory() {
    wx.navigateTo({ url: '/pages/history/history' });
  },
});
