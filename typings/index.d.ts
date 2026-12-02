/// <reference types="miniprogram-api-typings" />

interface IAppOption {
  globalData: {
    repository: import('../miniprogram/core/repository/types').Repository;
    generator: import('../miniprogram/core/generator/types').RoleGenerator;
    /** 收费通道（当前 off）：页面只依赖接口，不直接写权益 */
    purchases: import('../miniprogram/core/purchase').PurchaseService;
    /**
     * 从历史页发起「补记 / 编辑某天」时写入；首页 onShow 读取后立即清空。
     * 因为 tabBar 页面不能带参数，用 globalData 传递一次性的目标日期。
     */
    pendingEditDate?: string;
  };
}
