import { Badge } from '../ui'
const groups = [
  [
    'Absolute beginners',
    'first-run',
    'Write your first loop and learn to predict its output.',
  ],
  [
    'College students',
    'revision-master',
    'Revisit course concepts with a fresh problem.',
  ],
  [
    'Interview freshers',
    'interview-ready',
    'Practice explaining your approach before writing code.',
  ],
  [
    'Self-taught developers',
    'project-complete',
    'Turn a working prototype into a project you can explain.',
  ],
]
export default function Audience() {
  return (
    <>
      <h2>Built for the way you learn.</h2>
      <div className="audiences">
        {groups.map(([name, badge, line]) => (
          <article key={name}>
            <Badge file={'achievements/' + badge + '-unlocked'} size={52} />
            <h3>{name}</h3>
            <p>{line}</p>
          </article>
        ))}
      </div>
    </>
  )
}
