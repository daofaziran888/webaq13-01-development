import type { EntryRow } from '@/data/types'

export const MODULE = 'evap'
export const ENTITY = '蒸发观测'
export const NAME = '蒸发观测'
export const OPERATION_TERM = "提交确认"
export const FIELDS = ["观测日期", "蒸发量", "观测器型号", "登记编号", "负责人", "生效版本", "附注"]
export const REQUIRED_FIELDS = ["观测日期", "蒸发量", "观测器型号"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"提交确认": "待确认", "确认蒸发观测": "已确认", "撤回记录": "已撤回"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function crossReference(rows: EntryRow[], otherModuleRows: Record<string, EntryRow[]>): EntryRow[] {
  const precipRows = otherModuleRows['precip'] ?? []
  return rows.map(row => {
    const hasPrecip = precipRows.some(p => p['观测器型号'] === row['观测器型号'] && p.status !== '已撤回')
    return { ...row, _precip_linked: hasPrecip }
  })
}

export function validateBusiness(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const errors: string[] = []
  const evapRows = allRows['evap'] ?? []
  if (evapRows.some(r => r['观测日期'] === values['观测日期']?.trim() && r['观测器型号'] === values['观测器型号']?.trim() && r.status !== '已撤回')) {
    errors.push('同一日期同一观测器的蒸发记录已存在')
  }
  if (values['蒸发量'] && parseFloat(values['蒸发量']) < 0) {
    errors.push('蒸发量不能为负值')
  }
  if (values['观测日期'] && !/^\d{4}-\d{2}-\d{2}$/.test(values['观测日期'])) {
    errors.push('观测日期格式应为YYYY-MM-DD')
  }
  return errors
}

export function domainSnapshot(rows: EntryRow[]) {
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((row) => row.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((status) => [status, rows.filter((row) => row.status === status).length]),
    ),
  }
}
