import { useCallback, useEffect, useRef, useState } from 'react'
import Editor, { type OnMount } from '@monaco-editor/react'
import { ArrowLeft, Check, Mic, MicOff, Moon, Play, Send, Square, Sun, Volume2, X } from 'lucide-react'
import { loadDraft, loadHistory, recordHint, saveDraft, startAttempt, streamMentor, submitLesson, type Context, type Language, type RunResult } from './api'
import { supabase } from './auth'
import { registerEditorThemes } from './editorTheme'

const brand = '/brand/'
const editorOptions = { fontSize: 14, fontFamily: 'JetBrains Mono', minimap: { enabled: false }, automaticLayout: true, scrollBeyondLastLine: false, padding: { top: 12 } }
const goal = 'Make total return the sum of every number in the list. For [72, 85, 90], it should return 247.'
const templates: Record<Language, { file: string; monaco: string; code: string }> = {
  python: { file: 'solution.py', monaco: 'python', code: 'def total(numbers):\n    result = 0\n    for n in numbers:\n        result += n\n        return result\n' },
  javascript: { file: 'solution.js', monaco: 'javascript', code: 'function total(numbers) {\n  let result = 0;\n  for (const n of numbers) {\n    result += n;\n    return result;\n  }\n  return result;\n}\nmodule.exports = { total };\n' },
  java: { file: 'Solution.java', monaco: 'java', code: 'public class Solution {\n  public static int total(int[] numbers) {\n    int result = 0;\n    for (int n : numbers) {\n      result += n;\n      return result;\n    }\n    return result;\n  }\n}\n' },
  c: { file: 'solution.c', monaco: 'c', code: 'int total(const int* numbers, int length) {\n  int result = 0;\n  for (int i = 0; i < length; i++) {\n    result += numbers[i];\n    return result;\n  }\n  return result;\n}\n' },
  cpp: { file: 'solution.cpp', monaco: 'cpp', code: '#include <vector>\nint total(const std::vector<int>& numbers) {\n  int result = 0;\n  for (int n : numbers) {\n    result += n;\n    return result;\n  }\n  return result;\n}\n' },
}
const names: Record<Language, string> = { python: 'Python', javascript: 'JavaScript', java: 'Java', c: 'C', cpp: 'C++' }
type Message = { role: 'user' | 'hippo'; text: string }
type SpeechResult = { results: { [index: number]: { [index: number]: { transcript: string } } } }
type Recognition = { lang: string; continuous: boolean; onresult: ((event: SpeechResult) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void; stop: () => void }
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }

function draft(language: Language): string {
  try { return localStorage.getItem(`hiphoo-draft-${language}`) || templates[language].code } catch { return templates[language].code }
}

