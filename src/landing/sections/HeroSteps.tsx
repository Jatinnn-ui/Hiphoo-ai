import {Badge} from '../ui'
export default function HeroSteps(){return <div className="step-overlay" onPointerMove={e=>{
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
const box=e.currentTarget.getBoundingClientRect()
e.currentTarget.style.setProperty('--shift',((e.clientX-box.left)/box.width*12-6)+'px')
}}>{['Hint 1: a question','Hint 2: a direction','Hint 3: a worked step','Full solution, on request'].map((label,i)=><button key={label} className={'hotspot s'+i} aria-label={label}>{i===3?'…':i+1}<span>{label}</span></button>)}{['streak-7','bug-squasher','hint-free'].map((file,i)=><i className={'float-badge b'+i} key={file}><Badge file={'achievements/'+file+'-unlocked'} size={42}/></i>)}</div>}
