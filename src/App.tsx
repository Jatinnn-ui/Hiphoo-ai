import { useEffect, useState } from 'react'
import Editor from '@monaco-editor/react'
import { DeepSpaceLuxuryCanvas } from './components/DeepSpaceLuxuryCanvas'
import { ArrowRight, Check, ChevronLeft, CircleHelp, Code2, Menu, Mic, Moon, Play, Send, Square, Sun, Volume2, X } from 'lucide-react'

type Theme = 'light' | 'dark'
type Page = 'landing' | 'ide'
type Message = { role: 'user' | 'hippo'; text: string }
const A = '/brand/'
const starter = `def total(numbers):\n    answer = 0\n    for number in numbers:\n        answer += number\n        return answer\n\nprint(total([72, 85, 90]))`

function App() {
  const [theme, setTheme] = useState<Theme>(() => localStorage.getItem('hiphoo-theme') === 'dark' ? 'dark' : 'light')
  const [page, setPage] = useState<Page>('landing')
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('hiphoo-theme', theme) }, [theme])
  return <>
    {page === 'landing' ? <Landing theme={theme} setTheme={setTheme} openIde={() => setPage('ide')} /> : <Ide theme={theme} setTheme={setTheme} goHome={() => setPage('landing')} />}
  </>
}

function Brand({ theme }: { theme: Theme }) {
  return <img width="130" height="38" decoding="async" className="wordmark" src={`${A}logo/${theme === 'dark' ? 'wordmark-white.svg' : 'wordmark.svg'}`} alt="Hiphoo" />
}

function ThemeButton({ theme, setTheme }: { theme: Theme; setTheme: (t: Theme) => void }) {
  return <button className="icon-button" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</button>
}

