import { subject, type Ticket } from './journal'
export interface Reading { ticket: Ticket; value: number; reviewer: string }
export function result(ticket: Ticket) {
  const numbers = ticket.rows.map(r => r.value)
  const sum = numbers.reduce((a,b) => a+b,0)
  switch (subject(ticket.subject).method) {
    case '最高': return Math.max(...numbers)
    case '最低': return Math.min(...numbers)
    case '合计': return Number(sum.toFixed(3))
    default: return Number((sum / numbers.length).toFixed(3))
  }
}
export function inspect(text: string,key: string): Ticket {
  const t=JSON.parse(text)
  if (t.format !== 1 || t.subject !== key || !t.no || !Array.isArray(t.rows) || !t.rows.length ||
      t.rows.some((r: {value:number}) => !Number.isFinite(r.value))) throw new Error('请提供本专题有效的观测单')
  return t
}
export function release(ticket: Ticket,reviewer: string) {
  const record: Reading = {ticket, reviewer, value:result(ticket)}
  localStorage.setItem(`hydro:bulletin:${ticket.no}`, JSON.stringify(record))
}
export function bulletin(key: string): Reading[] {
  return Object.keys(localStorage).filter(k => k.startsWith('hydro:bulletin:'))
    .map(k => JSON.parse(localStorage.getItem(k)!) as Reading).filter(r => r.ticket.subject === key)
}
