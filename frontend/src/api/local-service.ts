import { MODULE_BY_KEY } from '@/data/modules'
import { allRows, listRows, resetRows, saveRows } from '@/data/local-store'
import type { ActionResult, EntryRow, ModuleMeta, OverviewResult, PageResult } from '@/data/types'
import { domainFor } from '@/domain'

// 会写进数据的「往回走」动作：命中就把这条记录标成异常态，看板上能一眼看出来。
const NEGATIVE_ACTIONS = ['撤回', '撤销', '作废', '拒绝', '驳回', '停用', '忽略', '下线', '回滚']

export function moduleMeta(key: string): ModuleMeta {
  const meta = MODULE_BY_KEY.get(key)
  if (!meta) {
    throw new Error(`没有登记名为 ${key} 的业务模块`)
  }
  return meta
}

export function filterRows(rows: EntryRow[], filters: Record<string, string>): EntryRow[] {
  const pairs = Object.entries(filters).filter(([, value]) => value.trim() !== '')
  if (pairs.length === 0) {
    return rows
  }
  return rows.filter((row) =>
    pairs.every(([field, value]) => String(row[field] ?? '').includes(value.trim())),
  )
}

export function listEntries(key: string, filters: Record<string, string> = {}): PageResult {
  const matched = filterRows(listRows(key), filters)
  return { items: matched, total: matched.length, page: 1, size: matched.length }
}

export function createEntry(key: string, values: Record<string, string>): ActionResult {
  const meta = moduleMeta(key)
  const missing = domainFor(key).validate(values)
  if (missing.length) {
    return { ok: false, message: `缺少必填字段：${missing.join('、')}` }
  }
  const rows = listRows(key)
  const id = Math.max(0, ...rows.map((row) => Number(row.id) || 0)) + 1
  const entry: EntryRow = {
    id,
    ...Object.fromEntries(meta.fields.map((field) => [field, values[field]?.trim() ?? ''])),
    status: meta.statuses[0],
    pending: true,
    abnormal: false,
  }
  saveRows(key, [...rows, entry])
  return { ok: true, message: `${meta.entity}已登记` }
}

export function runAction(key: string, id: number, action: string): ActionResult {
  const meta = moduleMeta(key)
  const target = domainFor(key).actionTarget(action)
  if (!target) {
    return { ok: false, message: `${meta.entity}没有登记「${action}」这个动作` }
  }
  const rows = listRows(key)
  const index = rows.findIndex((row) => Number(row.id) === id)
  if (index < 0) {
    return { ok: false, message: `没有找到编号为 ${id} 的${meta.entity}` }
  }
  const hold = meta.hold
  if (hold && action === hold.action) {
    const link = rows[index][hold.match_field]
    if (!link || listRows(hold.source).some(row => String(row[hold.match_field] ?? "") === link && row.status === hold.source_status)) {
      return { ok: false, message: hold.message }
    }
  }
  const lastStatus = meta.statuses[meta.statuses.length - 1]
  const updated: EntryRow = {
    ...rows[index],
    status: target,
    pending: target !== lastStatus && target !== '已确认',
    abnormal: NEGATIVE_ACTIONS.some((verb) => action.startsWith(verb)),
  }
  const next = [...rows]
  next[index] = updated
  saveRows(key, next)
  return { ok: true, message: `${meta.entity}已${action}，当前状态「${target}」` }
}

export function resetModule(key: string): PageResult {
  resetRows(key)
  return listEntries(key)
}

function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value)
  if (/^[=+@-]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function exportEntries(
  key: string,
  filters: Record<string, string> = {},
): { filename: string; content: string } {
  const meta = moduleMeta(key)
  const header = ['id', ...meta.fields, 'status']
  const lines = [header.map(csvCell).join(',')]
  for (const row of filterRows(listRows(key), filters)) {
    lines.push([row.id, ...meta.fields.map((field) => row[field] ?? ''), row.status].map(csvCell).join(','))
  }
  return { filename: `${meta.key}.csv`, content: `\uFEFF${lines.join('\n')}` }
}

export function downloadEntries(key: string, filters: Record<string, string> = {}): void {
  const { filename, content } = exportEntries(key, filters)
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

export function loadOverview(): OverviewResult {
  const rows = allRows()
  const modules = [...MODULE_BY_KEY.values()].map((meta) => {
    const entries = rows[meta.key] ?? []
    return {
      name: meta.name,
      created: entries.length,
      pending: entries.filter((row) => row.pending).length,
      abnormal: entries.filter((row) => row.abnormal).length,
    }
  })
  const cards = [
    { label: '业务模块', value: modules.length },
    { label: '登记总量', value: modules.reduce((sum, item) => sum + item.created, 0) },
    { label: '待处理', value: modules.reduce((sum, item) => sum + item.pending, 0) },
    { label: '异常量', value: modules.reduce((sum, item) => sum + item.abnormal, 0) },
  ]
  return { cards, modules }
}

// ---- 跨模块查询 ----

export function listEntriesByParent(key: string, filters: Record<string, string> = {}): PageResult {
  const meta = moduleMeta(key)
  const hold = meta.hold
  if (!hold) {
    return listEntries(key, filters)
  }
  const parentRows = listRows(hold.source)
  const all = listRows(key)
  const parentLinks = new Set(parentRows.filter(r => r.status !== '已撤回').map(r => String(r[hold.match_field] ?? '')))
  const result = filterRows(all, filters).map(row => {
    const linked = parentLinks.has(String(String(row[hold.match_field] ?? "") ?? ''))
    return { ...row, _parent_module: hold.source, _parent_linked: linked }
  })
  return { items: result, total: result.length, page: 1, size: result.length }
}

export function aggregateByRegisterId(): Record<string, Record<string, number>> {
  const rows = allRows()
  const result: Record<string, Record<string, number>> = {}
  for (const [moduleKey, moduleRows] of Object.entries(rows)) {
    for (const row of moduleRows) {
      const regId = String(String(row['登记编号'] ?? '').trim() ?? '')
      if (!regId) continue
      if (!result[regId]) result[regId] = {}
      result[regId][moduleKey] = (result[regId][moduleKey] || 0) + 1
    }
  }
  return result
}

export function listCrossModuleEntries(filters: Record<string, string> = {}): { module: string; items: EntryRow[] }[] {
  const result: { module: string; items: EntryRow[] }[] = []
  for (const meta of MODULE_BY_KEY.values()) {
    const filtered = filterRows(listRows(meta.key), filters)
    if (filtered.length > 0) {
      result.push({ module: meta.key, items: filtered })
    }
  }
  return result
}

export function checkCrossModuleHold(key: string): { module: string; depends_on: string[] }[] {
  const result: { module: string; depends_on: string[] }[] = []
  for (const meta of MODULE_BY_KEY.values()) {
    if (meta.hold && meta.hold.source === key) {
      result.push({ module: meta.key, depends_on: [key] })
    }
  }
  return result
}

export function exportCrossModule(filters: Record<string, string> = {}): { filename: string; content: string } {
  const allModules = listCrossModuleEntries(filters)
  const header = ['模块', 'id', 'status', '登记编号', '负责人']
  const lines = [header.map(csvCell).join(',')]
  for (const { module } of allModules) {
    const rows = filterRows(listRows(module), filters)
    for (const row of rows) {
      lines.push([module, row.id, row.status, row['登记编号'] ?? '', row['负责人'] ?? ''].map(csvCell).join(','))
    }
  }
  return { filename: `cross_module_export.csv`, content: `\uFEFF${lines.join('\n')}` }
}
