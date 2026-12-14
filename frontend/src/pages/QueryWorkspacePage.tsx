import { useMemo } from 'react'
import { ArrowRight, LoaderCircle, LockKeyhole, Send, Sparkles } from 'lucide-react'
import type { Schema } from '../db'
import type { AnalysisMode } from '../query'
import type { WorkspaceContext } from '../appTypes'

export default function QueryWorkspacePage({workspace,schema}:{workspace:WorkspaceContext,schema:Schema}) {
  const examples=useMemo(()=>schema.slice(0,3).flatMap(table=>{
    const suggestions=[`Summarize the ${table.name} table`]
    const nullable=table.columns.find(column=>!column.notnull&&!column.pk)
    const numeric=table.columns.find(column=>/int|real|num|dec|float|double/i.test(column.type))
    if(nullable)suggestions.push(`Find rows in ${table.name} where ${nullable.name} is missing`)
    else if(numeric)suggestions.push(`Show the highest ${numeric.name} values in ${table.name}`)
    return suggestions.slice(0,2)
  }),[schema])
  const submit=(event:React.FormEvent)=>{event.preventDefault();void workspace.onAsk(workspace.question)}
  return <section className="page query-page">
    <div className="page-heading"><div><div className="overline">ASK YOUR DATABASE</div><h1>Query Workspace</h1><p>Describe the data you need. Review the SQL before using the result.</p></div></div>
    <section className="surface workspace-form">
      <div className="workspace-toolbar"><div className="engine-title"><span className={`engine-dot ${workspace.mode}`}/><div><b>{workspace.mode==='gemini'?'Gemini':'Local Ollama'}</b><small>{workspace.mode==='gemini'?'Hosted schema-aware generation':'Local model generation'}</small></div></div><label className="select-wrap">Mode<select value={workspace.mode} onChange={event=>workspace.onModeChange(event.target.value as AnalysisMode)}><option value="gemini">Gemini</option><option value="ollama">Local Ollama</option></select></label></div>
      {workspace.mode==='ollama'&&<div className="model-config"><label>Ollama model<input value={workspace.localModel} onChange={event=>workspace.onLocalModelChange(event.target.value)} placeholder="qwen3:4b"/></label><span>Use a model already pulled by your local Ollama service.</span></div>}
      <form onSubmit={submit}><label htmlFor="query-input" className="input-label">QUESTION</label><textarea id="query-input" value={workspace.question} onChange={event=>workspace.onQuestionChange(event.target.value)} placeholder="Ask a question about the loaded tables and fields…" rows={4}/><div className="form-foot"><span><LockKeyhole size={13}/>{workspace.mode==='gemini'?'Only schema metadata and your question are sent to Gemini.':'Only schema metadata and your question are sent to the local API.'}</span><button className="button primary" type="submit" disabled={!workspace.question.trim()||workspace.asking}>{workspace.asking?<><LoaderCircle className="spinner" size={15}/> Generating</>:<>Generate query <Send size={14}/></>}</button></div></form>
    </section>
    {workspace.error&&<div className="page-error">{workspace.error}</div>}
    <div className="schema-context"><Sparkles size={14}/><span>Schema context</span><b>{schema.length} tables/views</b><small>{schema.reduce((sum,table)=>sum+table.columns.length,0)} fields included</small></div>
    {examples.length>0&&<section className="examples-section"><div className="section-title"><div><h2>Examples from this schema</h2><p>Generated from the table names and fields in {workspace.databaseName}.</p></div></div><div className="example-list">{examples.map((example,index)=><button key={`${example}-${index}`} onClick={()=>{workspace.onQuestionChange(example);void workspace.onAsk(example)}} disabled={workspace.asking}><span>{example}</span><ArrowRight size={14}/></button>)}</div></section>}
    {workspace.answer&&<div className="latest-query-link"><span>Latest: {workspace.answer.title}</span><button className="text-button" onClick={()=>workspace.onNavigate('/results')}>Open query result <ArrowRight size={14}/></button></div>}
  </section>
}
