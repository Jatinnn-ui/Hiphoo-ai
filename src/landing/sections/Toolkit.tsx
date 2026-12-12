import { useEffect, useRef, useState } from 'react'
const frames = [
  [4, 2, 5, 1, 3],
  [2, 4, 5, 1, 3],
  [2, 4, 1, 5, 3],
  [2, 4, 1, 3, 5],
  [2, 1, 4, 3, 5],
  [2, 1, 3, 4, 5],
  [1, 2, 3, 4, 5],
]
export default function Toolkit() {
  const ref = useRef<HTMLDivElement>(null),
    [live, setLive] = useState(false),
    [paused, pause] = useState(false),
    [step, set] = useState(0)
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setLive(e.isIntersecting))
    o.observe(ref.current!)
    return () => o.disconnect()
  }, [])
  useEffect(() => {
    if (
      !live ||
      paused ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    const t = setInterval(() => set((v) => v + 1), 850)
    return () => clearInterval(t)
  }, [live, paused])
  return (
    <>
      <h2>A toolkit for the work between runs.</h2>
      <div ref={ref} className="bento">
        <article
          className="panel"
          onMouseEnter={() => pause(true)}
          onMouseLeave={() => pause(false)}
        >
          <h3>Code visualizer</h3>
          <p>Watch adjacent values trade places in bubble sort.</p>
          <div className="bars">
            {frames[step % frames.length].map((n, i) => (
              <span key={i} style={{ height: n * 18 }}>
                {n}
              </span>
            ))}
          </div>
        </article>
        <article className="panel">
          <h3>Interview studio</h3>
          <p className="bubble">How would you find a repeated value?</p>
          <p className="mono">
            {'What changes if the list is sorted?'.slice(
              0,
              Math.min(36, (step + 1) * 5),
            )}
          </p>
        </article>
        <article className="panel">
          <h3>Learning memory</h3>
          <p>Revision calendar · Sample</p>
          <div className="calendar">
            {Array.from({ length: 21 }, (_, i) => (
              <span className={[2, 5, 12].includes(i) ? 'due' : ''} key={i}>
                {i + 1}
              </span>
            ))}
          </div>
        </article>
        <article className="panel">
          <h3>Real projects</h3>
          <p>Take one feature from a sketch to a working build.</p>
          <ol>
            {['Plan', 'Build', 'Test', 'Review', 'Ship'].map((x, i) => (
              <li key={x} className={i === Math.min(4, step) ? 'current' : ''}>
                {x}
              </li>
            ))}
          </ol>
        </article>
        <article className="panel">
          <h3>Debug mode</h3>
          <p>Inspect the line that exits the loop.</p>
          <pre>
            {'for n in numbers:\n    result += n\n'}
            <mark> return result</mark>
          </pre>
        </article>
      </div>
    </>
  )
}
