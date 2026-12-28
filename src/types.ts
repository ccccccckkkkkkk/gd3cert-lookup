export type Category = '中职生' | '退役士兵' | '内地西藏新疆中职班'
export type Batch = '专科' | '本科'
export type Nature = '公办' | '民办'

export interface MajorRow {
  batch: Batch
  category: Category
  schoolCode: string
  school: string
  nature: Nature
  group: string
  majorCode: string
  major: string
  plan: number
  planType: string
  score: string
  rank: string
  round: string
  tuition: string
  dorm: string
  place: string
  source: string
}

export interface LineRow {
  schoolCode: string
  school: string
  nature: Nature
  group: string
  plan: number
  admitted: number
  score: number
  rank: number
  round: string
}

export interface Dataset {
  meta: { year: number; title: string; source: string; counts: Record<string, number> }
  control: Record<string, number>
  majors: MajorRow[]
  lines: LineRow[]
}

export type Tier = '保' | '稳' | '冲' | '险' | '未评估'

export interface MatchedGroup {
  key: string
  schoolCode: string
  school: string
  nature: Nature
  group: string
  lineScore: number
  lineRank: number
  round: string
  plan: number
  admitted: number
  tier: Tier
  gap: number
  rankGap: number
  majors: MajorRow[]
}

export interface MatchedMajor {
  key: string
  schoolCode: string
  school: string
  nature: Nature
  group: string
  majorCode: string
  major: string
  plan: number
  minScore: number | null
  tier: Tier
  gap: number
  tuition: string
}
