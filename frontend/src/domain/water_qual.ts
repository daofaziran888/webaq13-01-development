import type { EntryRow } from '@/data/types'

export const MODULE = 'water_qual'
export const ENTITY = '水质参数'
export const NAME = '水质参数'
export const OPERATION_TERM = "提交确认"
export const FIELDS = ["采样编号", "溶解氧", "电导率", "登记编号", "负责人", "生效版本", "附注"]
export const REQUIRED_FIELDS = ["采样编号", "溶解氧", "电导率"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"提交确认": "待确认", "确认水质参数": "已确认", "撤回记录": "已撤回"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function crossReference(rows: EntryRow[], otherModuleRows: Record<string, EntryRow[]>): EntryRow[] {
  const wlRows = otherModuleRows['water_level'] ?? []
  return rows.map(row => {
    const hasWL = wlRows.some(w => w['采样编号'] === row['采样编号'] && w.status !== '已撤回')
    return { ...row, _wl_linked: hasWL }
  })
}

export function validateBusiness(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const errors: string[] = []
  const wqRows = allRows['water_qual'] ?? []
  if (wqRows.some(r => r['采样编号'] === values['采样编号']?.trim() && r.status !== '已撤回')) {
    errors.push('采样编号已存在且未被撤回')
  }
  if (values['溶解氧'] && parseFloat(values['溶解氧']) < 0) {
    errors.push('溶解氧不能为负值')
  }
  if (values['电导率'] && parseFloat(values['电导率']) < 0) {
    errors.push('电导率不能为负值')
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
