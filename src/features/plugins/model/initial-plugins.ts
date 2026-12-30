import {
  canSetAt,
  type PluginConfig,
  type PluginDefinition,
  type PluginLevel,
  type PluginRuleType,
} from './plugin';
import { createFormValues, formValuesToConfig, type PluginFormValues } from './plugin-form';

/** 新建站点或新增规则时,表单里添加的一个插件。没有添加的继承上级,不提交 */
export interface InitialPluginEntry {
  name: string;
  mode: 'OVERRIDE' | 'DISABLED';
  config: PluginFormValues;
}

/** 与站点一起提交的插件,以插件名为键 */
export type InitialPlugins = Record<
  string,
  { mode: 'OVERRIDE'; config: PluginConfig } | { mode: 'DISABLED' }
>;

export interface InitialPluginTarget {
  level: Exclude<PluginLevel, 'GLOBAL'>;
  /** 规则的类型。站点这一层没有 */
  ruleType?: PluginRuleType;
}

export function isApplicable(
  definition: PluginDefinition,
  { level, ruleType }: InitialPluginTarget,
): boolean {
  return (
    canSetAt(definition, level) &&
    (ruleType === undefined || definition.ruleTypes.includes(ruleType))
  );
}

export function createInitialPluginEntry(definition: PluginDefinition): InitialPluginEntry {
  return { name: definition.name, mode: 'OVERRIDE', config: createFormValues(definition) };
}

/** 表单的值由界面填写,这里只取认识的部分 */
export function readInitialPluginEntries(value: unknown): InitialPluginEntry[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item: Partial<InitialPluginEntry> | undefined): InitialPluginEntry[] =>
    typeof item?.name === 'string'
      ? [
          {
            name: item.name,
            mode: item.mode === 'DISABLED' ? 'DISABLED' : 'OVERRIDE',
            config: item.config ?? {},
          },
        ]
      : [],
  );
}

/** 表单 → 提交的内容。添加之后规则改了类型,不再适用的插件不提交 */
export function buildInitialPlugins(
  definitions: readonly PluginDefinition[],
  value: unknown,
  target: InitialPluginTarget,
): InitialPlugins {
  const plugins: InitialPlugins = {};
  for (const entry of readInitialPluginEntries(value)) {
    const definition = definitions.find((item) => item.name === entry.name);
    if (definition && isApplicable(definition, target)) {
      plugins[entry.name] =
        entry.mode === 'DISABLED'
          ? { mode: 'DISABLED' }
          : { mode: 'OVERRIDE', config: formValuesToConfig(definition, entry.config) };
    }
  }
  return plugins;
}
