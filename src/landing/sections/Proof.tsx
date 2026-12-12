const metrics = [
  ['Independent solve rate', 75],
  ['Delayed retention', 60],
  ['Hint dependency', 25],
  ['Debugging ability', 70],
] as const
export default function Proof() {
  return (
    <div className="split">
      <div>
        <h2>We measure what you can do without us.</h2>
        <p>
          Try a fresh problem with hints off. Come back days later to see what
          you remember and which bugs you can now explain.
        </p>
      </div>
      <div className="panel">
        <p className="eyeline">AI-free check · Sample</p>
        {metrics.map(([label, n]) => (
          <div className="metric" key={label}>
            <label>
              {label} <b>{n}%</b>
              <progress value={n} max={100} />
            </label>
          </div>
        ))}
      </div>
    </div>
  )
}
