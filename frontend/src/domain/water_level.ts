import type { EntryRow } from '@/data/types'

export const MODULE = 'water_level'
export const ENTITY = '水位记录'
export const NAME = '水位记录'
export const OPERATION_TERM = "提交确认"
export const FIELDS = ["记录时刻", "水位读数", "水尺编号", "登记编号", "负责人", "生效版本", "附注"]
export const REQUIRED_FIELDS = ["记录时刻", "水位读数", "水尺编号"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"提交确认": "待确认", "确认水位记录": "已确认", "撤回记录": "已撤回"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function crossReference(rows: EntryRow[], otherModuleRows: Record<string, EntryRow[]>): EntryRow[] {
  const gaugeRows = otherModuleRows['gauge_station'] ?? []
  const dischargeRows = otherModuleRows['discharge'] ?? []
  return rows.map(row => {
    const hasStation = gaugeRows.some(g => g['站号编号'] === row['水尺编号'] && g.status !== '已撤回')
    const disLinked = dischargeRows.filter(d => d['水尺编号'] === row['水尺编号'])
    return { ...row, _station_linked: hasStation, _discharge_count: disLinked.length }
  })
}

export function validateBusiness(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const errors: string[] = []
  const wlRows = allRows['water_level'] ?? []
  if (wlRows.some(r => r['记录时刻'] === values['记录时刻']?.trim() && r['水尺编号'] === values['水尺编号']?.trim() && r.status !== '已撤回')) {
    errors.push('同一水尺同一时刻的记录已存在')
  }
  if (values['水位读数'] && parseFloat(values['水位读数']) < -10) {
    errors.push('水位读数异常，低于-10m')
  }
  if (values['记录时刻'] && !/^\d{4}-\d{2}-\d{2}/.test(values['记录时刻'])) {
    errors.push('记录时刻格式应为YYYY-MM-DD')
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
