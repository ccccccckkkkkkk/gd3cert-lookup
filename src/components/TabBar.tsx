import type { ReactNode } from 'react'

export type TabKey = 'match' | 'search' | 'data'

const TABS: { key: TabKey; label: string; icon: ReactNode }[] = []

export function TabBar({ value, onChange, tabs }: { value: TabKey; onChange: (t: TabKey) => void; tabs: { key: TabKey; label: string; icon: ReactNode }[] }) {
  return (
    <nav className="tabbar glass glass-strong glass-frost" role="tablist">
      {tabs.map((t) => (
        <button key={t.key} data-active={value === t.key} onClick={() => onChange(t.key)} role="tab" aria-selected={value === t.key}>
          {t.icon}
          {t.label}
        </button>
      ))}
    </nav>
  )
}

export { TABS }