function Landing({ theme, setTheme, openIde }: { theme: Theme; setTheme: (t: Theme) => void; openIde: () => void }) {
  const [menu, setMenu] = useState(false)
  return <div className="landing">
    <DeepSpaceLuxuryCanvas theme={theme} className="landing-space" />
    <header className="site-header wrap">
      <a href="#top" aria-label="Hiphoo home"><Brand theme={theme} /></a>
      <nav className={menu ? 'site-nav open' : 'site-nav'} aria-label="Main navigation">
        <a href="#method" onClick={() => setMenu(false)}>Method</a><a href="#hippo" onClick={() => setMenu(false)}>Hippo</a><a href="#languages" onClick={() => setMenu(false)}>Languages</a><a href="#proof" onClick={() => setMenu(false)}>Proof of learning</a>
      </nav>
      <div className="header-actions"><ThemeButton theme={theme} setTheme={setTheme} /><button className="button primary small" onClick={openIde}>Try the IDE</button><button className="icon-button mobile-menu" aria-label="Toggle menu" onClick={() => setMenu(!menu)}>{menu ? <X size={20}/> : <Menu size={20}/>}</button></div>
    </header>
    <main>
      <section id="top" className="hero wrap">
        <div className="hero-copy"><h1>Learn to think like a <span className="smile-underline">programmer.</span></h1><p>Write real code in a real editor. Hippo reads along, asks the right question, and helps you find the answer yourself.</p><div className="hero-actions"><button className="button primary" onClick={openIde}>Try a Python lesson <ArrowRight size={18}/></button><a href="#method" className="text-link">See how Hippo teaches</a></div></div>
        <div className="hero-preview" aria-label="Preview of the Hiphoo coding workspace"><div className="preview-top"><span className="preview-tab">sum_list.py</span><span className="preview-tab muted">tests.py</span></div><div className="preview-code"><span><i>1</i><b>def</b> total(numbers):</span><span><i>2</i>    answer = 0</span><span><i>3</i>    <b>for</b> number <b>in</b> numbers:</span><span><i>4</i>        answer += number</span><span className="preview-error"><i>5</i>        <b>return</b> answer</span></div><div className="preview-test"><span>Tests</span><strong>2 of 3 passing</strong></div><div className="preview-hippo"><img width="44" height="44" decoding="async" srcSet="/brand/mascot/256/hippo-avatar.webp 256w, /brand/mascot/512/hippo-avatar.webp 512w, /brand/mascot/hippo-avatar.webp 1254w" sizes="44px" src={`${A}mascot/256/hippo-avatar.webp`} alt="Hippo"/><p><strong>Hippo</strong><br/>What happens when Python reaches <code>return</code> on the first loop?</p></div></div>
      </section>
      <section className="manifesto"><div className="wrap manifesto-inner"><span>Why Hiphoo exists</span><p>Solving fifty problems with AI-written answers does not make you a programmer. Hiphoo is built so the thinking <em>stays yours.</em></p></div></section>
      <section id="method" className="method wrap"><div className="section-intro"><h2>Learn by doing the thinking.</h2><p>A real editor, a patient mentor, and room to try again.</p></div><div className="steps">{[
        ['01','Write it yourself','Open a real editor, run your code, and see what happened. Your file, your mistakes, your progress.'],
        ['02','Ask Hippo by voice or text','Talk naturally or type a question. Hippo uses your code, errors, and tests to give a useful next step.'],
        ['03','Get a hint, then try again','Hints grow gradually. The full explanation is there when you ask for it, but you stay in control.']
      ].map(([n,title,body]) => <article className="step" key={n}><span>{n}</span><h3>{title}</h3><p>{body}</p></article>)}</div></section>
      <section id="hippo" className="hippo-stage"><div className="stage-inner wrap"><div className="stage-copy"><h2>Talk to Hippo like a person.</h2><p>Ask out loud or use text chat. Switch between English, Hindi, and Hinglish. Hippo sees the code you are working on and helps you reason through it.</p><div className="stage-chat"><div className="stage-question">Hippo, why is my result 72?</div><div className="stage-answer">Look at where <code>return</code> sits. Will the loop visit the second number before the function ends?</div></div><button className="button light" onClick={openIde}>Meet Hippo in the IDE <ArrowRight size={18}/></button></div><img width="256" height="256" decoding="async" loading="lazy" srcSet="/brand/mascot/256/hippo-listening.webp 256w, /brand/mascot/512/hippo-listening.webp 512w, /brand/mascot/hippo-listening.webp 1254w" sizes="(max-width: 600px) 90vw, 512px" className="stage-mascot" src={`${A}mascot/hippo-listening.webp`} alt="Hippo listening with a headset"/></div></section>
      <section id="languages" className="languages wrap"><div className="section-intro"><h2>Start with one language. Go wherever coding takes you.</h2><p>The first hands-on lesson starts with Python.</p></div><div className="language-grid">{[['Py','Python'],['JS','JavaScript'],['J','Java'],['C','C'],['C++','C++']].map(([mark,name])=><div className="language" key={name}><span>{mark}</span><strong>{name}</strong></div>)}</div></section>
      <section id="proof" className="proof"><div className="wrap proof-inner"><div><h2>Know what you can solve on your own.</h2><p>Practice should build independence. Hiphoo will track understanding, hint use, and what you remember after the lesson.</p></div><div className="proof-list"><span><Check size={18}/> Independent problem solving</span><span><Check size={18}/> Debugging ability</span><span><Check size={18}/> Learning that lasts</span></div></div></section>
      <section className="closing wrap"><img width="512" height="512" decoding="async" loading="lazy" srcSet="/brand/mascot/256/hippo-wave.webp 256w, /brand/mascot/512/hippo-wave.webp 512w, /brand/mascot/hippo-wave.webp 1254w" sizes="(max-width: 600px) 90vw, 512px" src={`${A}mascot/512/hippo-wave.webp`} alt="Hippo waving"/><div><h2>Ready to write your first line?</h2><p>Think. Code. Understand.</p><button className="button primary" onClick={openIde}>Open the IDE <ArrowRight size={18}/></button></div></section>
    </main><footer className="site-footer wrap"><Brand theme={theme}/><p>Learn to find the answer yourself.</p><span>© {new Date().getFullYear()} Hiphoo</span></footer>
  </div>
}

