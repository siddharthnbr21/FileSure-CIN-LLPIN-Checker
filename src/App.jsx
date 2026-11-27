
import { useState } from 'react'
import {
  ShieldCheck,
  Search,
  FileText,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw
} from 'lucide-react'

const stateCodes = {
  AN: 'Andaman and Nicobar Islands',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CH: 'Chandigarh',
  CG: 'Chhattisgarh',
  DD: 'Daman and Diu',
  DL: 'Delhi',
  DN: 'Dadra and Nagar Haveli',
  GA: 'Goa',
  GJ: 'Gujarat',
  HP: 'Himachal Pradesh',
  HR: 'Haryana',
  JH: 'Jharkhand',
  JK: 'Jammu and Kashmir',
  KA: 'Karnataka',
  KL: 'Kerala',
  LA: 'Ladakh',
  LD: 'Lakshadweep',
  MH: 'Maharashtra',
  ML: 'Meghalaya',
  MN: 'Manipur',
  MP: 'Madhya Pradesh',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OD: 'Odisha',
  PB: 'Punjab',
  PY: 'Puducherry',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TN: 'Tamil Nadu',
  TR: 'Tripura',
  TS: 'Telangana',
  UK: 'Uttarakhand',
  UP: 'Uttar Pradesh',
  WB: 'West Bengal'
}

const companyTypes = {
  PLC: 'Public Limited Company',
  PTC: 'Private Limited Company',
  OPC: 'One Person Company',
  GOI: 'Union Government Company',
  SGC: 'State Government Company',
  NPL: 'Section 8 Non-Profit Company',
  FLC: 'Public Limited Foreign Company',
  FTC: 'Private Limited Foreign Company',
  GAP: 'General Association Public',
  GAT: 'General Association Private',
  ULL: 'Unlimited Liability Public Company',
  ULT: 'Unlimited Liability Private Company'
}

const knownTypes = Object.keys(companyTypes)

function validateIdentifier(raw) {
  const value = raw.trim().toUpperCase()

  const invalid = (message, kind = 'Unknown') => ({
    value,
    valid: false,
    kind,
    message
  })

  if (!value) return null

  // LLPIN validation
  const normalizedLLP = value.replace(/-/g, '')

  if (/^[A-Z]{3}\d{4}$/.test(normalizedLLP)) {
    return {
      value,
      valid: true,
      kind: 'LLP',
      message: 'Valid LLPIN structure',
      details: [
        ['Entity type', 'Limited Liability Partnership'],
        ['LLPIN', normalizedLLP]
      ]
    }
  }

  if (value.includes('-') && !/^[A-Z]{3}-\d{4}$/.test(value)) {
    return invalid(
      'Incorrect LLPIN separator or character placement.',
      'LLP'
    )
  }

  // CIN validation
  if (value.length !== 21) {
    return invalid(
      `Incorrect length: expected 21 characters, received ${value.length}.`,
      'Company'
    )
  }

  // Position 1: Listing status
  if (!/^[LU]$/.test(value[0])) {
    return invalid(
      'Position 1: must be L (listed) or U (unlisted).',
      'Company'
    )
  }

  // Positions 2-6: Industry code
  if (!/^\d{5}$/.test(value.slice(1, 6))) {
    return invalid(
      'Positions 2-6: industry code must contain five digits.',
      'Company'
    )
  }

  // Positions 7-8: State
  const state = value.slice(6, 8)

  if (!stateCodes[state]) {
    return invalid(
      `Positions 7-8: unrecognised state code "${state}".`,
      'Company'
    )
  }

  // Positions 9-12: Incorporation year
  const year = Number(value.slice(8, 12))

  if (
    year < 1857 ||
    year > new Date().getFullYear()
  ) {
    return invalid(
      `Positions 9-12: invalid incorporation year "${value.slice(8, 12)}".`,
      'Company'
    )
  }

  // Positions 13-15: Company classification
  const type = value.slice(12, 15)

  if (!knownTypes.includes(type)) {
    return invalid(
      `Positions 13-15: unrecognised company type code "${type}".`,
      'Company'
    )
  }

  // Positions 16-21: Registration number
  if (!/^\d{6}$/.test(value.slice(15, 21))) {
    return invalid(
      'Positions 16-21: registration number must contain six digits.',
      'Company'
    )
  }

  return {
    value,
    valid: true,
    kind: 'Company',
    message: 'Valid CIN structure',
    details: [
      ['Entity type', 'Company'],
      ['Listing status', value[0] === 'L' ? 'Listed' : 'Unlisted'],
      ['State', stateCodes[state]],
      ['Incorporation year', year],
      ['Company type', companyTypes[type]],
      ['Industry code', value.slice(1, 6)],
      ['Registration number', value.slice(15, 21)]
    ]
  }
}

