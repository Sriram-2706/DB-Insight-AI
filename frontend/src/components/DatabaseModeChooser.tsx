import { Database, Sparkles, ArrowRight, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import type { AnalysisMode } from '../query'

export function DatabaseModeChooser({localModel,onLocalModelChange,onChoose}:{localModel:string,onLocalModelChange:(value:string)=>void,onChoose:(mode:AnalysisMode)=>void}){
  const [selected,setSelected]=useState<AnalysisMode>('gemini')
  return <main className="mode-screen"><div className="mode-frame"><div className="mode-brand"><span className="brand-mark"><Database size={17}/></span><span>DB <b>Insight</b></span></div><div className="mode-intro"><div className="overline">DATABASE ANALYTICS</div><h1>Select a query engine</h1><p>Choose a model to connect to your SQLite workspace. Your database file and row data stay in this browser.</p></div>
    <div className="mode-options">
      <button className={`mode-option ${selected==='gemini'?'selected':''}`} onClick={()=>setSelected('gemini')}><div className="mode-option-head"><span className="mode-icon hosted"><Sparkles size={18}/></span><span className="radio-mark">{selected==='gemini'&&<i/>}</span></div><div className="overline">HOSTED</div><h2>Gemini</h2><p>Schema-aware query generation through the DB Insight API.</p><small>Requires a Gemini API key on the server</small></button>
      <div className={`mode-option ${selected==='ollama'?'selected':''}`} role="button" tabIndex={0} aria-pressed={selected==='ollama'} onClick={()=>setSelected('ollama')} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();setSelected('ollama')}}}><div className="mode-option-head"><span className="mode-icon local"><Database size={18}/></span><span className="radio-mark">{selected==='ollama'&&<i/>}</span></div><div className="overline">LOCAL</div><h2>Ollama</h2><p>Run query generation through the FastAPI service on your machine.</p><label className="model-field" onClick={event=>event.stopPropagation()}>MODEL<input value={localModel} onChange={event=>onLocalModelChange(event.target.value)} placeholder="qwen3:4b"/></label><small>Ollama must be running with the model pulled</small></div>
    </div>
    <button className="mode-submit" onClick={()=>onChoose(selected)} disabled={selected==='ollama'&&!localModel.trim()}>Continue with {selected==='gemini'?'Gemini':'Ollama'} <ArrowRight size={15}/></button>
    <div className="mode-privacy"><LockKeyhole size={13}/> Schema metadata and your question go to the selected model. Rows remain local.</div>
    {selected==='ollama'&&<p className="local-mode-note">Local Ollama mode is for local development. A Vercel-hosted API cannot reach a model running on this computer.</p>}
  </div></main>
}
