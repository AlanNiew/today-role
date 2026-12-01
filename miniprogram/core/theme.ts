import type { Status } from './types';

/** 状态色板：首页色点、月卡分布、资料卡分布共用，保证同一状态全站同色。 */
export const STATUS_COLORS: Record<Status, string> = {
  兴奋: '#d99a3d',
  开心: '#e0a95a',
  紧绷: '#c17a58',
  烦躁: '#b4635f',
  平稳: '#5f8a6e',
  低落: '#8b7f9d',
  低电量: '#6f87a6',
  麻木: '#948c7e',
};

/** 场景色板：资料卡场景分布用低饱和纸感色。 */
export const SCENE_COLORS = {
  '工作/学习': '#5f8a6e',
  人际: '#c17a58',
  家庭: '#d99a3d',
  独处: '#6f87a6',
  身体: '#8b7f9d',
} as const;
