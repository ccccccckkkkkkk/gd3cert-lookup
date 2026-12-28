import type { Dataset, LineRow, MajorRow, MatchedGroup, MatchedMajor, Tier, Category, Batch } from '../types'

/** 分档：优先用排位（更准），未填排位时退回分数差 */
export function tierOf(gap: number, rankGap: number | null, lineRank: number): Tier {
  if (rankGap !== null) {
    const ratio = rankGap / Math.max(lineRank, 1)
    if (ratio >= 0.2) return '保'
    if (ratio >= 0.05) return '稳'
    if (ratio >= -0.12) return '冲'
    return '险'
  }
  if (gap >= 25) return '保'
  if (gap >= 8) return '稳'
  if (gap >= -12) return '冲'
  return '险'
}

// 列表默认先给机会（冲→稳→保），考生先看能冲的
const TIER_ORDER: Record<Tier, number> = { 冲: 0, 稳: 1, 保: 2, 险: 3, 未评估: 4 }

export interface Query {
  score: number | null
  rank: number | null
  composite: number | null
  category: Category
  natureFilter: '全部' | '公办' | '民办'
  onlyReachable: boolean
  keyword: string
}

/** 专科：按院校专业组匹配官方投档线 */
export function matchGroups(ds: Dataset, q: Query): MatchedGroup[] {
  const byGroup = new Map<string, MajorRow[]>()
  for (const m of ds.majors) {
    if (m.batch !== '专科' || m.category !== q.category) continue
    const k = `${m.schoolCode}-${m.group}`
    const arr = byGroup.get(k)
    if (arr) arr.push(m)
    else byGroup.set(k, [m])
  }

  const lineOf = new Map<string, LineRow>()
  for (const l of ds.lines) {
    const k = `${l.schoolCode}-${l.group}`
    const cur = lineOf.get(k)
    if (!cur || l.round === '首轮投档') lineOf.set(k, l)
  }

  const out: MatchedGroup[] = []
  for (const [k, majors] of byGroup) {
    const first = majors[0]
    if (q.natureFilter !== '全部' && first.nature !== q.natureFilter) continue
    const line = lineOf.get(k)
    if (!line) continue
    if (q.keyword) {
      const kw = q.keyword.trim()
      const hit =
        first.school.includes(kw) ||
        first.schoolCode.includes(kw) ||
        majors.some((m) => m.major.includes(kw) || m.majorCode.includes(kw))
      if (!hit) continue
    }
    const gap = q.score === null ? 0 : q.score - line.score
    const rankGap = q.rank === null ? null : line.rank - q.rank
    const filled = q.score !== null || q.rank !== null
    const tier: Tier = filled ? tierOf(gap, rankGap, line.rank) : '未评估'
    if (q.onlyReachable && tier === '险') continue
    out.push({
      key: k,
      schoolCode: first.schoolCode,
      school: first.school,
      nature: first.nature,
      group: first.group,
      lineScore: line.score,
      lineRank: line.rank,
      round: line.round,
      plan: line.plan,
      admitted: line.admitted,
      tier,
      gap,
      rankGap: rankGap ?? 0,
      majors: majors.sort((a, b) => a.majorCode.localeCompare(b.majorCode)),
    })
  }

  return out.sort((a, b) => {
    if (a.tier === '未评估' && b.tier === '未评估') return a.lineRank - b.lineRank
    const t = TIER_ORDER[a.tier] - TIER_ORDER[b.tier]
    if (t !== 0) return t
    return a.lineRank - b.lineRank
  })
}

/** 本科：按专业级综合录取最低分匹配 */
export function matchMajors(ds: Dataset, q: Query): MatchedMajor[] {
  const out: MatchedMajor[] = []
  for (const m of ds.majors) {
    if (m.batch !== '本科') continue
    if (q.natureFilter !== '全部' && m.nature !== q.natureFilter) continue
    if (q.keyword) {
      const kw = q.keyword.trim()
      if (!(m.school.includes(kw) || m.schoolCode.includes(kw) || m.major.includes(kw) || m.majorCode.includes(kw))) continue
    }
    const num = Number(m.score)
    const minScore = Number.isFinite(num) ? num : null
    let tier: Tier = '未评估'
    let gap = 0
    if (minScore !== null && q.composite !== null) {
      gap = q.composite - minScore
      tier = gap >= 20 ? '保' : gap >= 6 ? '稳' : gap >= -10 ? '冲' : '险'
    }
    if (q.onlyReachable && tier === '险') continue
    out.push({
      key: `${m.schoolCode}-${m.group}-${m.majorCode}`,
      schoolCode: m.schoolCode,
      school: m.school,
      nature: m.nature,
      group: m.group,
      majorCode: m.majorCode,
      major: m.major,
      plan: m.plan,
      minScore,
      tier,
      gap,
      tuition: m.tuition,
    })
  }
  return out.sort((a, b) => {
    if (a.tier === '未评估' && b.tier === '未评估') return (b.minScore ?? 0) - (a.minScore ?? 0)
    const t = TIER_ORDER[a.tier] - TIER_ORDER[b.tier]
    if (t !== 0) return t
    return (b.minScore ?? 0) - (a.minScore ?? 0)
  })
}

export function tierStats(groups: MatchedGroup[]) {
  const s = { 保: 0, 稳: 0, 冲: 0, 险: 0, 未评估: 0 }
  for (const g of groups) s[g.tier]++
  return s
}

export function controlLine(ds: Dataset, batch: Batch, category: Category): number {
  if (batch === '本科') return ds.control['本科'] ?? 270
  if (category === '退役士兵') return ds.control['退役士兵'] ?? 85
  if (category === '内地西藏新疆中职班') return ds.control['内地西藏新疆中职班'] ?? 90
  return ds.control['专科中职生'] ?? 130
}
