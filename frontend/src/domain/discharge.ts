import type { EntryRow } from '@/data/types'

export const MODULE = 'discharge'
export const ENTITY = '流量测验'
export const NAME = '流量测验'
export const OPERATION_TERM = "提交确认"
export const FIELDS = ["测验编号", "测验方法", "断面流量", "登记编号", "负责人", "生效版本", "附注"]
export const REQUIRED_FIELDS = ["测验编号", "测验方法", "断面流量"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"提交确认": "待确认", "确认流量测验": "已确认", "撤回记录": "已撤回"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function crossReference(rows: EntryRow[], otherModuleRows: Record<string, EntryRow[]>): EntryRow[] {
  const crossRows = otherModuleRows['cross_sect'] ?? []
  const sedimentRows = otherModuleRows['sediment'] ?? []
  return rows.map(row => {
    const hasCross = crossRows.some(c => c['断面编号'] === row['测验编号'] && c.status !== '已撤回')
    const sedLinked = sedimentRows.filter(s => s['测验编号'] === row['测验编号'])
    return { ...row, _cross_linked: hasCross, _sediment_count: sedLinked.length }
  })
}

export function validateBusiness(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const errors: string[] = []
  const disRows = allRows['discharge'] ?? []
  if (disRows.some(r => r['测验编号'] === values['测验编号']?.trim() && r.status !== '已撤回')) {
    errors.push('测验编号已存在且未被撤回')
  }
  if (values['断面流量'] && parseFloat(values['断面流量']) < 0) {
    errors.push('断面流量不能为负值')
  }
  if (values['测验方法'] && !/^(流速仪|浮标|ADCP|比降面积)$/.test(values['测验方法'])) {
    errors.push('测验方法应为流速仪/浮标/ADCP/比降面积之一')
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
