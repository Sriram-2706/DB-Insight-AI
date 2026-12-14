import { ArrowRight, Clock3, Database, Table2 } from 'lucide-react'
import type { Schema } from '../db'
import type { WorkspaceContext } from '../appTypes'

export default function OverviewPage({workspace,schema}:{workspace:WorkspaceContext,schema:Schema}) {
  const tables=schema.filter(item=>item.type==='table').length
  const rows=schema.reduce((total,item)=>total+(item.count??0),0)
  const columns=schema.reduce((total,item)=>total+item.columns.length,0)
  return <section className="page">
    <div className="page-heading"><div><div className="overline">DATABASE OVERVIEW</div><h1>Overview</h1><p>{workspace.databaseName} <span className="muted-separator">/</span> {workspace.sample?'Sample database':'Local SQLite file'}</p></div><button className="button primary" onClick={()=>workspace.onNavigate('/query')}>Open query workspace <ArrowRight size={15}/></button></div>
    <div className="stat-grid"><Stat label="Tables" value={tables.toLocaleString()} icon={<Table2/>}/><Stat label="Records" value={rows.toLocaleString()} icon={<Database/>}/><Stat label="Columns" value={columns.toLocaleString()} icon={<span className="text-icon">Aa</span>}/></div>
    <div className="overview-grid">
      <section className="surface"><div className="section-title"><div><h2>Tables</h2><p>Objects available in this database</p></div><button className="text-button" onClick={()=>workspace.onNavigate('/data')}>Explore data <ArrowRight size={14}/></button></div>
        <div className="compact-list">{schema.slice(0,8).map(table=><button key={table.name} className="compact-row" onClick={()=>workspace.onNavigate('/data')}><Table2 size={15}/><span>{table.name}</span><small>{table.count===null?'View':`${table.count.toLocaleString()} rows`}</small><ArrowRight size={14}/></button>)}{schema.length===0&&<div className="empty-state">Open a SQLite file to inspect its tables.</div>}</div>
      </section>
      <section className="surface"><div className="section-title"><div><h2>Recent activity</h2><p>Your latest questions in this session</p></div><Clock3 size={16} className="muted-icon"/></div>
        <div className="activity-list">{workspace.history.slice(0,5).map(item=><button className="activity-row" key={item.id} onClick={()=>workspace.onRevisit(item)}><span className="activity-time">{timeAgo(item.createdAt)}</span><b>{item.question}</b><small>{item.answer.title} · {item.result.rows.length} rows</small></button>)}{workspace.history.length===0&&<div className="empty-state">Completed queries will appear here.</div>}</div>
      </section>
    </div>
  </section>
}

function Stat({label,value,icon}:{label:string,value:string,icon:React.ReactNode}){return <div className="stat-card"><div className="stat-label-row"><span>{label}</span>{icon}</div><strong>{value}</strong></div>}
function timeAgo(value:number){const minutes=Math.max(0,Math.floor((Date.now()-value)/60000));if(minutes<1)return 'Just now';if(minutes<60)return `${minutes}m ago`;const hours=Math.floor(minutes/60);if(hours<24)return `${hours}h ago`;return new Date(value).toLocaleDateString()}
