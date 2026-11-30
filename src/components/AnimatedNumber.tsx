import React, { useEffect, useRef, useState } from "react"

interface AnimatedNumberProps {
  value: number
  decimals?: number
  prefix?: string
  suffix?: string
  formatComma?: boolean
  className?: string
}

export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  formatComma = false,
  className = "",
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value)
  const currentRef = useRef(value)

  useEffect(() => {
    const startVal = currentRef.current
    const diff = value - startVal
    if (Math.abs(diff) < 0.0001) {
      setDisplay(value)
      currentRef.current = value
      return
    }

    const duration = 680
    const startTime = performance.now()
    let rafId = 0

    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      const next = startVal + diff * eased
      currentRef.current = next
      setDisplay(next)
      if (p < 1) {
        rafId = requestAnimationFrame(step)
      } else {
        currentRef.current = value
        setDisplay(value)
      }
    }

    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [value])

  const formatted = formatComma
    ? Math.round(display).toLocaleString("en-US")
    : display.toFixed(decimals)

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}
