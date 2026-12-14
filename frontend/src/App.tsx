import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { ChevronLeft, ChevronRight, Database as DatabaseIcon, FileUp, History, LayoutDashboard, MessageSquareText, PanelLeftClose, PanelLeftOpen, Table2, Upload } from 'lucide-react'
import type { Database } from 'sql.js'
import { createSample, getEngine, inspect, runQuery, type QueryData, type Schema } from './db'
import { ask, type AnalysisMode, type Answer } from './query'
import type { AppRoute, HistoryItem, WorkspaceContext } from './appTypes'
import OverviewPage from './pages/OverviewPage'
import DataExplorerPage from './pages/DataExplorerPage'
import QueryWorkspacePage from './pages/QueryWorkspacePage'
import QueryResultsPage from './pages/QueryResultsPage'
import QueryHistoryPage from './pages/QueryHistoryPage'
import { DatabaseModeChooser } from './components/DatabaseModeChooser'

const routes: { path: AppRoute; label: string; icon: typeof LayoutDashboard }[] = [
  {path:'/overview',label:'Overview',icon:LayoutDashboard},
  {path:'/data',label:'Data Explorer',icon:Table2},
  {path:'/query',label:'Query Workspace',icon:MessageSquareText},
  {path:'/results',label:'Query Results',icon:ChevronRight},
  {path:'/history',label:'Query History',icon:History},
]
const validPaths = new Set<AppRoute>(routes.map(route=>route.path))
function currentRoute():AppRoute{const path=window.location.pathname as AppRoute;return validPaths.has(path)?path:'/overview'}
function subscribeRoute(callback:()=>void){window.addEventListener('popstate',callback);return()=>window.removeEventListener('popstate',callback)}

