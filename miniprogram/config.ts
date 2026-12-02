import type { GeneratorMode } from './core/generator/index';
import type { MonetizationMode } from './core/purchase';

export type DataMode = 'local' | 'cloud';

export interface AppConfig {
  /** MVP 默认 local；切云开发时改成 cloud 并实现 CloudRepository */
  dataMode: DataMode;
  /** MVP 默认 rule；接入 LLM 后改成 llm */
  generatorMode: GeneratorMode;
  /**
   * 收费通道预留位：
   * - off：完全关闭购买（默认；正式版无任何 Pro 购买入口）
   * - mock：仅本机解锁后可用的模拟通道（开发调试）
   * - wxpay：预留，未实现（会抛明确错误，需要商户号 + 服务端下单/回调）
   */
  monetizationMode: MonetizationMode;
  storagePrefix: string;
  /** 展示用版本号；发版时与小程序后台提交的版本保持一致 */
  appVersion: string;
}

export const APP_CONFIG: AppConfig = {
  dataMode: 'local',
  generatorMode: 'rule',
  monetizationMode: 'off',
  storagePrefix: 'today-role.v1.',
  appVersion: '1.4.0',
};
