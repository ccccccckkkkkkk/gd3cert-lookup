import { useEffect, useMemo, useState } from 'react'
import builtIn from './data/gd3cert.json'
import type { Batch, Category, Dataset } from './types'
import { matchGroups, matchMajors, tierStats, controlLine } from './lib/match'
import { mergeDataset, type ParsedResult } from './lib/parseFile'
import { SegmentedControl } from './components/SegmentedControl'
import { GroupCard, MajorCard } from './components/Cards'
import { DataPanel } from './components/DataPanel'
import { TabBar, type TabKey } from './components/TabBar'
import { Icons } from './components/Icons'

const BASE = builtIn as unknown as Dataset
const CATEGORIES = ['中职生', '退役士兵', '内地西藏新疆中职班'] as const
const BATCHES = ['专科', '本科'] as const
const NATURES = ['全部', '公办', '民办'] as const

const QS = new URLSearchParams(typeof location === 'undefined' ? '' : location.search)

export default function App() {
  const [ds, setDs] = useState<Dataset>(BASE)
  const [tab, setTab] = useState<TabKey>('match')
  const [batch, setBatch] = useState<Batch>(QS.get('batch') === '本科' ? '本科' : '专科')
  const [category, setCategory] = useState<Category>(
    (QS.get('category') as Category) && CATEGORIES.includes(QS.get('category') as Category)
      ? (QS.get('category') as Category)
      : '中职生',
  )
  const [score, setScore] = useState(QS.get('score') ?? '')
  const [rank, setRank] = useState(QS.get('rank') ?? '')
  const [composite, setComposite] = useState(QS.get('composite') ?? '')
  const [nature, setNature] = useState<(typeof NATURES)[number]>('全部')
  const [onlyReachable, setOnlyReachable] = useState(true)
  const [kw, setKw] = useState('')
  const [limit, setLimit] = useState(30)

  const query = useMemo(
    () => ({
      score: score === '' ? null : Number(score),
      rank: rank === '' ? null : Number(rank),
      composite: composite === '' ? null : Number(composite),
      category,
      natureFilter: nature,
      onlyReachable,
      keyword: kw,
    }),
    [score, rank, composite, category, nature, onlyReachable, kw],
  )

  useEffect(() => { setLimit(30) }, [batch, category, nature, onlyReachable, kw, score, rank, composite])

  const groups = useMemo(() => (batch === '专科' ? matchGroups(ds, query) : []), [ds, query, batch])
  const majors = useMemo(() => (batch === '本科' ? matchMajors(ds, query) : []), [ds, query, batch])
  const stats = useMemo(() => tierStats(groups), [groups])
  const line = controlLine(ds, batch, category)
  const filled = batch === '本科' ? composite !== '' : score !== '' || rank !== ''

  const searchRows = useMemo(() => {
    const k = kw.trim()
    const rows = ds.majors
    if (!k) return rows
    return rows.filter(
      (m) => m.school.includes(k) || m.schoolCode.includes(k) || m.major.includes(k) || m.majorCode.includes(k) || m.group === k,
    )
  }, [ds, kw])

  function quick(s: number, r: number) {
    setScore(String(s))
    setRank(String(r))
  }

  return (
    <>
      <div className="scene" aria-hidden>
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
        <span className="blob b4" />
      </div>

      <div className="app">
        <header className="nav">
          <h1>{tab === 'match' ? '分数查院校' : tab === 'search' ? '查专业' : '数据源'}</h1>
          <p>
            2026 广东「3+证书」· {ds.majors.length} 条专业明细 · {ds.lines.length} 条官方投档线
          </p>
        </header>

        {tab === 'match' && (
          <>
            <SegmentedControl items={BATCHES} value={batch} onChange={setBatch} />

            {batch === '专科' && (
              <div style={{ marginTop: 10 }}>
                <SegmentedControl items={CATEGORIES} value={category} onChange={setCategory} />
              </div>
            )}

            <section className="card glass glass-frost" style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <b style={{ fontSize: 15 }}>{batch === '本科' ? '我的综合分（满分 450）' : '我的文化分与排位'}</b>
                <span style={{ fontSize: 12, color: 'var(--text2)' }}>省控线 {line} 分</span>
              </div>

              {batch === '本科' ? (
                <div className="score-grid" style={{ gridTemplateColumns: '1fr' }}>
                  <div className="field">
                    <label>综合分 = 文化50% + 校测40% + 证书10%</label>
                    <input inputMode="decimal" placeholder="例如 365.2" value={composite} onChange={(e) => setComposite(e.target.value)} />
                  </div>
                </div>
              ) : (
                <div className="score-grid">
                  <div className="field">
                    <label>文化分（语数英）</label>
                    <input inputMode="numeric" placeholder="0–450" value={score} onChange={(e) => setScore(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>全省排位（选填）</label>
                    <input inputMode="numeric" placeholder="如 52000" value={rank} onChange={(e) => setRank(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>快捷填入</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="jelly" style={{ fontSize: 13, fontWeight: 700, color: 'var(--blue)' }} onClick={() => quick(300, 88000)}>
                        300
                      </button>
                      <button className="jelly" style={{ fontSize: 13, fontWeight: 700, color: 'var(--blue)' }} onClick={() => quick(350, 30000)}>
                        350
                      </button>
                      <button className="jelly" style={{ fontSize: 13, fontWeight: 700, color: 'var(--blue)' }} onClick={() => quick(390, 3000)}>
                        390
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="tiers">
                {(batch === '专科'
                  ? ([['保', stats.保], ['稳', stats.稳], ['冲', stats.冲], ['险', stats.险]] as const)
                  : ([
                      ['保', majors.filter((m) => m.tier === '保').length],
                      ['稳', majors.filter((m) => m.tier === '稳').length],
                      ['冲', majors.filter((m) => m.tier === '冲').length],
                      ['险', majors.filter((m) => m.tier === '险').length],
                    ] as const)
                ).map(([t, n]) => (
                  <div className="tier jelly" data-t={t} key={t}>
                    <b>{filled ? n : '—'}</b>
                    <span>{t}</span>
                  </div>
                ))}
              </div>

              {!filled && (
                <p className="notice" style={{ marginTop: 12 }}>
                  <b>填入分数或排位后</b>，下面会按官方投档线给出「保 / 稳 / 冲 / 险」分档。排位比分数更准（投档同分按排位检索），建议一起填。
                </p>
              )}
            </section>

            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 12 }}>
              <div style={{ flex: 1 }}>
                <SegmentedControl items={NATURES} value={nature} onChange={setNature} />
              </div>
              <button
                className="glass jelly"
                data-active={onlyReachable}
                onClick={() => setOnlyReachable((v) => !v)}
                style={{ padding: '10px 14px', borderRadius: 999, fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}
              >
                只看够得着
              </button>
            </div>

            <div className="search glass glass-frost" style={{ marginTop: 12 }}>
              <span style={{ width: 18, height: 18, color: 'var(--text2)' }}>{Icons.search}</span>
              <input placeholder="搜学校 / 专业 / 代码" value={kw} onChange={(e) => setKw(e.target.value)} />
            </div>

            <h2 className="section-title">
              {batch === '本科' ? '本科可报专业' : '专科可报专业组'}
              <small>
                {filled ? '已分档' : '未填分数'} · {batch === '本科' ? `${majors.length} 专业` : `${groups.length} 组`}
              </small>
            </h2>

            {batch === '专科' ? (
              <>
                {groups.slice(0, limit).map((g) => <GroupCard key={g.key} g={g} showRank={rank !== ''} />)}
                {groups.length > limit && (
                  <button className="card glass jelly" style={{ width: '100%', fontWeight: 700, color: 'var(--blue)', textAlign: 'center' }}
                    onClick={() => setLimit((v) => v + 30)}>
                    加载更多（还有 {groups.length - limit} 组）
                  </button>
                )}
              </>
            ) : (
              majors.map((m) => <MajorCard key={m.key} m={m} />)
            )}

            {((batch === '专科' && !groups.length) || (batch === '本科' && !majors.length)) && (
              <p className="empty">没有符合条件的院校，放宽筛选或调整分数试试。</p>
            )}
          </>
        )}

        {tab === 'search' && (
          <>
            <div className="search glass glass-frost">
              <span style={{ width: 18, height: 18, color: 'var(--text2)' }}>{Icons.search}</span>
              <input placeholder="学校 / 专业 / 学校代码 / 专业代码" value={kw} onChange={(e) => setKw(e.target.value)} />
            </div>
            <h2 className="section-title">
              专业明细<small>{kw ? `${searchRows.length} 条匹配` : `前 ${searchRows.length} 条`}</small>
            </h2>
            {searchRows.slice(0, limit).map((m) => (
              <article className="card glass jelly list" key={`${m.schoolCode}-${m.group}-${m.majorCode}-${m.category}-${m.batch}`}>
                <div className="card-head">
                  <div className="card-title">
                    <h3>{m.major}</h3>
                    <p>
                      {m.school} · 学校代码 <b>{m.schoolCode}</b> · 组 <b>{m.group}</b> / 专业 <b>{m.majorCode}</b>
                    </p>
                  </div>
                  <span className={`badge ${m.nature === '公办' ? 'pub' : 'pri'}`}>{m.nature}</span>
                </div>
                <div className="metrics">
                  <div className="metric">
                    <span>批次 / 类别</span>
                    <b style={{ fontSize: 14 }}>{m.batch}·{m.category === '中职生' ? '中职' : m.category === '退役士兵' ? '退役' : '西藏班'}</b>
                  </div>
                  <div className="metric">
                    <span>分数线</span>
                    <b>{m.score}</b>
                  </div>
                  <div className="metric">
                    <span>排位线</span>
                    <b>{m.rank}</b>
                  </div>
                  <div className="metric">
                    <span>计划</span>
                    <b>{m.plan}人</b>
                  </div>
                </div>
              </article>
            ))}
            {searchRows.length > limit && (
              <button className="card glass jelly" style={{ width: '100%', fontWeight: 700, color: 'var(--blue)', textAlign: 'center' }}
                onClick={() => setLimit((v) => v + 30)}>
                加载更多（还有 {searchRows.length - limit} 条）
              </button>
            )}
          </>
        )}

        {tab === 'data' && (
          <section className="card glass glass-frost">
            <DataPanel
              dataset={ds}
              inline
              onLoaded={(p: ParsedResult) => setDs((cur) => mergeDataset(cur, p))}
              onReset={() => setDs(BASE)}
            />
          </section>
        )}
      </div>

      <TabBar
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'match', label: '查院校', icon: Icons.school },
          { key: 'search', label: '查专业', icon: Icons.search },
          { key: 'data', label: '数据', icon: Icons.data },
        ]}
      />
    </>
  )
}
