export const dark = document.documentElement.dataset.theme === 'dark'
export const langs = ['Python','Java','JavaScript','C','C++']
export const slug = (name:string)=>name==='C++'?'cpp':name.toLowerCase()
export function Badge({file,name='',size=64}:{file:string,name?:string,size?:number}) {
  return <img decoding="async" loading="lazy" alt={name} width={size} height={size} src={'/brand/badges/'+file+'-'+(document.documentElement.dataset.theme==='dark'?'dark':'light')+'.svg'}/>
}
export function Pose({name,size=128}:{name:string,size?:number}){
  const path='/brand/mascot/'
  return <img decoding="async" className="pose" loading="lazy" alt="" width={size} height={size} sizes={size+'px'} src={path+'256/hippo-'+name+'.webp'} srcSet={['256/','512/',''].map((dir,i)=>path+dir+'hippo-'+name+'.webp '+[256,512,1254][i]+'w').join(', ')}/>
}
