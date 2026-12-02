/** 首次引导只记录在本机；清空全部数据（按前缀删除）后会重新出现。 */
const ONBOARDED_KEY = 'today-role.v1.onboarded';

export function isOnboarded(): boolean {
  try {
    return Boolean(wx.getStorageSync(ONBOARDED_KEY));
  } catch {
    // 存储不可用时不要反复弹引导，按已看过处理
    return true;
  }
}

export function markOnboarded(): void {
  try {
    wx.setStorageSync(ONBOARDED_KEY, true);
  } catch {
    // 忽略存储异常，不阻断记录主流程
  }
}

export function resetOnboarding(): void {
  try {
    wx.removeStorageSync(ONBOARDED_KEY);
  } catch {
    // 忽略
  }
}
