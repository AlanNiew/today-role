import { addDays, startOfWeekMonday, toDateKey } from './date';
import { labelOf } from './labels';
import { countByScene, countByStatus, percent, statusScore, uniqueRecordedDays } from './stats';
import { SCENES, STATUSES, type DailyEntry, type Scene, type Status } from './types';

export interface RoleCount {
  label: string;
  status: Status;
  scene: Scene;
  count: number;
  percent: number;
}

export interface StatusRow {
  status: Status;
  count: number;
  percent: number;
}

export interface SceneRow {
  scene: Scene;
  count: number;
  percent: number;
}

export interface WeekPoint {
  weekStart: string;
  /** 展示用短标签，如 11/24 */
  label: string;
  days: number;
}

export interface RoleProfile {
  totalDays: number;
  firstDate: string | null;
  lastDate: string | null;
  /** 出现最多的角色，最多 3 个；同数量时按状态参考值、场景顺序稳定排序 */
  topRoles: RoleCount[];
  statusRows: StatusRow[];
  sceneRows: SceneRow[];
  /** 最近 8 周（含本周），从旧到新 */
  weeks: WeekPoint[];
  /** 平均状态参考值，1 位小数；无记录时为 null */
  averageScore: number | null;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function weekLabel(date: Date): string {
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

/**
 * 把全部记录聚合成「个人角色资料卡」。
 * 纯函数：不依赖 wx，只做统计与查表，便于单测。
 */
export function buildRoleProfile(entries: DailyEntry[], today: Date): RoleProfile {
  const totalDays = uniqueRecordedDays(entries).length;

  if (totalDays === 0) {
    return {
      totalDays: 0,
      firstDate: null,
      lastDate: null,
      topRoles: [],
      statusRows: STATUSES.map((status) => ({ status, count: 0, percent: 0 })),
      sceneRows: SCENES.map((scene) => ({ scene, count: 0, percent: 0 })),
      weeks: buildWeeks(entries, today),
      averageScore: null,
    };
  }

  const dates = entries.map((entry) => entry.date).sort();
  const statusCounts = countByStatus(entries);
  const sceneCounts = countByScene(entries);

  const comboCounts = new Map<string, { status: Status; scene: Scene; count: number }>();
  for (const entry of entries) {
    const key = `${entry.status}|${entry.scene}`;
    const current = comboCounts.get(key);
    if (current) {
      current.count += 1;
    } else {
      comboCounts.set(key, { status: entry.status, scene: entry.scene, count: 1 });
    }
  }

  const topRoles = [...comboCounts.values()]
    .sort((a, b) => {
      if (b.count !== a.count) {
        return b.count - a.count;
      }
      if (statusScore(b.status) !== statusScore(a.status)) {
        return statusScore(b.status) - statusScore(a.status);
      }
      return SCENES.indexOf(a.scene) - SCENES.indexOf(b.scene);
    })
    .slice(0, 3)
    .map((item) => ({
      label: labelOf(item.status, item.scene),
      status: item.status,
      scene: item.scene,
      count: item.count,
      percent: percent(item.count, totalDays),
    }));

  const scoreSum = entries.reduce((sum, entry) => sum + statusScore(entry.status), 0);

  return {
    totalDays,
    firstDate: dates[0] ?? null,
    lastDate: dates[dates.length - 1] ?? null,
    topRoles,
    statusRows: STATUSES.map((status) => ({
      status,
      count: statusCounts[status],
      percent: percent(statusCounts[status], totalDays),
    })),
    sceneRows: SCENES.map((scene) => ({
      scene,
      count: sceneCounts[scene],
      percent: percent(sceneCounts[scene], totalDays),
    })).sort((a, b) => b.count - a.count || SCENES.indexOf(a.scene) - SCENES.indexOf(b.scene)),
    weeks: buildWeeks(entries, today),
    averageScore: round1(scoreSum / entries.length),
  };
}

function buildWeeks(entries: DailyEntry[], today: Date): WeekPoint[] {
  const recorded = new Set(entries.map((entry) => entry.date));
  const weeks: WeekPoint[] = [];

  for (let offset = 7; offset >= 0; offset -= 1) {
    const weekStartDate = startOfWeekMonday(addDays(today, -offset * 7));
    const weekStart = toDateKey(weekStartDate);
    let days = 0;
    for (let index = 0; index < 7; index += 1) {
      if (recorded.has(toDateKey(addDays(weekStartDate, index)))) {
        days += 1;
      }
    }
    weeks.push({ weekStart, label: weekLabel(weekStartDate), days });
  }

  return weeks;
}
