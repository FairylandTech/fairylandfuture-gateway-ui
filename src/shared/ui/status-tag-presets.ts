import {
  ArrowDownOutlined,
  CheckCircleOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  DisconnectOutlined,
  EditOutlined,
  ExclamationCircleFilled,
  ExclamationCircleOutlined,
  ExperimentOutlined,
  FileTextOutlined,
  KeyOutlined,
  LockOutlined,
  LoginOutlined,
  MinusCircleOutlined,
  QuestionCircleOutlined,
  SafetyCertificateOutlined,
  SafetyOutlined,
  StopOutlined,
  SwapOutlined,
  SyncOutlined,
  ThunderboltOutlined,
  UnlockOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { ComponentType } from 'react';

/**
 * 状态标签的颜色:
 * - Ant Design 的预设色:success、warning、error、processing、default
 * - primarySoft:主色浅底。Tag 没有这个预设
 * - errorSolid:实心红底白字,只用于“已过期”“无法连接”
 */
export type StatusTagTone =
  'success' | 'warning' | 'error' | 'processing' | 'default' | 'primarySoft' | 'errorSolid';

export interface StatusTagPreset {
  tone: StatusTagTone;
  icon: ComponentType<{ spin?: boolean; 'aria-hidden'?: boolean }>;
  isSpinning?: boolean;
}

/**
 * 全部状态的颜色和图标,照 design/spec/status-tags.md。文案在 status 命名空间里,key 与预设同名。
 * 状态不只靠颜色表达,每个都有图标和文字。
 */
export const STATUS_TAG_PRESETS = {
  certificateActive: { tone: 'success', icon: CheckCircleOutlined },
  certificateRenewalFailed: { tone: 'warning', icon: ExclamationCircleOutlined },
  certificatePending: { tone: 'processing', icon: SyncOutlined, isSpinning: true },
  certificateDnsNotReady: { tone: 'warning', icon: ClockCircleOutlined },
  certificateFailed: { tone: 'error', icon: CloseCircleOutlined },
  certificateExpired: { tone: 'errorSolid', icon: ExclamationCircleFilled },
  kongHealthy: { tone: 'success', icon: CheckCircleOutlined },
  kongUnreachable: { tone: 'errorSolid', icon: DisconnectOutlined },
  configInSync: { tone: 'success', icon: CheckCircleOutlined },
  configOutOfSync: { tone: 'warning', icon: SyncOutlined },
  acmeEnabled: { tone: 'success', icon: CheckCircleOutlined },
  acmeDisabled: { tone: 'default', icon: StopOutlined },
  acmeProduction: { tone: 'default', icon: SafetyCertificateOutlined },
  acmeStaging: { tone: 'warning', icon: ExperimentOutlined },
  userEnabled: { tone: 'success', icon: CheckCircleOutlined },
  userDisabled: { tone: 'default', icon: StopOutlined },
  roleAdmin: { tone: 'primarySoft', icon: SafetyCertificateOutlined },
  roleUser: { tone: 'default', icon: UserOutlined },
  apiKeyActive: { tone: 'success', icon: CheckCircleOutlined },
  apiKeyExpiringSoon: { tone: 'warning', icon: ClockCircleOutlined },
  apiKeyExpired: { tone: 'error', icon: CloseCircleOutlined },
  apiKeyNeverUsed: { tone: 'default', icon: MinusCircleOutlined },
  apiKeyThisSession: { tone: 'primarySoft', icon: LoginOutlined },
  releaseInUse: { tone: 'primarySoft', icon: CheckOutlined },
  ruleProxy: { tone: 'default', icon: SwapOutlined },
  ruleStatic: { tone: 'default', icon: FileTextOutlined },
  accessIpAllowlist: { tone: 'default', icon: SafetyOutlined },
  accessIpBlocklist: { tone: 'default', icon: StopOutlined },
  accessKey: { tone: 'default', icon: KeyOutlined },
  accessRateLimit: { tone: 'default', icon: ThunderboltOutlined },
  pluginInherit: { tone: 'default', icon: ArrowDownOutlined },
  pluginOverride: { tone: 'primarySoft', icon: EditOutlined },
  pluginDisabled: { tone: 'default', icon: StopOutlined },
  pluginEnforced: { tone: 'primarySoft', icon: LockOutlined },
  pluginOn: { tone: 'success', icon: CheckCircleOutlined },
  pluginOff: { tone: 'default', icon: MinusCircleOutlined },
  impactRelaxed: { tone: 'warning', icon: UnlockOutlined },
  impactReview: { tone: 'warning', icon: QuestionCircleOutlined },
  impactTightened: { tone: 'default', icon: SafetyOutlined },
  impactChanged: { tone: 'default', icon: SwapOutlined },
} as const satisfies Record<string, StatusTagPreset>;

export type StatusTagName = keyof typeof STATUS_TAG_PRESETS;