export default function App(){
  const path=useSyncExternalStore(subscribeRoute,currentRoute,()=>'/overview')
  const [mode,setMode]=useState<AnalysisMode|null>(null)
  const [localModel,setLocalModel]=useState(()=>localStorage.getItem('dbi-local-model')||'qwen3:4b')
  const [db,setDb]=useState<Database|null>(null),dbRef=useRef<Database|null>(null)
  const [schema,setSchema]=useState<Schema>([]),schemaRef=useRef<Schema>([])
  const [databaseName,setDatabaseName]=useState('Sample commerce data'),[sample,setSample]=useState(true)
  const [selectedTable,setSelectedTable]=useState('')
  const [loading,setLoading]=useState(false),[asking,setAsking]=useState(false)
  const [error,setError]=useState(''),[notice,setNotice]=useState('')
  const [question,setQuestion]=useState(''),[answer,setAnswer]=useState<Answer|null>(null),[result,setResult]=useState<QueryData|null>(null)
  const [history,setHistory]=useState<HistoryItem[]>([])
  const [collapsed,setCollapsed]=useState(()=>window.innerWidth<=620),[tableListOpen,setTableListOpen]=useState(true),[dragging,setDragging]=useState(false)
  const fileRef=useRef<HTMLInputElement>(null)

  const navigate=useCallback((to:AppRoute)=>{if(window.location.pathname!==to){window.history.pushState({},'',to);window.dispatchEvent(new PopStateEvent('popstate'))}},[])
  const selectPath=useCallback((to:AppRoute)=>{navigate(to);if(window.innerWidth<=620)setCollapsed(true)},[navigate])
  const load=useCallback(async(file?:File)=>{
    setLoading(true);setError('')
    try{
      const Engine=await getEngine()
      let next:Database,name:string,isSample:boolean
      if(file){
        if(!/\.(db|sqlite|sqlite3)$/i.test(file.name))throw new Error('Choose a .db, .sqlite, or .sqlite3 file.')
        if(file.size>50*1024*1024)throw new Error('Database files must be 50 MB or smaller.')
        next=new Engine.Database(new Uint8Array(await file.arrayBuffer()));name=file.name;isSample=false
      }else{next=createSample(Engine);name='Sample commerce data';isSample=true}
      const nextSchema=inspect(next)
      if(!nextSchema.some(item=>item.type==='table')){next.close();throw new Error('This file contains no readable SQLite tables.')}
      next.run('PRAGMA query_only = ON')
      dbRef.current?.close();dbRef.current=next;schemaRef.current=nextSchema
      setDb(next);setSchema(nextSchema);setDatabaseName(name);setSample(isSample)
      setSelectedTable(nextSchema.find(item=>item.type==='table')?.name??'')
      setQuestion('');setAnswer(null);setResult(null);setHistory([]);setNotice('')
    }catch(e){setError(e instanceof Error?e.message:'Could not open this SQLite database.')}
    finally{setLoading(false)}
  },[])
  useEffect(()=>{void load();return()=>{dbRef.current?.close()}},[load])
  useEffect(()=>{schemaRef.current=schema},[schema])

  const askQuestion=useCallback(async(value:string)=>{
    if(!dbRef.current||!mode||!value.trim()||asking)return
    setError('');setNotice('');setQuestion(value);setAsking(true)
    try{
      const generated=await ask(value,schemaRef.current,mode,localModel)
      setAnswer(generated)
      if(generated.needsClarification||!generated.sql.trim()){
        setResult(null);setNotice([generated.explanation,generated.clarificationQuestion].filter(Boolean).join(' '));navigate('/query');return
      }
      const data=runQuery(dbRef.current,generated.sql)
      setResult(data);setNotice('')
      setHistory(items=>[{id:makeId(),question:value,answer:generated,result:data,databaseName,mode,createdAt:Date.now()},...items])
      navigate('/results')
    }catch(e){setError(e instanceof Error?e.message:'Could not generate or execute this query.')}
    finally{setAsking(false)}
  },[asking,mode,localModel,databaseName,navigate])

  const revisit=useCallback((item:HistoryItem)=>{setQuestion(item.question);setAnswer(item.answer);setResult(item.result);setNotice('');setError('');navigate('/results')},[navigate])
  const onModeChange=(next:AnalysisMode)=>{setMode(next)}
  const onLocalModelChange=(next:string)=>{setLocalModel(next);localStorage.setItem('dbi-local-model',next)}
  const context:WorkspaceContext={db,databaseName,sample,mode:mode??'gemini',localModel,onModeChange,onLocalModelChange,schemaReady:schema.length>0,onOpenDatabase:()=>fileRef.current?.click(),history,onRevisit:revisit,onAsk:askQuestion,asking,question,onQuestionChange:setQuestion,answer,result,onNavigate:selectPath,error}

  if(!mode)return <DatabaseModeChooser localModel={localModel} onLocalModelChange={onLocalModelChange} onChoose={selected=>{setMode(selected);navigate('/overview')}}/>
  const active=routes.find(item=>item.path===path)??routes[0]
  return <div className={`app-shell ${collapsed?'sidebar-collapsed':''}`} onDragOver={event=>{event.preventDefault();setDragging(true)}} onDragLeave={event=>{if(event.currentTarget===event.target)setDragging(false)}} onDrop={event=>{event.preventDefault();setDragging(false);if(event.dataTransfer.files.length)void load(event.dataTransfer.files[0])}}>
    {dragging&&<div className="drop-overlay"><div><FileUp size={30}/><strong>Drop SQLite file</strong><span>It stays in this browser</span></div></div>}
    <aside className="sidebar">
      <div className="sidebar-brand"><span className="brand-mark"><DatabaseIcon size={16}/></span><span className="brand-name">DB <b>Insight</b></span><button className="sidebar-collapse" onClick={()=>setCollapsed(value=>!value)} title={collapsed?'Expand sidebar':'Collapse sidebar'}>{collapsed?<PanelLeftOpen size={16}/>:<PanelLeftClose size={16}/>}</button></div>
      <div className="sidebar-label">WORKSPACE</div><nav className="primary-nav">{routes.map(item=><button key={item.path} className={`nav-link ${path===item.path?'current':''}`} title={collapsed?item.label:undefined} onClick={()=>selectPath(item.path)}><item.icon size={16}/><span>{item.label}</span></button>)}</nav>
      <div className="sidebar-divider"/><div className="data-nav-heading"><span className="sidebar-label">DATABASE</span><button className="sidebar-add" onClick={()=>fileRef.current?.click()} title="Open database">+</button></div>
      <button className="database-switcher" title={databaseName} onClick={()=>setTableListOpen(value=>!value)}><DatabaseIcon size={15}/><span>{databaseName}</span><ChevronDownIcon open={tableListOpen}/></button>
      {tableListOpen&&<div className="side-tables">{schema.filter(item=>item.type==='table').map(table=><button key={table.name} title={table.name} onClick={()=>{setSelectedTable(table.name);selectPath('/data')}}><Table2 size={13}/><span>{table.name}</span><small>{table.count?.toLocaleString()??'—'}</small></button>)}</div>}
      <button className="sidebar-open" onClick={()=>fileRef.current?.click()}><Upload size={14}/><span>Open database</span></button>
      <div className="sidebar-bottom"><span className={`mode-indicator ${mode}`}/><span>{mode==='gemini'?'Gemini':'Local Ollama'}</span><button onClick={()=>setMode(null)}>Change</button></div>
      <input ref={fileRef} type="file" accept=".db,.sqlite,.sqlite3,application/vnd.sqlite3" hidden onChange={event=>{if(event.target.files?.[0])void load(event.target.files[0]);event.currentTarget.value=''}}/>
    </aside>
    <main className="main-shell"><header className="app-header"><div className="breadcrumb"><span>DB Insight</span><ChevronRight size={14}/><b>{active.label}</b></div><div className="header-meta">{loading?<span className="loading-inline">Loading database…</span>:<span className="local-status"><i/> Browser database</span>}<span className="header-db" title={databaseName}>{databaseName}</span></div></header>
      <div className="main-content">{error&&<div className="global-error"><span>{error}</span>{question&&<button onClick={()=>void askQuestion(question)} disabled={asking}>Retry</button>}<button onClick={()=>setError('')}>Dismiss</button></div>}{notice&&<div className="global-notice">{notice}<button onClick={()=>setNotice('')}>Dismiss</button></div>}
        {path==='/overview'&&<OverviewPage workspace={context} schema={schema}/>}
        {path==='/data'&&<DataExplorerPage workspace={context} schema={schema} selectedTable={selectedTable} onSelectTable={setSelectedTable}/>}
        {path==='/query'&&<QueryWorkspacePage workspace={context} schema={schema}/>}
        {path==='/results'&&<QueryResultsPage workspace={context}/>}
        {path==='/history'&&<QueryHistoryPage workspace={context}/>}
      </div>
      <footer className="app-footer"><span>DB INSIGHT</span><span>DATABASE STAYS LOCAL · NO ROWS SENT</span></footer>
    </main>
  </div>
}

function makeId(){return typeof crypto!=='undefined'&&'randomUUID'in crypto?crypto.randomUUID():`${Date.now()}-${Math.random()}`}
function ChevronDownIcon({open}:{open:boolean}){return <ChevronLeft className={`database-chevron ${open?'open':''}`} size={14}/>}
