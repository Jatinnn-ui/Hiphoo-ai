import { useState } from 'react'
import { Pose } from '../ui'
const examples = [
  {
    file: 'sum_list.py',
    code: 'def total(numbers):\n    result = 0\n    for n in numbers:\n        result += n\n        return result',
    hints: [
      'Which values does the loop visit before the function exits?',
      'Trace the first two numbers. Can execution reach the second one?',
      'Align return with for so the loop finishes before the function exits.',
    ],
    solution:
      'def total(numbers):\n    result = 0\n    for n in numbers:\n        result += n\n    return result',
  },
  {
    file: 'count.py',
    code: 'for n in range(1, 5):\n    print(n)',
    hints: [
      'Will this print the number five?',
      'Which end of a Python range is excluded?',
      'Use six as the stop value to include five.',
    ],
    solution: 'for n in range(1, 6):\n    print(n)',
  },
]
const hinglishHints = [
 ['Function exit hone se pehle loop kin values tak pahunchta hai?', 'Pehle do numbers ko trace karo. Kya code doosre number tak pahunch paata hai?', 'return ko for ke saath align karo, taaki function exit hone se pehle loop poora chale.'],
 ['Kya yeh code number five print karega?', 'Python range mein kaunsa end include nahi hota?', 'Five ko include karne ke liye stop value six rakho.']
]
export default function Hints() {
  const [sample, select] = useState(0),
    [level, set] = useState(0),
    [shown, show] = useState(false),
    ex = examples[sample]
  return (
    <>
      <h2>Try the hint ladder.</h2>
      <div className="split hint-stage">
        <div>
          <label className="eyeline" htmlFor="bug">
            Buggy sample{' '}
          </label>
          <select
            id="bug"
            value={sample}
            onChange={(e) => {
              select(+e.target.value)
              set(0)
              show(false)
            }}
          >
            {examples.map((x, i) => (
              <option key={x.file} value={i}>
                {x.file}
              </option>
            ))}
          </select>
          <pre>{ex.code}</pre>
          <p>
            {sample
              ? 'Print the numbers one through five.'
              : 'Why does total([72, 85, 90]) return 72?'}
          </p>
        </div>
        <div>
          <div aria-live="polite">
            {level === 0 ? (
              <p>Where would you start looking?</p>
            ) : (
              ex.hints.slice(0, level).map((x, i) => (
                <p className="bubble" key={x}>
                  <b>Hint {i + 1}</b>
                  <br />
                  <span lang="en">{x}</span><span className="hinglish-hint" lang="hi-Latn">{hinglishHints[sample][i]}</span>
                </p>
              ))
            )}
            {shown && (
              <>
                <Pose name="happy" size={64} />
                <pre>{ex.solution}</pre>
              </>
            )}
          </div>
          <div className="row">
            <button
              className="primary"
              disabled={level === 3}
              onClick={() => set(level + 1)}
            >
              Ask Hippo · {level}/3
            </button>
            <button
              style={{ borderStyle: 'dashed' }}
              aria-expanded={shown}
              onClick={() => show(!shown)}
            >
              {shown ? 'Hide solution' : 'Show the full solution'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
