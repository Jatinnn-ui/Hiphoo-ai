import { useState } from 'react'
const qa = [
  [
    'Does Hippo just give me the answer?',
    'Hippo starts with a question. You can ask for a direction, a worked step, and finally the full solution when you choose.',
  ],
  [
    'Which languages are supported?',
    'The learning examples cover Python, Java, JavaScript, C and C++. The first hands-on lesson starts with Python.',
  ],
  [
    'Is my code run safely?',
    'The samples on this page never execute your code. In the IDE, code execution depends on the configured runner. Keep passwords and API keys out of practice files.',
  ],
  [
    'Can I talk to Hippo in Hinglish?',
    'Yes. Hippo supports Hinglish, Hindi and English. Try the language switcher in the voice sample.',
  ],
  [
    'Can I use it without AI help?',
    'Yes. Work through the problem independently and leave the hints closed. AI-free checks let you practice recalling an approach on your own.',
  ],
]
export default function FAQ() {
  const [open, set] = useState<number | null>(0)
  return (
    <div className="split">
      <h2>Questions before you start?</h2>
      <div>
        {qa.map(([q, a], i) => (
          <div className="faq-item" key={q}>
            <h3>
              <button
                aria-expanded={i === open}
                aria-controls={'answer-' + i}
                onClick={() => set(i === open ? null : i)}
              >
                {q}
                <span aria-hidden="true">{open === i ? '−' : '+'}</span>
              </button>
            </h3>
            <p id={'answer-' + i} hidden={open !== i}>
              {a}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