function Ide({ theme, setTheme, goHome }: { theme: Theme; setTheme: (t: Theme) => void; goHome: () => void }) {
  const [code, setCode] = useState(starter)
  const [messages, setMessages] = useState<Message[]>([{ role: 'hippo', text: 'Hi, I’m Hippo. Try running your code, then tell me what you notice. You can type or use the mic.' }])
  const [input, setInput] = useState('')
  const [ran, setRan] = useState(false)
  const [mode, setMode] = useState('Hint')
  const [hint, setHint] = useState(0)
  const [listening, setListening] = useState(false)
  const [mobilePanel, setMobilePanel] = useState<'lesson' | 'code' | 'hippo'>('code')
  const [voiceError, setVoiceError] = useState('')
  const correct = !/^\s+return answer/m.test(code.split('\n').find((line) => line.includes('return answer')) || '') || /^    return answer/m.test(code)
  function reply(question: string) {
    if (!question.trim()) return
    const response = /solution|answer|full/i.test(question) ? 'Move return answer outside the for loop, so the loop can add every number first. Try changing the indentation yourself.' : /error|wrong|72|test|debug/i.test(question) ? 'The first number is 72. Your function returns while it is still inside the loop. What would happen if return ran only after the loop finished?' : 'Let’s look at your current code. What value does answer hold after each trip through the loop? Try predicting it before you run again.'
    setMessages((old) => [...old, { role: 'user', text: question }, { role: 'hippo', text: response }]); setInput('')
  }
  function askHint() { const n = Math.min(hint + 1, 3); setHint(n); setMessages((old) => [...old, { role: 'hippo', text: ["", "Look at the indentation of return. Which block is it inside?", "A function stops as soon as it reaches return. How many loop iterations happen first?", "Place return at the same indentation as the for line, after the loop. Then run the tests again."][n] }]) }
  function startVoice() {
    const Speech = (window as Window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition || (window as Window & { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition
    if (!Speech) { setVoiceError('Voice input is unavailable in this browser. You can type to Hippo below.'); return }
    const recognition = new Speech(); recognition.lang = 'en-IN'; recognition.onresult = (event) => { const heard = event.results[0][0].transcript; setInput(heard); setListening(false) }; recognition.onerror = () => { setVoiceError('Microphone input could not start. Check browser permission.'); setListening(false) }; recognition.onend = () => setListening(false); setVoiceError(''); setListening(true); recognition.start()
  }
  return <div className="ide-shell">
    <header className="ide-header"><button className="back-button" onClick={goHome} aria-label="Back to home"><ChevronLeft size={20}/></button><Brand theme={theme}/><span className="ide-breadcrumb">Python <span>/</span> Loops <span>/</span> Add up a list</span><div className="ide-header-actions"><span className="prototype-label">Interactive prototype</span><ThemeButton theme={theme} setTheme={setTheme}/><button className="button primary small" onClick={() => setRan(true)}><Play size={16}/> Run</button></div></header>
    <div className="mobile-tabs"><button className={mobilePanel === 'lesson' ? 'active' : ''} onClick={() => setMobilePanel('lesson')}>Lesson</button><button className={mobilePanel === 'code' ? 'active' : ''} onClick={() => setMobilePanel('code')}>Code</button><button className={mobilePanel === 'hippo' ? 'active' : ''} onClick={() => setMobilePanel('hippo')}>Hippo</button></div>
    <main className="ide-grid">
      <aside className={`lesson-panel panel mobile-${mobilePanel}`}><h2>Python loops</h2><p className="muted">Step 4 of 6</p><div className="lesson-steps"><span className="done"><Check size={15}/> Meet a list</span><span className="done"><Check size={15}/> Read each item</span><span className="done"><Check size={15}/> Start a total</span><span className="current"><Code2 size={15}/> Add up a list</span><span>Check your answer</span><span>Try it alone</span></div><div className="goal"><strong>Goal</strong><p>Write <code>total()</code> so it returns the sum of any list of numbers.</p></div><p className="lesson-tip"><CircleHelp size={17}/> Try to predict the output before running your code.</p></aside>
      <section className={`code-column mobile-${mobilePanel}`}><div className="editor-panel panel"><div className="editor-tabs"><span className="selected">sum_list.py</span><span>tests.py</span></div><Editor height="100%" language="python" theme={theme === 'dark' ? 'vs-dark' : 'light'} value={code} onChange={(value) => { setCode(value || ''); setRan(false) }} options={{ fontSize: 14, fontFamily: 'JetBrains Mono', minimap: { enabled: false }, automaticLayout: true, scrollBeyondLastLine: false, padding: { top: 16 } }}/></div><div className="results-panel panel"><div className="results-heading"><h2>Tests</h2><span>{ran ? correct ? '3 of 3 passing' : '2 of 3 passing' : 'Run your code to see results'}</span></div>{ran ? <><div className="test-row pass"><Check size={17}/> total([1, 2, 3]) <strong>Passed</strong></div><div className="test-row pass"><Check size={17}/> total([]) <strong>Passed</strong></div><div className={`test-row ${correct ? 'pass' : 'fail'}`}>{correct ? <Check size={17}/> : <X size={17}/>} total([72, 85, 90]) <strong>{correct ? 'Passed' : 'Failed'}</strong></div><div className="output">$ python sum_list.py<br/>{correct ? '247' : '72'}<br/>{!correct && <span>Expected 247, got 72</span>}</div></> : <div className="results-empty">Run this sample lesson to inspect the test results. Code execution is simulated in this prototype.</div>}</div></section>
      <aside className={`mentor-panel panel mobile-${mobilePanel}`}><div className="mentor-head"><img width="44" height="44" decoding="async" srcSet="/brand/mascot/256/hippo-avatar.webp 256w, /brand/mascot/512/hippo-avatar.webp 512w, /brand/mascot/hippo-avatar.webp 1254w" sizes="44px" src={`${A}mascot/256/hippo-avatar.webp`} alt="Hippo"/><div><h2>Hippo</h2><span>Your coding mentor</span></div><Volume2 size={18}/></div><div className="mode-tabs" aria-label="Teaching mode">{['Explain','Hint','Debug','Review'].map((item) => <button key={item} className={mode === item ? 'active' : ''} onClick={() => setMode(item)}>{item}</button>)}</div><div className="chat-messages" aria-live="polite">{messages.map((message, index) => <div key={index} className={`chat-message ${message.role}`}>{message.text}</div>)}{ran && !correct && <div className="context-note">Hippo can see: sum_list.py and the latest test result.</div>}</div><div className="mentor-hints"><span>Hint {hint} of 3</span><button onClick={askHint} disabled={hint === 3}>Give me a bigger hint</button><button className="secondary" onClick={() => reply('Why is my result 72?')}>Explain the failed test</button></div><form className="chat-compose" onSubmit={(event) => { event.preventDefault(); reply(input) }}><label className="sr-only" htmlFor="ask-hippo">Ask Hippo</label><input id="ask-hippo" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask Hippo anything"/><button type="button" className={`mic-button ${listening ? 'listening' : ''}`} onClick={startVoice} aria-label="Speak to Hippo"><Mic size={19}/></button><button type="submit" className="send-button" aria-label="Send message"><Send size={18}/></button></form>{voiceError && <p className="voice-error">{voiceError}</p>}</aside>
    </main>
  </div>
}

type SpeechRecognitionLike = { lang: string; onresult: (event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void; onerror: () => void; onend: () => void; start: () => void }

export default App
