import { useState } from 'react'
import type { MatchedGroup, MatchedMajor } from '../types'
import { Icons } from './Icons'

function Delta({ v, unit }: { v: number; unit: string }) {
  if (v === null) return <b>—</b>
  if (!v) return <b>±0{unit}</b>
  return <b className={v > 0 ? 'delta-up' : 'delta-down'}>{v > 0 ? `+${v}` : v}{unit}</b>
}

export function GroupCard({ g, showRank }: { g: MatchedGroup; showRank: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <article className="card glass jelly list">
      <div className="card-head">
        <div className="card-title">
          <h3>{g.school}</h3>
          <p>
            学校代码 <b>{g.schoolCode}</b> · 专业组 <b>{g.group}</b> · {g.round}
          </p>
        </div>
        <span className={`badge ${g.nature === '公办' ? 'pub' : 'pri'}`}>{g.nature}</span>
        <span className="badge tier" data-t={g.tier}>{g.tier}</span>
      </div>

      <div className="metrics">
        <div className="metric">
          <span>投档最低分</span>
          <b>{g.lineScore}</b>
        </div>
        <div className="metric">
          <span>最低排位</span>
          <b>{g.lineRank.toLocaleString()}</b>
        </div>
        <div className="metric">
          <span>{showRank ? '排位差' : '分数差'}</span>
          {g.tier === '未评估' ? <b>—</b> : showRank ? <Delta v={g.rankGap} unit="" /> : <Delta v={g.gap} unit="" />}
        </div>
        <div className="metric">
          <span>计划 / 投档</span>
          <b>
            {g.plan}/{g.admitted}
          </b>
        </div>
      </div>

      <button className="expand jelly" onClick={() => setOpen((v) => !v)}>
        {open ? '收起专业' : `查看该组 ${g.majors.length} 个专业`}
      </button>

      {open && (
        <div className="majors">
          {g.majors.map((m) => (
            <div className="major-row" key={m.majorCode}>
              <span className="code">{m.majorCode}</span>
              <span className="name">{m.major}</span>
              <span className="meta">
                {m.plan}人 · {m.tuition || '—'}
              </span>
            </div>
          ))}
        </div>
      )}
    </article>
  )
}

export function MajorCard({ m }: { m: MatchedMajor }) {
  return (
    <article className="card glass jelly list">
      <div className="card-head">
        <div className="card-title">
          <h3>{m.school}</h3>
          <p>
            {m.major} · 专业组 <b>{m.group}</b> / 专业代码 <b>{m.majorCode}</b>
          </p>
        </div>
        <span className={`badge ${m.nature === '公办' ? 'pub' : 'pri'}`}>{m.nature}</span>
        <span className="badge tier" data-t={m.tier}>{m.tier}</span>
      </div>
      <div className="metrics" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="metric">
          <span>综合最低分</span>
          <b>{m.minScore ?? '未公布'}</b>
        </div>
        <div className="metric">
          <span>我的分差</span>
          {m.minScore === null || m.tier === '未评估' ? <b>—</b> : <Delta v={Math.round(m.gap * 10) / 10} unit="" />}
        </div>
        <div className="metric">
          <span>计划 / 学费</span>
          <b>
            {m.plan}人
          </b>
        </div>
      </div>
    </article>
  )
}

export function Chevron() {
  return <span style={{ width: 16, height: 16, display: 'inline-flex' }}>{Icons.chevron}</span>
}