export function Workbench() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => localStorage.getItem('hiphoo-theme') === 'light' ? 'light' : 'dark')
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('hiphoo-language') as Language | null
    return saved && saved in templates ? saved : 'python'
  })
  const [code, setCode] = useState(() => draft(language))
  // Only external changes go back through Monaco's value prop. Echoing every
  // keystroke through React can overwrite a newer model value during batching.
  const [editorCode, setEditorCode] = useState(code)
  const currentCode = useRef(code)
  const loadedDraft = useRef<{ language: Language; code: string } | null>(null)
  const [draftReady, setDraftReady] = useState(false)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState('Saved locally')
  const [run, setRun] = useState<RunResult | null>(null)
  const [runPassed, setRunPassed] = useState(false)
  const [runBusy, setRunBusy] = useState(false)
  const [runError, setRunError] = useState('')
  const [mode, setMode] = useState<'explain' | 'hint' | 'debug' | 'review'>('hint')
  const [hintLevel, setHintLevel] = useState(0)
  const [messages, setMessages] = useState<Message[]>([{ role: 'hippo', text: 'Hi, I’m Hippo. Write or run your code, then ask me what you want to understand.' }])
  const [input, setInput] = useState('')
  const [mentorBusy, setMentorBusy] = useState(false)
  const [mentorError, setMentorError] = useState('')
  const [live, setLive] = useState(false)
  const [voiceStatus, setVoiceStatus] = useState('')
  const [cursorLine, setCursorLine] = useState(1)
  const [selectedCode, setSelectedCode] = useState('')
  const [mobilePanel, setMobilePanel] = useState<'lesson' | 'code' | 'hippo'>('code')
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null)
  const recognitionRef = useRef<Recognition | null>(null)
  const liveRef = useRef(false)
  const runAbort = useRef<AbortController | null>(null)
  const mentorAbort = useRef<AbortController | null>(null)
  const replaceCode = useCallback((value: string) => {
    currentCode.current = value
    const editor = editorRef.current
    const model = editor?.getModel()
    if (editor && model && model.getValue() !== value) {
      editor.executeEdits('hiphoo-external', [{ range: model.getFullModelRange(), text: value, forceMoveMarkers: true }])
      editor.pushUndoStop()
    }
    setCode(value)
    setEditorCode(value)
  }, [])

  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('hiphoo-theme', theme) }, [theme])
  useEffect(() => { const timer = window.setTimeout(() => localStorage.setItem(`hiphoo-draft-${language}`, code), 400); return () => clearTimeout(timer) }, [language, code])
  useEffect(() => {
    let active = true
    const local = draft(language)
    loadedDraft.current = null
    setDraftReady(false)
    loadDraft(language).then((remote) => {
      if (!active) return
      if (remote) {
        loadedDraft.current = { language, code: remote }
        if (currentCode.current === local) replaceCode(remote)
      }
      setSaveStatus('Saved across devices')
    }).catch(() => { if (active) setSaveStatus('Saved locally') }).finally(() => { if (active) setDraftReady(true) })
    return () => { active = false }
  }, [language, replaceCode])
  useEffect(() => {
    if (!draftReady || !code.trim()) return
    if (loadedDraft.current?.language === language && loadedDraft.current.code === code) return
    const timer = window.setTimeout(() => { loadedDraft.current = null; saveDraft(language, code).then(() => setSaveStatus('Saved across devices')).catch(() => setSaveStatus('Saved locally')) }, 800)
    return () => clearTimeout(timer)
  }, [language, code, draftReady])
  useEffect(() => { loadHistory().then((history) => { if (history.length) setMessages(history.flatMap((turn) => [{ role: 'user' as const, text: turn.question }, { role: 'hippo' as const, text: turn.response }])) }).catch(() => {}) }, [])
  useEffect(() => { let active = true; setAttemptId(null); startAttempt(language).then((id) => { if (active) setAttemptId(id) }).catch(() => {}); return () => { active = false } }, [language])
  useEffect(() => () => { liveRef.current = false; recognitionRef.current?.stop(); speechSynthesis.cancel(); runAbort.current?.abort(); mentorAbort.current?.abort() }, [])

  const context = (output = run ? [run.stdout, run.stderr].filter(Boolean).join('\n') : ''): Context => ({ language, file_name: templates[language].file, code, selected_code: selectedCode, cursor_line: cursorLine, latest_output: output, lesson_goal: goal })

  function changeLanguage(next: Language) {
    runAbort.current?.abort(); mentorAbort.current?.abort(); stopLive()
    setLanguage(next); replaceCode(draft(next)); setRun(null); setRunError(''); setMessages([{ role: 'hippo', text: `Let’s practice ${names[next]}. Run the starter code and tell me what you notice.` }]); setHintLevel(0)
  }

  async function askHippo(text: string, nextMode = mode, nextHint = hintLevel || 1, output?: string) {
    if (!text.trim() || mentorBusy) return
    setMentorError(''); setMentorBusy(true)
    setMessages((old) => [...old, { role: 'user', text }, { role: 'hippo', text: '' }])
    setInput('')
    const abort = new AbortController(); mentorAbort.current = abort
    try {
      const answer = await streamMentor({ mode: nextMode, message: text, hint_level: nextHint, context: context(output) }, (part) => {
        setMessages((old) => old.map((message, index) => index === old.length - 1 ? { ...message, text: message.text + part } : message))
      }, abort.signal)
      if (answer && attemptId) void recordHint(attemptId).catch(() => {})
      if (liveRef.current && answer && 'speechSynthesis' in window) {
        recognitionRef.current?.stop()
        const speech = new SpeechSynthesisUtterance(answer)
        speech.lang = 'en-IN'
        speech.onend = () => { if (liveRef.current) recognitionRef.current?.start() }
        speechSynthesis.speak(speech)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Hippo is unavailable'
      setMentorError(message)
      setMessages((old) => old.map((item, index) => index === old.length - 1 && !item.text ? { ...item, text: 'I could not connect right now. Your code is still saved in this browser.' } : item))
    } finally { setMentorBusy(false); mentorAbort.current = null }
  }

  async function executeCode() {
    setRunBusy(true); setRunError(''); setRun(null)
    const abort = new AbortController(); runAbort.current = abort
    try {
      const submission = await submitLesson(language, code, attemptId, abort.signal)
      const result = submission.result
      setRun(result); setRunPassed(submission.passed)
      if (submission.passed) { startAttempt(language).then(setAttemptId).catch(() => setAttemptId(null)) }
      if (liveRef.current && !submission.passed) {
        void askHippo('I just ran my code. Help me understand why the sample result is not 247, without giving the full answer.', 'debug', 1, [result.stdout, result.stderr].filter(Boolean).join('\n'))
      }
    } catch (error) { setRunError(error instanceof Error ? error.message : 'Could not run code') }
    finally { setRunBusy(false); runAbort.current = null }
  }

  function stopLive() {
    liveRef.current = false; setLive(false); setVoiceStatus('')
    recognitionRef.current?.stop(); recognitionRef.current = null
    if ('speechSynthesis' in window) speechSynthesis.cancel()
  }

  function toggleLive() {
    if (liveRef.current) { stopLive(); return }
    const speechWindow = window as SpeechWindow
    const Speech = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition
    if (!Speech) { setVoiceStatus('Live microphone is unavailable in this browser. Text chat still works.'); return }
    const recognition = new Speech(); recognition.lang = 'en-IN'; recognition.continuous = false
    recognition.onresult = (event) => { const text = event.results[0][0].transcript; setVoiceStatus(`Heard: ${text}`); void askHippo(text) }
    recognition.onerror = () => { setVoiceStatus('Microphone stopped. Check browser permission, then try again.'); stopLive() }
    recognition.onend = () => { if (liveRef.current && !speechSynthesis.speaking && !mentorBusy) { try { recognition.start() } catch { /* browser may still be closing recognition */ } } }
    recognitionRef.current = recognition; liveRef.current = true; setLive(true); setVoiceStatus('Listening. You can interrupt Hippo or stop the session at any time.')
    try { recognition.start() } catch { stopLive(); setVoiceStatus('Microphone could not start. Text chat still works.') }
  }

  const onMount: OnMount = useCallback((editor) => {
    editorRef.current = editor
    const sync = () => { const selection = editor.getSelection(); const model = editor.getModel(); setCursorLine(selection?.startLineNumber || 1); setSelectedCode(selection && model ? model.getValueInRange(selection).slice(0, 20_000) : '') }
    editor.onDidChangeCursorSelection(sync); sync()
  }, [])
  const onCodeChange = useCallback((value: string | undefined) => {
    currentCode.current = value || ''
    setCode(value || '')
    setRun(null)
  }, [])

  const samplePassed = runPassed
  return <div className="wb-shell">
    <header className="wb-header"><a className="wb-back" href="/design/landing/Landing.dc.html" aria-label="Hiphoo home"><ArrowLeft size={18}/></a><a href="/design/landing/Landing.dc.html"><img width="130" height="38" decoding="async" className="wb-logo" src={`${brand}logo/${theme === 'dark' ? 'wordmark-white.svg' : 'wordmark.svg'}`} alt="Hiphoo"/></a><span className="wb-breadcrumb">{names[language]} <span>/</span> Loops <span>/</span> Add up a list</span><div className="wb-header-actions"><span className="wb-save-status">{saveStatus}</span><button className="wb-theme" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle color theme">{theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}</button><button className="wb-secondary" onClick={() => replaceCode(templates[language].code)}>Reset</button>{supabase && <button className="wb-secondary" onClick={() => { void supabase?.auth.signOut() }}>Sign out</button>}<button className="wb-primary" onClick={executeCode} disabled={runBusy}><Play size={16}/>{runBusy ? 'Running' : 'Run'}</button></div></header>
    <div className="wb-mobile-tabs"><button className={mobilePanel === 'lesson' ? 'active' : ''} onClick={() => setMobilePanel('lesson')}>Lesson</button><button className={mobilePanel === 'code' ? 'active' : ''} onClick={() => setMobilePanel('code')}>Code</button><button className={mobilePanel === 'hippo' ? 'active' : ''} onClick={() => setMobilePanel('hippo')}>Hippo</button></div>
    <main className="wb-grid">
      <aside className={`wb-panel wb-lesson wb-mobile-${mobilePanel}`}><h2>{names[language]} loops</h2><p className="wb-muted">Step 4 of 6</p><ol className="wb-steps"><li><Check size={15}/> What is a loop <span>Done</span></li><li><Check size={15}/> For loops <span>Done</span></li><li><Check size={15}/> Counting with range <span>Done</span></li><li className="current">Add up a list <span>Now</span></li><li>Loops and if</li><li>Mini challenge</li></ol><div className="wb-goal"><strong>Goal</strong><p>{goal}</p></div><div className="wb-language"><label htmlFor="language">Practice language</label><select id="language" value={language} onChange={(event) => changeLanguage(event.target.value as Language)}>{Object.entries(names).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div></aside>
      <section className={`wb-code wb-mobile-${mobilePanel}`} aria-label="Editor and results"><div className="wb-panel wb-editor"><div className="wb-tabs"><span className="selected">{templates[language].file}</span><span>tests</span></div><Editor height="100%" language={templates[language].monaco} beforeMount={registerEditorThemes} theme={`hiphoo-${theme}`} value={editorCode} onChange={onCodeChange} onMount={onMount} options={editorOptions}/><div className="wb-editor-status"><span>{names[language]}</span><span>Ln {cursorLine}</span></div></div><div className="wb-panel wb-results"><div className="wb-results-head"><h2>Tests</h2><span>{run ? samplePassed ? 'Sample passing' : 'Sample failed' : 'Run code to check the sample'}</span></div>{runError ? <p className="wb-error">{runError}</p> : run ? <><div className={`wb-test ${samplePassed ? 'pass' : 'fail'}`}>{samplePassed ? <Check size={17}/> : <X size={17}/>}<span>total([72, 85, 90]) = 247</span><strong>{samplePassed ? 'Passed' : 'Failed'}</strong></div><pre className="wb-output">{run.stdout || '(no output)'}{run.stderr && <span>{run.stderr}</span>}{run.timed_out && <span>Time limit exceeded</span>}</pre></> : <p className="wb-empty">Your real run output will appear here. Code runs only when the isolated runner is configured.</p>}</div></section>
      <aside className={`wb-panel wb-mentor wb-mobile-${mobilePanel}`} aria-label="Hippo mentor"><div className="wb-mentor-head"><img width="44" height="44" decoding="async" srcSet="/brand/mascot/256/hippo-avatar.webp 256w, /brand/mascot/512/hippo-avatar.webp 512w, /brand/mascot/hippo-avatar.webp 1254w" sizes="44px" src={`${brand}mascot/256/hippo-avatar.webp`} alt="Hippo"/><div><h2>Hippo</h2><p>Your AI mentor</p></div><Volume2 size={18}/></div><div className="wb-modes">{(['explain','hint','debug','review'] as const).map((value) => <button className={mode === value ? 'active' : ''} key={value} onClick={() => setMode(value)}>{value[0].toUpperCase() + value.slice(1)}</button>)}</div><div className="wb-conversation" aria-live="polite">{messages.map((item, index) => <p key={index} className={`wb-message ${item.role}`}>{item.text || 'Thinking…'}</p>)}</div><div className="wb-hints"><span>Hint {hintLevel} of 3 · You are in control</span><button onClick={() => { const next = Math.min(3, hintLevel + 1); setHintLevel(next); void askHippo(`Give me hint ${next} for my current code.`, 'hint', next) }} disabled={hintLevel >= 3 || mentorBusy}>Give me a bigger hint</button><button className="wb-outline" onClick={() => void askHippo(`Explain line ${cursorLine} in my code.`, 'explain')} disabled={mentorBusy}>Explain line {cursorLine}</button><button className="wb-link" onClick={() => void askHippo('Show me the full solution and explain why it works.', 'explain')} disabled={mentorBusy}>Show the full solution</button></div><div className="wb-live"><button className={live ? 'active' : ''} onClick={toggleLive}>{live ? <><Square size={15}/> Stop live voice</> : <><Mic size={17}/> Start live voice</>}</button>{voiceStatus && <p>{voiceStatus}</p>}</div><form className="wb-compose" onSubmit={(event) => { event.preventDefault(); void askHippo(input) }}><label className="sr-only" htmlFor="ask-hippo">Ask Hippo</label><input id="ask-hippo" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask Hippo anything"/><button type="button" onClick={toggleLive} aria-label={live ? 'Stop microphone' : 'Start microphone'}>{live ? <MicOff size={18}/> : <Mic size={18}/>}</button><button type="submit" aria-label="Send message" disabled={mentorBusy}><Send size={18}/></button></form>{mentorError && <p className="wb-mentor-error">{mentorError}</p>}</aside>
    </main>
  </div>
}