export default function App() {
  const [input, setInput] = useState('')
  const [results, setResults] = useState(null)

  // Process identifiers
  const runValidation = () => {
    const lines = input
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean)

    if (lines.length === 0) {
      alert('Please enter at least one CIN or LLPIN.')
      return
    }

    if (lines.length > 500) {
      alert('Maximum limit is 500 identifiers.')
      return
    }

    const seen = new Set()

    const checkedResults = lines.map(line => {
      const result = validateIdentifier(line)

      if (!result) return null

      const key = result.value
      const duplicate = seen.has(key)

      seen.add(key)

      return {
        ...result,
        duplicate
      }
    }).filter(Boolean)

    setResults(checkedResults)
  }

  // Reset application
  const reset = () => {
    setInput('')
    setResults(null)
  }

// Export validation results to CSV
const exportCSV = () => {
  if (!results || results.length === 0) return

  const headers = [
    'Identifier',
    'Entity Type',
    'Validation Status',
    'Duplicate',
    'Listing Status',
    'Registered State',
    'Incorporation Year',
    'Company Type',
    'Industry Code',
    'Registration Number',
    'Error Message'
  ]

  const escapeCSV = (value) => {
    let text = String(value ?? '')

    // Prevent spreadsheet formula execution
    if (/^[=+\-@\t\r]/.test(text)) {
      text = "'" + text
    }

    return `"${text.replace(/"/g, '""')}"`
  }

  const rows = results.map(result => {
    const details = Object.fromEntries(result.details || [])

    return [
      result.value,
      result.kind,
      result.valid ? 'Valid' : 'Invalid',
      result.duplicate ? 'Yes' : 'No',
      details['Listing status'] || '',
      details['State'] || '',
      details['Incorporation year'] || '',
      details['Company type'] || '',
      details['Industry code'] || '',
      details['Registration number'] || '',
      result.message || ''
    ]
  })

  const csvContent = [
    headers,
    ...rows
  ].map(row => row.map(escapeCSV).join(',')).join('\r\n')

  const blob = new Blob(
    ['\uFEFF' + csvContent],
    { type: 'text/csv;charset=utf-8;' }
  )

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = 'FileSure_Validation_Results.csv'

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  URL.revokeObjectURL(url)
}

  const validCount =
    results?.filter(r => r.valid).length || 0

  const invalidCount =
    results?.filter(r => !r.valid).length || 0

  const duplicateCount =
    results?.filter(r => r.duplicate).length || 0

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">

      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-5 py-4 flex items-center justify-between">

          <div className="flex items-center gap-3">
            <div className="bg-blue-700 text-white p-2 rounded-xl">
              <ShieldCheck size={25} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight">
                FileSure
              </h1>
              <p className="text-xs text-slate-500">
                Indian Company Intelligence
              </p>
            </div>
          </div>

          <span className="text-sm font-medium text-slate-500">
            CIN / LLPIN Checker
          </span>

        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 py-12">

        {/* Hero section */}
        <div className="text-center mb-10">

          <span className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 rounded-full px-4 py-2 text-xs font-semibold mb-5">
            <ShieldCheck size={15} />
            INDIAN CORPORATE IDENTIFIER VALIDATOR
          </span>

          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 mb-4">
            Verify company identifiers.

            <span className="block text-blue-700">
              Understand what they mean.
            </span>
          </h2>

          <p className="text-slate-500 max-w-2xl mx-auto leading-relaxed">
            Validate CINs and LLPINs in seconds.
            Decode registration details, incorporation
            year, state and company classification.
          </p>

        </div>

        {/* Input section */}
        <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 md:p-8">

          <div className="flex items-center gap-3 mb-5">

            <div className="bg-slate-100 p-2 rounded-lg">
              <FileText size={20} className="text-blue-700" />
            </div>

            <div>
              <h3 className="font-bold text-lg">
                Enter identifiers
              </h3>

              <p className="text-sm text-slate-500">
                One CIN or LLPIN per line · Maximum 500 entries
              </p>
            </div>

          </div>

          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={'L17110MH1973PLC019786\nAAA-1234'}
            rows={7}
            className="w-full border border-slate-300 rounded-xl p-4 font-mono text-sm resize-y focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />

          <div className="flex flex-wrap justify-between items-center gap-3 mt-3">

            <span className="text-xs text-slate-400">
              {input.split(/\r?\n/).filter(x => x.trim()).length} entries
            </span>

            <button
              onClick={reset}
              className="text-sm text-slate-500 hover:text-slate-900 flex items-center gap-2"
            >
              <RotateCcw size={15} />
              Clear
            </button>

          </div>

          <button
            onClick={runValidation}
            className="mt-6 w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-xl py-4 flex justify-center items-center gap-2 transition"
          >
            <Search size={19} />
            Validate identifiers
            <ArrowRight size={18} />
          </button>

        </section>

        {/* Results section */}
        {results && (

          <section className="mt-10">

            <div className="flex flex-wrap justify-between items-center gap-4 mb-5">

              <div>
                <h3 className="text-xl font-bold">
                  Validation results
                </h3>

                <p className="text-sm text-slate-500">
                  Structural validation only; MCA existence is not verified.
                </p>
              </div>

              
<div className="flex items-center gap-3">
  <button
    onClick={exportCSV}
    className="text-sm bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2 rounded-lg"
  >
    Download CSV
  </button>

  <button
    onClick={reset}
    className="text-sm text-blue-700 font-semibold"
  >
    New check
  </button>
</div>


            </div>

            {/* Summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">

              <Summary label="Total" count={results.length} />

              <Summary label="Valid" count={validCount} />

              <Summary label="Invalid" count={invalidCount} />

              <Summary label="Duplicates" count={duplicateCount} />

            </div>

            {/* Individual results */}
            <div className="space-y-4">

              {results.map((result, index) => (

                <article
                  key={index}
                  className="bg-white border border-slate-200 rounded-xl p-5"
                >

                  <div className="flex items-start justify-between gap-3 mb-4">

                    <div className="min-w-0">

                      <p className="font-mono font-semibold break-all">
                        {result.value}
                      </p>

                      <p className="text-sm text-slate-500 mt-1">
                        {result.kind}
                      </p>

                    </div>

                    <span
                      className={`shrink-0 text-xs font-semibold px-3 py-2 rounded-full flex items-center gap-1 ${
                        result.valid
                          ? 'bg-green-50 text-green-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >

                      {result.valid
                        ? <CheckCircle2 size={14} />
                        : <XCircle size={14} />
                      }

                      {result.valid ? 'Valid format' : 'Invalid'}

                    </span>

                  </div>

                  {/* Duplicate warning */}
                  {result.duplicate && (

                    <p className="text-sm text-amber-700 bg-amber-50 rounded-lg p-3 mb-3">
                      Duplicate entry: this identifier has already appeared in the input.
                    </p>

                  )}

                  {/* Valid details or error message */}
                  {result.valid ? (

                    <div className="grid sm:grid-cols-2 gap-3">

                      {result.details.map(([label, value]) => (

                        <div
                          key={label}
                          className="bg-slate-50 rounded-lg p-3"
                        >

                          <p className="text-xs text-slate-500 mb-1">
                            {label}
                          </p>

                          <p className="text-sm font-semibold">
                            {value}
                          </p>

                        </div>

                      ))}

                    </div>

                  ) : (

                    <p className="text-sm text-red-700 bg-red-50 rounded-lg p-3">
                      {result.message}
                    </p>

                  )}

                </article>

              ))}

            </div>

          </section>

        )}

        {/* Footer */}
        <footer className="text-center text-xs text-slate-400 mt-12">
          FileSure · Corporate Identifier Validation Tool
        </footer>

      </main>

    </div>
  )
}

// Summary component
function Summary({ label, count }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 text-center">

      <p className="text-2xl font-bold text-slate-900">
        {count}
      </p>

      <p className="text-xs text-slate-500 mt-1">
        {label}
      </p>

    </div>
  )
}
