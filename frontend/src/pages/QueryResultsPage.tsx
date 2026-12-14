import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownToLine, ArrowRight, Code2, Table2 } from 'lucide-react'
import type { PageSize } from '../db'
import { DataGrid, exportCsv, type SortState } from '../components/DataGrid'
import type { WorkspaceContext } from '../appTypes'

const chartColors=['#c8f36a','#8fb99a','#d2bc7b','#91a8bd','#c39cae','#87afa6']
export default function QueryResultsPage({workspace}:{workspace:WorkspaceContext}) {
  const [page,setPage]=useState(1),[pageSize,setPageSize]=useState<PageSize>(25),[sort,setSort]=useState<SortState>(null),[sqlOpen,setSqlOpen]=useState(true)
  const answer=workspace.answer,result=workspace.result
  useEffect(()=>{setPage(1);setSort(null)},[answer?.sql,result])
  const sortedRows=useMemo(()=>{
    if(!result)return []
    if(!sort)return result.rows
    return [...result.rows].sort((a,b)=>{
      const av=a[sort.column],bv=b[sort.column]
      if(av===null||av===undefined)return 1
      if(bv===null||bv===undefined)return -1
      const comparison=typeof av==='number'&&typeof bv==='number'?av-bv:String(av).localeCompare(String(bv),undefined,{numeric:true,sensitivity:'base'})
      return sort.direction==='asc'?comparison:-comparison
    })
  },[result,sort])
  const pageRows=sortedRows.slice((page-1)*pageSize,page*pageSize)
  if(!answer||!result)return <section className="page"><div className="page-heading"><div><div className="overline">OUTPUT</div><h1>Query Results</h1><p>Generated explanations, SQL, data and visualisations.</p></div></div><div className="surface empty-state large-empty">No query results yet. <button className="text-button" onClick={()=>workspace.onNavigate('/query')}>Open Query Workspace <ArrowRight size={14}/></button></div></section>
  const chartable=answer.kind!=='table'&&result.rows.length>1&&result.columns.length>=2
  return <section className="page">
    <div className="page-heading"><div><div className="overline">OUTPUT · {workspace.databaseName}</div><h1>Query Results</h1><p>{answer.title} <span className="muted-separator">·</span> {result.rows.length.toLocaleString()} rows available</p></div><button className="button secondary" onClick={()=>exportCsv(`${filename(answer.title)}.csv`,result.columns,result.rows)} disabled={!result.rows.length}><ArrowDownToLine size={15}/> Export CSV</button></div>
    <section className="surface explanation"><div className="explanation-icon"><Table2 size={17}/></div><div><div className="overline">EXPLANATION</div><p>{answer.explanation}{result.rows.length===0?' The query returned no matching rows.':''}</p></div></section>
    {chartable&&<section className="surface chart-panel"><div className="section-title"><div><h2>{answer.title}</h2><p>{answer.kind==='line'?'Trend':'Comparison'} · based on query output</p></div></div><ResponsiveContainer width="100%" height={260}>{answer.kind==='line'?<LineChart data={result.rows} margin={{top:8,right:18,bottom:4,left:2}}><CartesianGrid stroke="#27312a" vertical={false}/><XAxis dataKey={result.columns[0]} tick={{fill:'#89948b',fontSize:11}} axisLine={false} tickLine={false}/><YAxis tick={{fill:'#89948b',fontSize:11}} axisLine={false} tickLine={false} width={60}/><Tooltip contentStyle={{background:'#171d19',border:'1px solid #354139',borderRadius:4,color:'#ecf0e8'}}/><Line type="monotone" dataKey={result.columns[1]} stroke="#c8f36a" strokeWidth={2} dot={{r:3,fill:'#c8f36a',stroke:'#171d19',strokeWidth:2}} activeDot={{r:5}}/></LineChart>:<BarChart data={result.rows} margin={{top:8,right:16,bottom:4,left:2}}><CartesianGrid stroke="#27312a" vertical={false}/><XAxis dataKey={result.columns[0]} tick={{fill:'#89948b',fontSize:11}} axisLine={false} tickLine={false}/><YAxis tick={{fill:'#89948b',fontSize:11}} axisLine={false} tickLine={false} width={60}/><Tooltip contentStyle={{background:'#171d19',border:'1px solid #354139',borderRadius:4,color:'#ecf0e8'}}/><Bar dataKey={result.columns[1]} radius={[3,3,0,0]}>{result.rows.map((_,index)=><Cell key={index} fill={chartColors[index%chartColors.length]}/>)}</Bar></BarChart>}</ResponsiveContainer></section>}
    <section className="surface result-table-panel"><div className="section-title"><div><h2>Rows</h2><p>Sort by a column header. Page size is adjustable.</p></div><span className="result-count">{result.rows.length} rows · capped at 200</span></div><DataGrid columns={result.columns} rows={pageRows} page={page} pageSize={pageSize} totalRows={sortedRows.length} onPage={setPage} onPageSize={size=>{setPageSize(size);setPage(1)}} sort={sort} onSort={column=>{setPage(1);setSort(current=>current?.column===column?{column,direction:current.direction==='asc'?'desc':'asc'}:{column,direction:'asc'})}} emptyMessage="No rows matched this query."/></section>
    <section className="surface sql-panel"><button className="sql-heading" onClick={()=>setSqlOpen(open=>!open)}><span><Code2 size={15}/> Generated SQL</span><small>{sqlOpen?'Hide':'Show'}</small></button>{sqlOpen&&<pre>{answer.sql||'No SQL generated for this request.'}</pre>}</section>
    <div className="result-meta"><span>{workspace.mode==='gemini'?'Gemini':'Local Ollama'} · {answer.title}</span><button className="text-button" onClick={()=>workspace.onNavigate('/query')}>Ask another question <ArrowRight size={14}/></button></div>
  </section>
}
function filename(value:string){return value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'query-results'}
