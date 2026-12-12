import { useEffect, useRef } from 'react'
import { Pose } from '../ui'
const modes = [
  ['Explain', 'thumbsup', 'Follow one idea from a line of code to its output.'],
  ['Hint', 'neutral', 'Find the smallest clue that gets you moving.'],
  ['Debug', 'debug', 'Trace a failing case to the line that caused it.'],
  ['Challenge', 'trophy', 'Try a new constraint on a familiar problem.'],
  [
    'Review',
    'clipboard',
    'Read your solution again with a second pair of eyes.',
  ],
  ['Interview', 'hero', 'Say your approach out loud before you code.'],
  ['Project', 'laptop', 'Build a working feature one milestone at a time.'],
  ['Revision', 'sleeping', 'Return to an idea after a few days away.'],
]
export default function Modes() {
 const ref=useRef<HTMLDivElement>(null), rail=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const container=ref.current!, track=rail.current!
  function update(){
   const distance=Math.max(0,track.scrollWidth-container.clientWidth)
   const progress=Math.max(0,Math.min(1,-container.getBoundingClientRect().top/Math.max(1,container.offsetHeight-innerHeight)))
   track.style.transform=matchMedia('(prefers-reduced-motion: reduce)').matches?'':`translateX(${-distance*progress}px)`
  }
  update();addEventListener('scroll',update,{passive:true});addEventListener('resize',update)
  return()=>{removeEventListener('scroll',update);removeEventListener('resize',update)}
 },[])
 return <div className="modes-scroll" ref={ref}><div className="modes-sticky"><h2>Hippo’s eight teaching modes.</h2><div className="modes-window" role="region" aria-label="Teaching modes"><div className="modes-track" ref={rail}>{modes.map(([title,pose,copy])=><article className="panel" key={title}><Pose name={pose} size={240}/><h3>{title}</h3><p>{copy}</p></article>)}</div></div></div></div>
}
