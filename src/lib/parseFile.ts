import * as XLSX from 'xlsx'
import type { Dataset, LineRow, MajorRow, Nature, Category, Batch } from '../types'

type Raw = Record<string, string>

function pick(r: Raw, ...names: string[]): string {
  for (const n of names) {
    const v = r[n]
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim()
  }
  return ''
}

function toNum(v: string): number {
  const n = Number(String(v).replace(/[^\d.]/g, ''))
  return Number.isFinite(n) ? n : 0
}

function nature(v: string): Nature {
  return v.includes('民办') ? '民办' : '公办'
}

function category(v: string): Category {
  if (v.includes('退役')) return '退役士兵'
  if (v.includes('西藏') || v.includes('新疆')) return '内地西藏新疆中职班'
  return '中职生'
}

function batch(v: string): Batch {
  return v.includes('本科') ? '本科' : '专科'
}

/** 把任意表格行转成明细 / 投档线 */
function convert(rows: Raw[]) {
  const majors: MajorRow[] = []
  const lines: LineRow[] = []
  for (const r of rows) {
    const schoolCode = pick(r, '学校代码', '院校代码')
    const group = pick(r, '专业组', '院校专业组代码', '专业组代码')
    const lineScore = pick(r, '投档最低分')
    if (lineScore) {
      lines.push({
        schoolCode,
        school: pick(r, '院校', '院校名称', '学校'),
        nature: nature(pick(r, '办学性质')),
        group,
        plan: toNum(pick(r, '计划数', '计划')),
        admitted: toNum(pick(r, '投档人数')),
        score: toNum(lineScore),
        rank: toNum(pick(r, '投档最低排位', '最低排位')),
        round: pick(r, '投档轮次') || '首轮投档',
      })
      continue
    }
    const majorName = pick(r, '专业名称', '专业')
    if (!schoolCode || !majorName) continue
    majors.push({
      batch: batch(pick(r, '批次')),
      category: category(pick(r, '类别')),
      schoolCode,
      school: pick(r, '院校', '院校名称', '学校'),
      nature: nature(pick(r, '办学性质')),
      group,
      majorCode: pick(r, '专业代码'),
      major: majorName,
      plan: toNum(pick(r, '计划', '计划数')),
      planType: pick(r, '计划口径') || '官方计划',
      score: pick(r, '分数线', '最低录取分', '投档最低分') || '—',
      rank: pick(r, '排位线', '最低排位') || '—',
      round: pick(r, '投档轮次') || '',
      tuition: pick(r, '学费'),
      dorm: pick(r, '住宿费'),
      place: pick(r, '办学地点'),
      source: pick(r, '数据来源'),
    })
  }
  return { majors, lines }
}

function parseCSV(text: string): Raw[] {
  const rows: string[][] = []
  let cur = ''
  let row: string[] = []
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++ }
      else if (c === '"') quoted = false
      else cur += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cur); cur = '' }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = '' }
    else if (c !== '\r') cur += c
  }
  if (cur || row.length) { row.push(cur); rows.push(row) }
  if (rows.length < 2) return []
  const head = rows[0].map((h) => h.replace(/^\uFEFF/, '').trim())
  return rows.slice(1).filter((r) => r.some((x) => x.trim())).map((r) => {
    const o: Raw = {}
    head.forEach((h, i) => (o[h] = (r[i] ?? '').trim()))
    return o
  })
}

function parseMarkdown(text: string): Raw[] {
  const out: Raw[] = []
  let head: string[] | null = null
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (!t.startsWith('|') || !t.endsWith('|')) { head = null; continue }
    const cells = t.slice(1, -1).split('|').map((c) => c.trim())
    if (cells.every((c) => /^:?-+:?$/.test(c))) continue
    if (!head) { head = cells; continue }
    const o: Raw = {}
    head.forEach((h, i) => (o[h] = (cells[i] ?? '').replace(/\\\|/g, '|')))
    out.push(o)
  }
  return out
}

export interface ParsedResult {
  majors: MajorRow[]
  lines: LineRow[]
  fileName: string
}

export async function parseFile(file: File): Promise<ParsedResult> {
  const name = file.name.toLowerCase()
  let rows: Raw[] = []
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const buf = await file.arrayBuffer()
    const wb = XLSX.read(buf, { type: 'array' })
    for (const sheet of wb.SheetNames) {
      rows = rows.concat(XLSX.utils.sheet_to_json<Raw>(wb.Sheets[sheet], { defval: '' }))
    }
  } else {
    const text = await file.text()
    rows = name.endsWith('.md') || name.endsWith('.markdown') ? parseMarkdown(text) : parseCSV(text)
  }
  const { majors, lines } = convert(rows)
  return { majors, lines, fileName: file.name }
}

/** 用读取到的数据覆盖内置数据（空的部分保留内置） */
export function mergeDataset(base: Dataset, parsed: ParsedResult): Dataset {
  return {
    ...base,
    meta: { ...base.meta, source: `已读取文件：${parsed.fileName}` },
    majors: parsed.majors.length ? parsed.majors : base.majors,
    lines: parsed.lines.length ? parsed.lines : base.lines,
  }
}
