import catalog from './catalog.json'
export interface Sample { point: string; time: string; value: number }
export interface Sheet { station: string; edition: string; code: string; rows: Sample[] }
export interface Reference { name: string; ref: string; signedBy: string; note: string }
export interface Attachment { title: string; serial: string; notes: string[] }
export interface Ticket extends Sheet {
  format: 1; no: string; subject: string; operator: string; reference: string; memo: string
}
export function subject(key: string) {
  const spec = catalog.find(s => s.key === key)
  if (!spec) throw new Error('未知观测专题')
  return spec
}
export async function readPart<T>(key: string, code: string, part: string): Promise<T> {
  const response = await fetch(`/survey/${key}/${code}-${part}.json`)
  if (!response.ok) throw new Error(`${code} 资料读取失败 (${response.status})`)
  return response.json()
}
export function issue(key: string, sheet: Sheet, reference: Reference, operator: string, memo: string): Ticket {
  const ticket: Ticket = { format: 1, subject: key, no: `${key.toUpperCase()}-${Date.now()}`,
    operator, reference: reference.ref, memo, ...sheet }
  localStorage.setItem(`hydro:outbox:${ticket.no}`,JSON.stringify(ticket))
  return ticket
}
export function issued(key: string): Ticket[] {
  return Object.keys(localStorage).filter(k => k.startsWith('hydro:outbox:'))
    .map(k => JSON.parse(localStorage.getItem(k)!) as Ticket)
    .filter(t => t.subject === key).sort((a,b) => b.no.localeCompare(a.no))
}
export function saveFile(ticket: Ticket) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(ticket,null,2)],{type:'application/json'}))
  a.download = ticket.no + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href),1000)
}
