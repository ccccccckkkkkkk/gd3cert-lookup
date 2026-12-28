import { useLayoutEffect, useRef, useState } from 'react'

interface Props<T extends string> {
  items: readonly T[]
  value: T
  onChange: (v: T) => void
}

export function SegmentedControl<T extends string>({ items, value, onChange }: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const [pill, setPill] = useState({ x: 0, w: 0 })

  useLayoutEffect(() => {
    const i = items.indexOf(value)
    const el = refs.current[i]
    if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth })
  }, [value, items])

  return (
    <div className="seg glass glass-frost" role="tablist">
      <span className="pill" style={{ width: pill.w, transform: `translateX(${pill.x}px)` }} />
      {items.map((it, i) => (
        <button
          key={it}
          ref={(el) => {
            refs.current[i] = el
          }}
          role="tab"
          aria-selected={it === value}
          data-active={it === value}
          onClick={() => onChange(it)}
        >
          {it}
        </button>
      ))}
    </div>
  )
}
