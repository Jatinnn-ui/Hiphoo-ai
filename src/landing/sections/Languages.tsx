import { useState } from 'react'
import { Badge, langs, slug } from '../ui'
const loops = [
  'for n in range(3):\n    print(n)',
  'for (int n = 0; n < 3; n++) {\n    System.out.println(n);\n}',
  'for (let n = 0; n < 3; n++) {\n    console.log(n);\n}',
  'for (int n = 0; n < 3; n++) {\n    printf("%d\\n", n);\n}',
  'for (int n = 0; n < 3; n++) {\n    std::cout << n << "\\n";\n}',
]
export default function Languages() {
  const [index, set] = useState(0)
  return (
    <div className="language-showcase">
      <div>
        <h2>Five languages. One way of thinking.</h2>
        <p>Choose a language. Follow the same idea from a loop to its output.</p><div
          role="tablist"
          aria-label="Code language"
          className="row lang-tabs"
        >
          {langs.map((name, i) => (
            <button
              role="tab"
              id={'tab-' + i}
              aria-controls="loop-panel"
              aria-selected={index === i}
              tabIndex={index === i ? 0 : -1}
              key={name}
              onClick={() => set(i)}
              onKeyDown={(e) => {
                const next = (
                  {
                    ArrowRight: (i + 1) % 5,
                    ArrowLeft: (i + 4) % 5,
                    Home: 0,
                    End: 4,
                  } as Record<string, number>
                )[e.key]
                if (next !== undefined) {
                  e.preventDefault()
                  set(next)
                  document.getElementById('tab-' + next)?.focus()
                }
              }}
            >
              <Badge file={'languages/' + slug(name)} size={32} />
              {name}
            </button>
          ))}
        </div>
      </div>
      <div
        className="panel"
        role="tabpanel"
        id="loop-panel"
        aria-labelledby={'tab-' + index}
      >
        <div className="eyeline">{langs[index]} · Sample</div>
        <pre>
          {loops[index]
            .split(/\b(for|in|int|let|range|print|0|3)\b/)
            .map((part, i) =>
              i % 2 ? (
                <b className="k" key={i}>
                  {part}
                </b>
              ) : (
                part
              ),
            )}
        </pre>
        <div className="sample-output"><span className="eyeline">Output</span><code>0&nbsp; 1&nbsp; 2</code></div><p className="language-hint">
          <b>Hippo asks</b>
          <br />
          {index === 0
            ? 'Does range(3) include three?'
            : 'When n reaches three, does the loop body run again?'}
        </p>
      </div>
    </div>
  )
}
