import { useRef, useState } from 'react'
import type { Dataset } from '../types'
import { parseFile, type ParsedResult } from '../lib/parseFile'
import { Icons } from './Icons'

interface Props {
  dataset: Dataset
  onLoaded: (p: ParsedResult) => void
  onReset: () => void
  inline?: boolean
}

export function DataPanel({ dataset, onLoaded, onReset, inline }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [msg, setMsg] = useState<string>('')
  const [busy, setBusy] = useState(false)

  async function handle(file?: File) {
    if (!file) return
    setBusy(true)
    setMsg('')
    try {
      const p = await parseFile(file)
      if (!p.majors.length && !p.lines.length) setMsg('没读到可用的表格列，请确认文件是本清单的 xlsx / csv / md')
      else {
        onLoaded(p)
        setMsg(`已读取 ${file.name}：明细 ${p.majors.length} 条、投档线 ${p.lines.length} 条`)
      }
    } catch (e) {
      setMsg(`读取失败：${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  const body = (
    <>
      <div
        className="drop jelly"
        data-over={over}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          handle(e.dataTransfer.files?.[0])
        }}
        onClick={() => inputRef.current?.click()}
      >
        <div style={{ width: 30, height: 30, margin: '0 auto 8px', color: 'var(--blue)' }}>{Icons.upload}</div>
        <b>{busy ? '读取中…' : '拖入或点击选择数据文件'}</b>
        <span>支持 .xlsx / .csv / .md（即本清单的电子表格、导出 CSV 或 Markdown）</span>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv,.md,.markdown"
          hidden
          onChange={(e) => handle(e.target.files?.[0])}
        />
      </div>

      {msg && <p className="notice" style={{ marginTop: 12 }}>{msg}</p>}

      <dl className="kv">
        <dt>当前来源</dt>
        <dd style={{ fontWeight: 500 }}>{dataset.meta.source}</dd>
        <dt>专业明细</dt>
        <dd>{dataset.majors.length} 条</dd>
        <dt>投档线</dt>
        <dd>{dataset.lines.length} 条（{new Set(dataset.lines.map((l) => l.schoolCode)).size} 所院校）</dd>
        <dt>院校</dt>
        <dd>{new Set(dataset.majors.map((m) => m.schoolCode)).size} 所</dd>
        <dt>省控线</dt>
        <dd>
          本科 {dataset.control['本科']} · 专科 {dataset.control['专科中职生']} · 退役士兵 {dataset.control['退役士兵']} · 西藏新疆班{' '}
          {dataset.control['内地西藏新疆中职班']}
        </dd>
      </dl>

      <button className="card glass jelly" style={{ width: '100%', marginTop: 14, fontWeight: 600 }} onClick={onReset}>
        恢复内置数据
      </button>

      <p className="notice" style={{ marginTop: 12 }}>
        <b>填报提醒：</b>本科按 5:4:1 合成综合分录取，官方不公布本科排位线；专科投档线为院校专业组口径。广东工商职业技术大学本科专业代码存在
        911–916 与 904–909 两种流传版本，填报前请在省志愿系统「证书计划查询」按专业名称最终核对。
      </p>
    </>
  )

  if (inline) return body
  return body
}
