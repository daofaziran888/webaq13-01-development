import type { EntryRow } from '@/data/types'

export const MODULE = 'precip'
export const ENTITY = '降水记录'
export const NAME = '降水记录'
export const OPERATION_TERM = "提交确认"
export const FIELDS = ["记录时段", "降水量", "降水类型", "登记编号", "负责人", "生效版本", "附注"]
export const REQUIRED_FIELDS = ["记录时段", "降水量", "降水类型"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"提交确认": "待确认", "确认降水记录": "已确认", "撤回记录": "已撤回"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function crossReference(rows: EntryRow[], otherModuleRows: Record<string, EntryRow[]>): EntryRow[] {
  const gaugeRows = otherModuleRows['rain_gauge'] ?? []
  const evapRows = otherModuleRows['evap'] ?? []
  return rows.map(row => {
    const hasStation = gaugeRows.some(g => g['站点编号'] === row['站点编号'] && g.status !== '已撤回')
    const evapLinked = evapRows.filter(e => e['站点编号'] === row['站点编号'])
    return { ...row, _station_linked: hasStation, _evap_count: evapLinked.length }
  })
}

export function validateBusiness(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const errors: string[] = []
  const precipRows = allRows['precip'] ?? []
  if (precipRows.some(r => r['记录时段'] === values['记录时段']?.trim() && r['站点编号'] === values['站点编号']?.trim() && r.status !== '已撤回')) {
    errors.push('同一站点同一时段的降水记录已存在')
  }
  if (values['降水量'] && parseFloat(values['降水量']) < 0) {
    errors.push('降水量不能为负值')
  }
  if (values['降水类型'] && !/^(小雨|中雨|大雨|暴雨|大暴雨|特大暴雨|雪|冻雨|冰雹)$/.test(values['降水类型'])) {
    errors.push('降水类型不在标准类别中')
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
