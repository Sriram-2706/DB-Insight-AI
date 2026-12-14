import { ChevronLeft, ChevronRight, Download, ArrowDown, ArrowUp } from 'lucide-react'
import type { PageSize } from '../db'

export type SortState = { column: string; direction: 'asc' | 'desc' } | null

export function DataGrid({
  columns, rows, page, pageSize, totalRows, onPage, onPageSize, sort, onSort, emptyMessage = 'No rows to display.',
}: {
  columns: string[]
  rows: Record<string, unknown>[]
  page: number
  pageSize: PageSize
  totalRows: number
  onPage: (page: number) => void
  onPageSize: (size: PageSize) => void
  sort?: SortState
  onSort?: (column: string) => void
  emptyMessage?: string
}) {
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize))
  const start = totalRows === 0 ? 0 : (page - 1) * pageSize + 1
  const end = totalRows === 0 ? 0 : Math.min(totalRows, start + rows.length - 1)
  return <>
    <div className="grid-scroll">
      {columns.length ? <table className="data-grid"><thead><tr>{columns.map(column => <th key={column}>
        {onSort ? <button className="sort-button" onClick={() => onSort(column)}>{column}{sort?.column === column && (sort.direction === 'asc' ? <ArrowUp size={12}/> : <ArrowDown size={12}/>)}</button> : column}
      </th>)}</tr></thead>
      <tbody>{rows.length?rows.map((row, index) => <tr key={index}>{columns.map(column => <td key={column} title={cellText(row[column])}>{cellText(row[column])}</td>)}</tr>):<tr><td colSpan={columns.length} className="grid-empty">{emptyMessage}</td></tr>}</tbody></table>
        : <div className="grid-empty">{emptyMessage}</div>}
    </div>
    <div className="pagination">
      <span className="pagination-range">{start}–{end} <i>of</i> {totalRows.toLocaleString()}</span>
      <label className="page-size">Rows<select value={pageSize} onChange={event => onPageSize(Number(event.target.value) as PageSize)}>{[10,25,50,100].map(size=><option key={size} value={size}>{size}</option>)}</select></label>
      <div className="page-buttons"><button aria-label="Previous page" disabled={page<=1} onClick={()=>onPage(page-1)}><ChevronLeft size={15}/></button><span>{page} <i>/</i> {pageCount}</span><button aria-label="Next page" disabled={page>=pageCount} onClick={()=>onPage(page+1)}><ChevronRight size={15}/></button></div>
    </div>
  </>
}

export function exportCsv(filename: string, columns: string[], rows: Record<string, unknown>[]) {
  const quote = (value: unknown) => `"${cellText(value).replaceAll('"','""')}"`
  const content = [columns.map(quote).join(','), ...rows.map(row => columns.map(column => quote(row[column])).join(','))].join('\r\n')
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob); link.download = filename; link.click()
  URL.revokeObjectURL(link.href)
}

function cellText(value: unknown): string {
  if (value === null || value === undefined) return 'NULL'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}
