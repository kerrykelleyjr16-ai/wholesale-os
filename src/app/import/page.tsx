'use client'

import { useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import Papa from 'papaparse'
import { SUPPORTED_PLATFORMS, PLATFORM_MAPS } from '@/lib/importMaps'
import type { SupportedPlatform } from '@/lib/importMaps'
import { importProperties } from '@/lib/adapters/propertyList'
import type { Lead } from '@/lib/types'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Card from '@/components/ui/Card'

type Step = 1 | 2 | 3

// Only propstream has a live map; all others are stubs
const LIVE_PLATFORMS = new Set(['PropStream', 'BatchLeads', 'BatchDialer', 'REsimpli', 'County Records'])
function platformKey(p: SupportedPlatform): string {
  return p.toLowerCase().replace(/\s+/g, '_')
}

export default function ImportPage() {
  const router = useRouter()

  const [step, setStep] = useState<Step>(1)
  const [platform, setPlatform] = useState<SupportedPlatform>('PropStream')
  const [dragging, setDragging] = useState(false)
  const [fileName, setFileName] = useState('')
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([])
  const [mappedRows, setMappedRows] = useState<Partial<Lead>[]>([])
  const [unmappedCols, setUnmappedCols] = useState<string[]>([])
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<{ success: boolean; count?: number; error?: string } | null>(null)
  const [parseError, setParseError] = useState('')

  function handlePlatformSelect(p: SupportedPlatform) {
    setPlatform(p)
    setStep(2)
    setRawRows([])
    setMappedRows([])
    setUnmappedCols([])
    setParseError('')
    setImportResult(null)
    setFileName('')
  }

  async function processFile(file: File) {
    setParseError('')
    setFileName(file.name)

    if (!file.name.endsWith('.csv')) {
      setParseError('Only .csv files are supported. XLSX support coming soon.')
      return
    }

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const rows = results.data as Record<string, string>[]
        if (!rows.length) {
          setParseError('CSV appears empty.')
          return
        }
        setRawRows(rows)

        const pKey = platformKey(platform)
        const platformMap = PLATFORM_MAPS[pKey] ?? {}

        if (Object.keys(platformMap).length === 0) {
          // Custom or unsupported — show raw columns with no mapping
          const mapped = rows.map(row => {
            const obj: Partial<Lead> = {}
            // Try direct field name match for Custom
            for (const key of Object.keys(row)) {
              const k = key.toLowerCase().replace(/\s+/g, '_')
              ;(obj as Record<string, unknown>)[k] = row[key]
            }
            return obj
          })
          setMappedRows(mapped)
          setUnmappedCols(Object.keys(rows[0] ?? {}))
          setStep(3)
          return
        }

        const mapped = await importProperties(rows, platformMap)
        setMappedRows(mapped)

        // Compute unmapped columns: CSV headers that appear in no map value
        const mappedHeaders = new Set(Object.values(platformMap))
        const allHeaders = Object.keys(rows[0] ?? {})
        setUnmappedCols(allHeaders.filter(h => !mappedHeaders.has(h)))
        setStep(3)
      },
      error: (err: Error) => {
        setParseError(`Parse error: ${err.message}`)
      },
    })
  }

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) processFile(file)
  }, [platform]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) processFile(file)
  }

  async function handleImport() {
    if (!mappedRows.length) return
    setImporting(true)
    setImportResult(null)

    const NUMERIC_FIELDS = new Set(['beds', 'baths', 'sqft', 'year_built', 'lot_size'])

    function coerce(row: Partial<Lead>): Partial<Lead> {
      const out: Record<string, unknown> = { ...row }
      for (const field of NUMERIC_FIELDS) {
        const val = out[field]
        if (typeof val === 'string') {
          const n = parseFloat((val as string).replace(/,/g, ''))
          out[field] = isNaN(n) ? null : n
        }
      }
      return out as Partial<Lead>
    }

    try {
      const inserts = mappedRows.map(row => ({
        ...coerce(row),
        stage: 'New' as const,
        source: platform,
        motivation_signals: [],
      }))

      const res = await fetch('/api/import/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leads: inserts }),
      })

      const data = (await res.json()) as { imported: number; skipped: number; errors: string[] }

      if (!res.ok || data.errors?.length) {
        const errMsg = data.errors?.join('; ') ?? 'Import failed'
        setImportResult({ success: false, error: errMsg })
      } else {
        setImportResult({ success: true, count: data.imported })
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error'
      setImportResult({ success: false, error: msg })
    } finally {
      setImporting(false)
    }
  }

  function resetToStep1() {
    setStep(1)
    setRawRows([])
    setMappedRows([])
    setUnmappedCols([])
    setParseError('')
    setImportResult(null)
    setFileName('')
  }

  const previewRows = mappedRows.slice(0, 5)

  return (
    <div className="min-h-screen font-mono" style={{ background: '#0a0a0a', color: '#e5e5e5' }}>
      {/* Header */}
      <div className="px-8 py-5 border-b flex items-center justify-between" style={{ borderColor: '#333' }}>
        <div>
          <h1 className="text-lg font-semibold" style={{ color: '#7fff7b' }}>Import Leads</h1>
          <p className="text-xs mt-0.5" style={{ color: '#666' }}>CSV import from PropStream and other platforms</p>
        </div>
        <button
          onClick={() => router.push('/leads')}
          className="text-xs hover:opacity-80"
          style={{ color: '#666' }}
        >
          ← Back to Pipeline
        </button>
      </div>

      {/* Step progress */}
      <div className="px-8 py-4 flex items-center gap-2" style={{ borderBottom: '1px solid #1a1a1a' }}>
        {(['1', '2', '3'] as const).map((s, idx) => {
          const labels = ['Select Platform', 'Upload File', 'Preview & Import']
          const stepNum = idx + 1 as Step
          const isActive = step === stepNum
          const isDone = step > stepNum
          return (
            <div key={s} className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-5 h-5 rounded-full text-[10px] flex items-center justify-center font-bold"
                  style={{
                    background: isActive ? '#7fff7b' : isDone ? '#1a2e1a' : '#111',
                    color: isActive ? '#0a0a0a' : isDone ? '#7fff7b' : '#444',
                    border: isDone ? '1px solid #7fff7b44' : 'none',
                  }}
                >
                  {isDone ? '✓' : s}
                </span>
                <span className="text-xs" style={{ color: isActive ? '#e5e5e5' : '#555' }}>
                  {labels[idx]}
                </span>
              </div>
              {idx < 2 && <span className="text-xs" style={{ color: '#333' }}>›</span>}
            </div>
          )
        })}
      </div>

      <div className="px-8 py-6 max-w-3xl">
        {/* Step 1: Platform Selector */}
        {step === 1 && (
          <div>
            <p className="text-sm mb-4" style={{ color: '#aaa' }}>Select your data source</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {SUPPORTED_PLATFORMS.map(p => {
                const isLive = LIVE_PLATFORMS.has(p)
                return (
                  <button
                    key={p}
                    onClick={() => handlePlatformSelect(p)}
                    className="text-left rounded-lg px-4 py-4 transition-colors hover:opacity-90"
                    style={{
                      background: '#0f0f0f',
                      border: `1px solid ${platform === p ? '#7fff7b' : '#333'}`,
                    }}
                  >
                    <p className="text-sm font-medium" style={{ color: '#e5e5e5' }}>{p}</p>
                    <p className="text-[10px] mt-1" style={{ color: isLive ? '#7fff7b' : '#555' }}>
                      {isLive ? 'Column map live' : 'Coming soon'}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Step 2: File Drop Zone */}
        {step === 2 && (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <button
                onClick={resetToStep1}
                className="text-xs hover:opacity-80"
                style={{ color: '#666' }}
              >
                ← Change platform
              </button>
              <Badge label={platform} color="green" />
              {!LIVE_PLATFORMS.has(platform) && platform !== 'Custom' && (
                <span className="text-xs" style={{ color: '#ffff7b' }}>
                  Column map for {platform} coming soon — use Custom for manual mapping
                </span>
              )}
              {platform === 'Custom' && (
                <span className="text-xs" style={{ color: '#aaa' }}>
                  Manual mapping — upload file to see columns
                </span>
              )}
            </div>

            <div
              className="rounded-lg flex flex-col items-center justify-center cursor-pointer transition-colors"
              style={{
                background: dragging ? '#1a2e1a' : '#0f0f0f',
                border: `2px dashed ${dragging ? '#7fff7b' : '#333'}`,
                minHeight: 220,
                color: dragging ? '#7fff7b' : '#555',
              }}
              onDragOver={e => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => document.getElementById('csv-input')?.click()}
            >
              <div className="text-3xl mb-3" style={{ color: dragging ? '#7fff7b' : '#333' }}>↑</div>
              <p className="text-sm text-center px-6">
                {fileName
                  ? <span style={{ color: '#7fff7b' }}>{fileName}</span>
                  : <>Drop your <strong style={{ color: '#e5e5e5' }}>{platform}</strong> export here<br />
                    <span className="text-xs mt-1 block">or click to browse — .csv supported</span>
                  </>
                }
              </p>
              {!fileName && (
                <p className="text-[10px] mt-3" style={{ color: '#444' }}>
                  .xlsx support coming soon
                </p>
              )}
              <input
                id="csv-input"
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleFileInput}
              />
            </div>

            {parseError && (
              <p className="mt-3 text-xs" style={{ color: '#ff7b7b' }}>{parseError}</p>
            )}
          </div>
        )}

        {/* Step 3: Preview + Import */}
        {step === 3 && (
          <div>
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <button
                onClick={() => setStep(2)}
                className="text-xs hover:opacity-80"
                style={{ color: '#666' }}
              >
                ← Change file
              </button>
              <Badge label={platform} color="green" />
              <span className="text-xs" style={{ color: '#aaa' }}>
                {rawRows.length} row{rawRows.length !== 1 ? 's' : ''}
              </span>
              {unmappedCols.length > 0 && (
                <Badge label={`${unmappedCols.length} unmapped columns`} color="yellow" />
              )}
            </div>

            {/* Unmapped columns warning */}
            {unmappedCols.length > 0 && (
              <div
                className="rounded px-4 py-3 mb-4 text-xs"
                style={{ background: '#2e2e1a', border: '1px solid #ffff7b22', color: '#ffff7b' }}
              >
                <p className="font-semibold mb-1">Unmapped columns (will be ignored on import):</p>
                <p style={{ color: '#aaa' }}>{unmappedCols.slice(0, 20).join(', ')}{unmappedCols.length > 20 ? ` + ${unmappedCols.length - 20} more` : ''}</p>
              </div>
            )}

            {/* Preview table */}
            <Card className="overflow-x-auto mb-4">
              <p className="text-[10px] uppercase tracking-widest mb-3" style={{ color: '#555' }}>
                Preview — first {Math.min(5, previewRows.length)} rows
              </p>
              <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {(['address', 'city', 'zip', 'beds', 'owner_name'] as const).map(col => (
                      <th
                        key={col}
                        className="text-left py-1.5 px-2 text-[10px] uppercase tracking-widest"
                        style={{ color: '#555', borderBottom: '1px solid #222' }}
                      >
                        {col.replace(/_/g, ' ')}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #1a1a1a' }}>
                      {(['address', 'city', 'zip', 'beds', 'owner_name'] as const).map(col => (
                        <td
                          key={col}
                          className="py-1.5 px-2 truncate max-w-[140px]"
                          style={{ color: row[col] ? '#aaa' : '#333' }}
                        >
                          {(row[col] as string | undefined) ?? '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {rawRows.length > 5 && (
                <p className="mt-2 text-[10px]" style={{ color: '#444' }}>
                  + {rawRows.length - 5} more rows not shown
                </p>
              )}
            </Card>

            {/* Import result */}
            {importResult && (
              <div
                className="rounded px-4 py-3 mb-4 text-sm"
                style={{
                  background: importResult.success ? '#1a2e1a' : '#2e1a1a',
                  border: `1px solid ${importResult.success ? '#7fff7b33' : '#ff7b7b33'}`,
                  color: importResult.success ? '#7fff7b' : '#ff7b7b',
                }}
              >
                {importResult.success
                  ? `${importResult.count} lead${(importResult.count ?? 0) !== 1 ? 's' : ''} imported successfully`
                  : `Import failed: ${importResult.error}`
                }
              </div>
            )}

            {!importResult && (
              <div className="flex items-center gap-3">
                <Button onClick={handleImport} disabled={importing || !mappedRows.length}>
                  {importing ? 'Importing...' : `Import ${rawRows.length} Lead${rawRows.length !== 1 ? 's' : ''} →`}
                </Button>
                <span className="text-xs" style={{ color: '#555' }}>
                  Source will be set to &quot;{platform}&quot;, stage to &quot;New&quot;
                </span>
              </div>
            )}

            {importResult?.success && (
              <div className="flex items-center gap-3 mt-3">
                <Button onClick={() => router.push('/leads')} size="sm">
                  View Pipeline →
                </Button>
                <Button onClick={resetToStep1} size="sm" variant="ghost">
                  Import Another File
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
