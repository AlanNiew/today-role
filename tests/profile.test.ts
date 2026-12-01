import assert from 'node:assert/strict';
import test from 'node:test';
import { buildRoleProfile } from '../miniprogram/core/profile';
import { entry } from './helpers';

const TODAY = new Date(2026, 10, 18); // 2026-11-18 周三（本地时区）

test('资料卡：无记录时返回空态与 8/5 行零值', () => {
  const profile = buildRoleProfile([], TODAY);
  assert.equal(profile.totalDays, 0);
  assert.equal(profile.firstDate, null);
  assert.equal(profile.lastDate, null);
  assert.deepEqual(profile.topRoles, []);
  assert.equal(profile.statusRows.length, 8);
  assert.equal(profile.sceneRows.length, 5);
  assert.ok(profile.statusRows.every((row) => row.count === 0 && row.percent === 0));
  assert.equal(profile.averageScore, null);
  assert.equal(profile.weeks.length, 8);
  assert.ok(profile.weeks.every((week) => week.days === 0));
});

test('资料卡：累计天数、首末日期、Top 角色与百分比', () => {
  const entries = [
    entry('2026-11-16', '平稳', '工作/学习'),
    entry('2026-11-17', '平稳', '工作/学习'),
    entry('2026-11-18', '开心', '人际'),
    entry('2026-11-10', '低落', '独处'),
    entry('2026-11-03', '紧绷', '工作/学习'),
    entry('2026-10-28', '兴奋', '身体'),
    entry('2026-10-20', '麻木', '家庭'),
  ];
  const profile = buildRoleProfile(entries, TODAY);

  assert.equal(profile.totalDays, 7);
  assert.equal(profile.firstDate, '2026-10-20');
  assert.equal(profile.lastDate, '2026-11-18');

  assert.equal(profile.topRoles.length, 3);
  assert.deepEqual(profile.topRoles[0], {
    label: '按节奏推进的人',
    status: '平稳',
    scene: '工作/学习',
    count: 2,
    percent: 29,
  });
  // 同为 1 天时：状态参考值高者优先（兴奋 7 > 开心 6）
  assert.equal(profile.topRoles[1].label, '想动起来的行动派');
  assert.equal(profile.topRoles[2].label, '愿意多聊两句的人');

  // 状态/场景行按固定枚举顺序，数量正确
  const steady = profile.statusRows.find((row) => row.status === '平稳');
  assert.equal(steady?.count, 2);
  const work = profile.sceneRows.find((row) => row.scene === '工作/学习');
  assert.equal(work?.count, 3);
  // 场景行按数量降序
  assert.equal(profile.sceneRows[0].scene, '工作/学习');
});

test('资料卡：平均状态参考值保留 1 位小数', () => {
  const entries = [
    entry('2026-11-16', '兴奋', '工作/学习'), // 7
    entry('2026-11-17', '麻木', '工作/学习'), // 0
    entry('2026-11-18', '平稳', '工作/学习'), // 5
  ];
  const profile = buildRoleProfile(entries, TODAY);
  assert.equal(profile.averageScore, 4);
});

test('资料卡：近 8 周按自然周统计（周一为起点，含本周）', () => {
  const entries = [
    entry('2026-11-16', '平稳', '工作/学习'),
    entry('2026-11-17', '平稳', '工作/学习'),
    entry('2026-11-18', '开心', '人际'),
    entry('2026-11-10', '低落', '独处'),
    entry('2026-11-03', '紧绷', '工作/学习'),
    entry('2026-10-28', '兴奋', '身体'),
    entry('2026-10-20', '麻木', '家庭'),
  ];
  const profile = buildRoleProfile(entries, TODAY);

  assert.equal(profile.weeks.length, 8);
  const last = profile.weeks[profile.weeks.length - 1];
  assert.equal(last.weekStart, '2026-11-16');
  assert.equal(last.days, 3);

  const previous = profile.weeks.find((week) => week.weekStart === '2026-11-09');
  assert.equal(previous?.days, 1);
  const earliest = profile.weeks.find((week) => week.weekStart === '2026-10-19');
  assert.equal(earliest?.days, 1);
});
