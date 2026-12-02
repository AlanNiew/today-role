import { APP_CONFIG } from './config';
import { createGenerator } from './core/generator/index';
import { createPurchaseService } from './core/purchase';
import { getRepository } from './data/repository';
import { readDevUnlock } from './data/dev-unlock';

App<IAppOption>({
  globalData: {
    repository: getRepository(),
    generator: createGenerator(APP_CONFIG.generatorMode),
    purchases: createPurchaseService(APP_CONFIG.monetizationMode, {
      repository: getRepository(),
      isDevUnlocked: readDevUnlock,
    }),
  },
  onLaunch() {
    // 不登录、不请求网络、不自动写入任何记录。
    // 数据只会在用户主动保存 / 导入演示数据 / 开启 mock 权益时写入本地存储。
  },
});
