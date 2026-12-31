import { useEffect, useRef } from 'react'

interface Props {
  hasMore: boolean
  remaining: number
  onMore: () => void
}

/** 滚动到接近底部时自动加载下一批 */
export function AutoLoad({ hasMore, remaining, onMore }: Props) {
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!hasMore) return
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) onMore()
      },
      { rootMargin: '260px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [hasMore, onMore, remaining])

  if (!hasMore) return null
  return (
    <div ref={ref} className="autoload">
      <span className="dot" />
      <span className="dot" />
      <span className="dot" />
      <span>正在加载更多 · 还有 {remaining} 条</span>
    </div>
  )
}
