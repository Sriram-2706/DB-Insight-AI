import { useEffect, useMemo, useState } from 'react'
import { Download, KeyRound, Link2, Table2 } from 'lucide-react'
import type { Database } from 'sql.js'
import { readTablePage, type PageSize, type QueryData, type Schema, type TableInfo } from '../db'
import { DataGrid, exportCsv, type SortState } from '../components/DataGrid'
import type { WorkspaceContext } from '../appTypes'

export default function DataExplorerPage({workspace,schema,selectedTable,onSelectTable}:{workspace:WorkspaceContext,schema:Schema,selectedTable:string,onSelectTable:(name:string)=>void}) {
  const selected=useMemo(()=>schema.find(table=>table.name===selectedTable)??schema[0],[schema,selectedTable])
  const [page,setPage]=useState(1)
  const [pageSize,setPageSize]=useState<PageSize>(25)
  const [sort,setSort]=useState<SortState>(null)
  const [data,setData]=useState<QueryData>({columns:[],rows:[]})
  const [total,setTotal]=useState(0)
  const [previewError,setPreviewError]=useState('')
  const profile=useMemo(()=>{
    if(!workspace.db||!selected)return []
    const quotedTable=`"${selected.name.replaceAll('"','""')}"`
    const fields=selected.columns.flatMap((column,index)=>{
      const quoted=`"${column.name.replaceAll('"','""')}"`
      const numeric=/int|real|num|dec|float|double/i.test(column.type)
      const checks:{key:string,label:string,kind:'nulls'|'average'|'minimum'|'maximum'}[]=[]
      if(!column.notnull&&!column.pk)checks.push({key:`nulls_${index}`,label:column.name,kind:'nulls'})
      if(numeric)checks.push({key:`average_${index}`,label:column.name,kind:'average'},{key:`minimum_${index}`,label:column.name,kind:'minimum'},{key:`maximum_${index}`,label:column.name,kind:'maximum'})
      return checks.map(check=>({sql:`${check.kind==='nulls'?`COUNT(*) - COUNT(${quoted})`:check.kind==='average'?`AVG(${quoted})`:check.kind==='minimum'?`MIN(${quoted})`:`MAX(${quoted})`} AS "${check.key}"`,...check}))
    })
    if(!fields.length)return []
    try{
      const aliases=fields.map(field=>field.sql).join(', ')
      const values=workspace.db.exec(`SELECT ${aliases} FROM ${quotedTable}`)[0]?.values[0]??[]
      return fields.map((field,index)=>({...field,value:values[index]}))
    }catch{return []}
  },[workspace.db,selected])

  useEffect(()=>{setPage(1);setSort(null)},[selected?.name])
  useEffect(()=>{
    if(!workspace.db||!selected){setData({columns:[],rows:[]});setTotal(0);return}
    try{
      const result=readTablePage(workspace.db,selected,pageSize,page,sort?.column,sort?.direction)
      setData(result.data);setTotal(result.totalRows);setPreviewError('')
    }catch(e){setPreviewError(e instanceof Error?e.message:'Could not read this table.');setData({columns:[],rows:[]});setTotal(0)}
  },[workspace.db,selected,page,pageSize,sort])

  const sortBy=(column:string)=>{setPage(1);setSort(current=>current?.column===column?{column,direction:current.direction==='asc'?'desc':'asc'}:{column,direction:'asc'})}
  return <section className="page">
    <div className="page-heading"><div><div className="overline">DATABASE STRUCTURE</div><h1>Data Explorer</h1><p>Inspect schema, relationships, and table rows.</p></div><div className="heading-actions"><label className="select-wrap">Table<select value={selected?.name??''} onChange={e=>onSelectTable(e.target.value)}>{schema.map(table=><option key={table.name} value={table.name}>{table.name} · {table.type}</option>)}</select></label><button className="button secondary" onClick={()=>selected&&exportCsv(`${safeFile(selected.name)}-page-${page}.csv`,data.columns,data.rows)} disabled={!data.rows.length}><Download size={15}/> Export page</button></div></div>
    {!selected?<div className="surface empty-state large-empty">No tables are available. Open a SQLite database to begin.</div>:<>
      <div className="schema-summary surface"><div className="schema-summary-title"><span className="table-mark"><Table2 size={17}/></span><div><h2>{selected.name}</h2><p>{selected.type} <span className="muted-separator">·</span> {selected.count===null?`${total.toLocaleString()} rows`:`${selected.count.toLocaleString()} rows`}</p></div></div><div className="schema-tags"><span>{selected.columns.length} fields</span><span>{selected.relations.length} foreign keys</span></div></div>
      <div className="explorer-layout"><section className="surface fields-panel"><div className="section-title"><div><h2>Columns</h2><p>Names, types and key constraints</p></div></div><div className="field-list">{selected.columns.map(column=><div className="field-row" key={column.name}><div className="field-identity">{column.pk?<KeyRound size={13}/>:selected.relations.some(relation=>relation.from===column.name)?<Link2 size={13}/>:<span/>}<b>{column.name}</b></div><code>{column.type||'—'}</code><span className="field-extra">{column.pk?'PRIMARY KEY':selected.relations.some(relation=>relation.from===column.name)?'FOREIGN KEY':column.notnull?'NOT NULL':'NULLABLE'}</span></div>)}</div>
        {selected.relations.length>0&&<div className="relation-list"><div className="field-extra relation-label">RELATIONSHIPS</div>{selected.relations.map((relation,index)=><div key={`${relation.from}-${index}`} className="relation-item"><Link2 size={13}/>{relation.from} <span>→</span> {relation.toTable}.{relation.to}</div>)}</div>}
        {profile.length>0&&<div className="profile-block"><div className="field-extra relation-label">FIELD PROFILE · NULL COUNTS AND NUMERIC RANGE</div><div className="profile-rows">{profile.map(item=><div key={item.key}><span>{item.label}</span><small>{item.kind==='nulls'?'NULLS':item.kind==='average'?'AVG':item.kind==='minimum'?'MIN':'MAX'}</small><b>{typeof item.value==='number'?new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(item.value):item.value===null?'—':String(item.value)}</b></div>)}</div></div>}
      </section><section className="surface preview-panel"><div className="section-title"><div><h2>Data preview</h2><p>Rows {total?`${(page-1)*pageSize+1}–${Math.min(total,page*pageSize)} of ${total.toLocaleString()}`:'0'}</p></div></div>{previewError&&<div className="inline-error">{previewError}</div>}<DataGrid columns={data.columns} rows={data.rows} page={page} pageSize={pageSize} totalRows={total} onPage={setPage} onPageSize={size=>{setPageSize(size);setPage(1)}} sort={sort} onSort={sortBy} emptyMessage="This table has no rows."/></section></div>
    </>}
  </section>
}

function safeFile(name:string){return name.replace(/[^a-z0-9_-]+/gi,'_').slice(0,70)}
