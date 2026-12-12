import { useEffect, useRef } from 'react'
import { Pose } from '../ui'
export default function Statement() {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const el = ref.current!
    function paint() {
      const section = el.closest('section')!
      const rect = section.getBoundingClientRect()
      const progress = Math.max(0, Math.min(1, (innerHeight * .7 - rect.top) / (rect.height + innerHeight * .25)))
      Array.from(el.children).forEach((word, i) =>
        word.classList.toggle('lit', progress >= i / el.children.length),
      )
    }
    paint()
    addEventListener('scroll', paint, { passive: true })
    return () => removeEventListener('scroll', paint)
  }, [])
  return (
    <>
      <h2 className="eyeline">Why Hiphoo exists</h2>
      <div className="statement">
        <p ref={ref}>
          {'Solving fifty problems with AI-written answers does not make you a programmer. Hiphoo is built so the thinking stays yours.'
            .split(' ')
            .map((word, i) => (
              <span
                key={i}
                className={['thinking', 'stays', 'yours.'].includes(word) ? 'accent-phrase' : undefined}
              >
                {word}{' '}
              </span>
            ))}
        </p>
        <Pose name="thinking" size={320} />
      </div>
    </>
  )
}
