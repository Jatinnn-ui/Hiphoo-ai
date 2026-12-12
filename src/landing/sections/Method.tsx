import { useEffect, useRef, useState } from 'react'
import { Badge } from '../ui'
const steps = [
  [
    'Write it yourself',
    'Start with a prediction. Write a few lines, run them, and compare the result with what you expected.',
  ],
  [
    'Get a hint, not the answer',
    'Ask for a question, a direction, or a worked step. Decide how much help you need.',
  ],
  [
    'Prove it without help',
    'Close the hints and try a new input. Explain why your solution works.',
  ],
]
function Visual({ step }: { step: number }) {
  const [hint, setHint] = useState(1)
  const [passed, setPassed] = useState(false)
  return (
    <div className="panel method-demo">
      <div className="eyeline">
        {['sum_list.py', 'Hint ladder', 'AI-free check'][step]} · Sample
      </div>
      {step === 0 ? (
        <pre>
          {
            'def total(numbers):\n    result = 0\n    for n in numbers:\n        result += n\n    return result'
          }
        </pre>
      ) : step === 1 ? (
        <div><ol>
          {[
            'When does the function exit?',
            'Trace the first iteration.',
            'Move return outside the loop.',
          ].slice(0, hint).map((x, i) => (
            <li style={{ animationDelay: i * 0.5 + 's' }} key={x}>
              {x}
            </li>
          ))}
        </ol><button onClick={() => setHint(value => Math.min(3,value+1))} disabled={hint===3}>Next hint · {hint}/3</button></div>
      ) : (
        <>
          <Badge file="achievements/hint-free-unlocked" size={96} />
          <h3>{passed ? "Check passed" : "Try it independently"}</h3><p>{passed ? "total([2, 3, 4]) returns 9." : "Predict total([2, 3, 4]) before checking."}</p><button onClick={() => setPassed(!passed)}>{passed ? "Try again" : "Check prediction"}</button>
        </>
      )}
    </div>
  )
}
export default function Method() {
  const ref = useRef<HTMLDivElement>(null),
    [active, set] = useState(0)
  useEffect(() => {
    function update() {
      const articles = Array.from(ref.current!.querySelectorAll<HTMLElement>('article[data-step]'))
      const target = innerHeight * .38
      const closest = articles.reduce((best, article) => Math.abs(article.getBoundingClientRect().top-target) < Math.abs(best.getBoundingClientRect().top-target) ? article : best)
      set(Number(closest.dataset.step))
    }
    update()
    addEventListener('scroll',update,{passive:true})
    addEventListener('resize',update)
    return () => {removeEventListener('scroll',update);removeEventListener('resize',update)}
  }, [])
  return (
    <>
      <h2>One loop, repeated until it sticks.</h2>
      <div className="split method-layout" ref={ref}>
        <div>
          {steps.map(([title, body], i) => (
            <article key={title} data-step={i}>
              <div className="eyeline">0{i + 1}</div>
              <h3>{title}</h3>
              <p>{body}</p>
              <div className="inline-demo">
                <Visual step={i} />
              </div>
            </article>
          ))}
        </div>
        <aside>
          <Visual key={active} step={active} />
        </aside>
      </div>
    </>
  )
}
