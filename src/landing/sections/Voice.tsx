import { useEffect, useState } from 'react'
import { Pose } from '../ui'
const samples = [
  [
    'English',
    'How do I repeat this five times?',
    'Think of five cups of tea. What tells the loop to stop after the fifth cup?',
  ],
  [
    'Hindi',
    'यह काम पाँच बार कैसे दोहराऊँ?',
    'चाय के पाँच कप सोचो। पाँचवाँ कप भरने के बाद लूप को रुकने का संकेत कैसे दोगे?',
  ],
  [
    'Hinglish',
    'Loops ko Hinglish mein samjhao.',
    'Socho tumhe chai ke paanch cup bharne hain. Paanchve cup ke baad loop ko kaise roko ge?',
  ],
]
export default function Voice() {
  const [lang, set] = useState(2),
    [phase, play] = useState(2)
  useEffect(() => {
    if (phase === 2) return
    const t = setTimeout(() => play(phase + 1), phase === 0 ? 600 : 2300)
    return () => clearTimeout(t)
  }, [phase])
  return (
    <div className="split voice">
      <div>
        <p className="eyeline">Voice conversation · Sample</p>
        <h2>Talk to Hippo like a person.</h2>
        <div className="row">
          {samples.map(([name], i) => (
            <button
              key={name}
              aria-pressed={lang === i}
              onClick={() => {
                set(i)
                play(0)
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="dialog" aria-live="polite">
          <p>{samples[lang][1]}</p>
          {phase > 0 && <p>{samples[lang][2]}</p>}
        </div>
        <div className="row">
          <button
            className="h-talk"
            aria-label="Replay sample conversation"
            onClick={() => play(0)}
          >
            H
          </button>
          <span className={'wave ' + (phase === 1 ? 'speaking' : '')}>
            {[10, 18, 34, 20, 10, 30, 22, 15, 9].map((h, i) => (
              <i
                key={i}
                style={{ height: h, animationDelay: i * 0.08 + 's' }}
              />
            ))}
          </span>
          <small>{phase === 1 ? 'Hippo is speaking' : 'Replay sample'}</small>
        </div>
      </div>
      <Pose name={phase === 1 ? 'explaining' : 'listening'} size={440} />
    </div>
  )
}
