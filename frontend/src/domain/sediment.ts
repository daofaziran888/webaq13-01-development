import type { EntryRow } from '@/data/types'

export const MODULE = 'sediment'
export const ENTITY = '泥沙监测'
export const NAME = '泥沙监测'
export const OPERATION_TERM = "提交确认"
export const FIELDS = ["样品编号", "含沙量", "颗粒级配", "登记编号", "负责人", "生效版本", "附注"]
export const REQUIRED_FIELDS = ["样品编号", "含沙量", "颗粒级配"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"提交确认": "待确认", "确认泥沙监测": "已确认", "撤回记录": "已撤回"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function crossReference(rows: EntryRow[], otherModuleRows: Record<string, EntryRow[]>): EntryRow[] {
  const disRows = otherModuleRows['discharge'] ?? []
  return rows.map(row => {
    const hasDis = disRows.some(d => d['测验编号'] === row['样品编号'] && d.status !== '已撤回')
    return { ...row, _discharge_linked: hasDis }
  })
}

export function validateBusiness(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const errors: string[] = []
  const sedRows = allRows['sediment'] ?? []
  if (sedRows.some(r => r['样品编号'] === values['样品编号']?.trim() && r.status !== '已撤回')) {
    errors.push('样品编号已存在且未被撤回')
  }
  if (values['含沙量'] && parseFloat(values['含沙量']) < 0) {
    errors.push('含沙量不能为负值')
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
