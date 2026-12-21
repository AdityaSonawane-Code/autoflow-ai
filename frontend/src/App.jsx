
import { useState, useEffect } from 'react'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts'
import {
  LayoutDashboard, Workflow, Inbox, History, Settings,
  Plus, Zap, CheckCircle2, Clock, AlertCircle,
  ArrowUpRight, FileText, Activity, Menu, X,
  Sparkles, ChevronRight, Send, Copy, Loader2,
  MessageSquare, RotateCcw, Bot, Upload
} from 'lucide-react'
import { Analytics } from '@vercel/analytics/react'

const menuItems = [
  { name: 'Overview', icon: LayoutDashboard },
  { name: 'Workflows', icon: Workflow },
  { name: 'Approvals', icon: Inbox },
  { name: 'Execution History', icon: History },
  { name: 'Settings', icon: Settings },
]

const API_URL = 'https://autoflow-ai-backend-airr.onrender.com'

export default function App() {
  const [active, setActive] = useState('Overview')
const [workflowStatus, setWorkflowStatus] = useState({
  analyzer: true,
  documents: true,
  bulk: true
})

const [workflowSettingsLoading, setWorkflowSettingsLoading] = useState(true)
useEffect(() => {
  fetchAnalytics()
  fetchWorkflowSettings()
}, [])
  const [mobileMenu, setMobileMenu] = useState(false)
  const [message, setMessage] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const [stats, setStats] = useState({
    total: 0,
    successful: 0,
    failed: 0
  })

const [uploadedFile, setUploadedFile] = useState(null)
const [uploadData, setUploadData] = useState(null)
const [uploadLoading, setUploadLoading] = useState(false)
const [uploadError, setUploadError] = useState('')

const [batchData, setBatchData] = useState(null)
const [batchLoading, setBatchLoading] = useState(false)
const [batchError, setBatchError] = useState('')

const [approvals, setApprovals] = useState([])
const [executions, setExecutions] = useState([])

const [executionSearch, setExecutionSearch] = useState('')
const [executionStatusFilter, setExecutionStatusFilter] = useState('All')
const [executionPriorityFilter, setExecutionPriorityFilter] = useState('All')

const [analytics, setAnalytics] = useState(null)
const [analyticsLoading, setAnalyticsLoading] = useState(false)
const [analyticsError, setAnalyticsError] = useState('')

const [executionLoading, setExecutionLoading] = useState(false)
const [executionError, setExecutionError] = useState('')
const priorityChartData = [
  {
    name: 'High',
    value: analytics?.priority_distribution?.High ?? 0
  },
  {
    name: 'Medium',
    value: analytics?.priority_distribution?.Medium ?? 0
  },
  {
    name: 'Low',
    value: analytics?.priority_distribution?.Low ?? 0
  }
]
const categoryChartData = Object.entries(
  analytics?.category_distribution || {}
).map(([name, value]) => ({
  name,
  value
}))
const sentimentChartData = Object.entries(
  analytics?.sentiment_distribution || {}
).map(([name, value]) => ({
  name,
  value
}))
const pendingApprovalCount =
  analytics?.status_distribution?.['Pending Approval'] ??
  approvals.filter((item) => item.status === 'Pending').length
const [approvalLoading, setApprovalLoading] = useState(false)
const [approvalError, setApprovalError] = useState('')
const [approvalActionLoading, setApprovalActionLoading] = useState(null)

  async function analyzeMessage(e) {
    e.preventDefault()

    if (message.trim().length < 3) {
      setError('Please enter a customer message.')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const response = await fetch(`${API_URL}/api/route`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'AI classification failed.')
      }

      setResult(data.classification)
      setStats(previous => ({
        total: previous.total + 1,
        successful: previous.successful + 1,
        failed: previous.failed
      }))

    } catch (err) {
      setError(
        err.message.includes('fetch')
          ? 'Cannot connect to backend. Make sure FastAPI is running on port 8000.'
          : err.message
      )

      setStats(previous => ({
        ...previous,
        total: previous.total + 1,
        failed: previous.failed + 1
      }))
    } finally {
      setLoading(false)
    }
  }

async function handleFileUpload(file) {
  if (!file) return

  const allowed = ['pdf', 'txt', 'csv', 'xlsx']
  const extension = file.name.split('.').pop().toLowerCase()

  if (!allowed.includes(extension)) {
    setUploadError('Please upload PDF, TXT, CSV or XLSX.')
    return
  }

  if (file.size > 10 * 1024 * 1024) {
    setUploadError('File size must be 10 MB or less.')
    return
  }

  setUploadedFile(file)
  setUploadData(null)
  setUploadError('')
  setUploadLoading(true)

  const formData = new FormData()
  formData.append('file', file)

  try {
    const response = await fetch(`${API_URL}/api/upload`, {
      method: 'POST',
      body: formData
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Upload failed.')
    }

    setUploadData(data)

  } catch (error) {
    setUploadError(error.message)
  } finally {
    setUploadLoading(false)
  }
}

async function handleBatchUpload(file) {
  if (!file) return

  const extension = file.name.split('.').pop().toLowerCase()

  if (!['csv', 'xlsx'].includes(extension)) {
    setBatchError('Please upload a CSV or XLSX spreadsheet.')
    return
  }

  if (file.size > 10 * 1024 * 1024) {
    setBatchError('Maximum file size is 10 MB.')
    return
  }

  setBatchLoading(true)
  setBatchError('')
  setBatchData(null)

  const formData = new FormData()
  formData.append('file', file)

  try {
    const response = await fetch(`${API_URL}/api/batch-classify`, {
      method: 'POST',
      body: formData
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Batch processing failed.')
    }

    setBatchData(data)

  } catch (error) {
    setBatchError(error.message)
  } finally {
    setBatchLoading(false)
  }
}

async function fetchApprovals() {
  setApprovalLoading(true)
  setApprovalError('')

  try {
    const response = await fetch(`${API_URL}/api/approvals`)
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Could not load approvals.')
    }

    setApprovals(data.approvals || [])
  } catch (error) {
    setApprovalError(error.message)
  } finally {
    setApprovalLoading(false)
  }
}

async function fetchExecutions() {
  setExecutionLoading(true)
  setExecutionError('')

  try {
    const response = await fetch(`${API_URL}/api/executions`)
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Could not load execution history.')
    }

    setExecutions(data.executions || [])
  } catch (error) {
    setExecutionError(error.message)
  } finally {
    setExecutionLoading(false)
  }
}
async function fetchWorkflowSettings() {
  try {
    const response = await fetch(`${API_URL}/api/workflow-settings`)
    const data = await response.json()

    if (!response.ok) {
      throw new Error('Could not load workflow settings.')
    }

    setWorkflowStatus(data.settings)
  } catch (error) {
    console.error('Workflow settings error:', error)
  } finally {
    setWorkflowSettingsLoading(false)
  }
}

async function fetchAnalytics() {
  setAnalyticsLoading(true)
  setAnalyticsError('')

  try {
    const response = await fetch(`${API_URL}/api/analytics`)
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Could not load analytics.')
    }

    setAnalytics(data)
  } catch (error) {
    setAnalyticsError(error.message)
  } finally {
    setAnalyticsLoading(false)
  }
}



async function handleApprovalAction(id, action) {
  setApprovalActionLoading(`${id}-${action}`)
  setApprovalError('')

  try {
    const response = await fetch(
      `${API_URL}/api/approvals/${id}/${action}`,
      { method: 'POST' }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Approval action failed.')
    }

    await Promise.all([
      fetchApprovals(),
      fetchExecutions(),
      fetchAnalytics()
    ])

  } catch (error) {
    setApprovalError(error.message)
  } finally {
    setApprovalActionLoading(null)
  }
}




  async function copyReply() {
    if (!result?.suggested_reply) return

    try {
      await navigator.clipboard.writeText(result.suggested_reply)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy the reply. Please copy it manually.')
    }
  }

  function resetAnalysis() {
    setMessage('')
    setResult(null)
    setError('')
    setCopied(false)
  }

 const statCards = [
  {
    label: 'Total Executions',
    value: analytics?.total_executions ?? stats.total,
    note: 'All recorded executions',
    icon: Zap
  },
  {
    label: 'Successful Runs',
    value: analytics?.status_distribution?.Completed ?? stats.successful,
    note: 'Completed executions',
    icon: CheckCircle2
  },
  {
    label: 'Pending Approvals',
    value: pendingApprovalCount,
    note: 'Awaiting review',
    icon: Clock
  },
  {
   label: 'Rejected Requests',
value: analytics?.status_distribution?.Rejected ?? 0,
note: 'Rejected during review',
    icon: AlertCircle
  }
]

const filteredExecutions = executions.filter(item => {
  const searchTerm = executionSearch.toLowerCase().trim()

  const matchesSearch =
    !searchTerm ||
    String(item.id).includes(searchTerm) ||
    (item.message || '').toLowerCase().includes(searchTerm)

  const matchesStatus =
    executionStatusFilter === 'All' ||
    item.status === executionStatusFilter

  const matchesPriority =
    executionPriorityFilter === 'All' ||
    item.priority === executionPriorityFilter

  return matchesSearch && matchesStatus && matchesPriority
})

  return (
    <div className="min-h-screen bg-[#f5f8f6] text-[#17251f]">

      {mobileMenu && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#e6eee8] bg-white transition-transform lg:translate-x-0 ${
        mobileMenu ? 'translate-x-0' : '-translate-x-full'
      }`}>

        <div className="flex h-20 items-center justify-between border-b border-[#edf1ee] px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#dff5e7] text-[#16834a]">
              <Zap size={22} />
            </div>
            <div>
              <h1 className="text-lg font-bold">AutoFlow AI</h1>
              <p className="text-xs text-gray-400">Intelligent Automation</p>
            </div>
          </div>
          <button className="lg:hidden" onClick={() => setMobileMenu(false)}>
            <X />
          </button>
        </div>

        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[2px] text-gray-400">
            Workspace
          </p>

          <nav className="space-y-1">
            {menuItems.map(item => {
              const Icon = item.icon

              return (
                <button
                  key={item.name}
             onClick={() => {
  setActive(item.name)
  setMobileMenu(false)

  if (item.name === 'Approvals') {
    fetchApprovals()
  }

  if (item.name === 'Execution History') {
    fetchExecutions()
  }
if (item.name === 'Overview') {
  fetchAnalytics()
}
}}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                    active === item.name
                      ? 'bg-[#e9f7ee] text-[#16834a]'
                      : 'text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  <Icon size={18} />
                  {item.name}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="mt-auto p-4">
          <div className="rounded-2xl bg-[#f0f8f2] p-4">
            <div className="mb-2 flex items-center gap-2 text-[#16834a]">
              <Sparkles size={16} />
              <span className="text-sm font-semibold">AI Engine Active</span>
            </div>
            <p className="text-xs leading-5 text-gray-500">
              Your Gemini-powered automation engine is ready.
            </p>
            <div className="mt-3 flex items-center gap-2 text-xs font-medium text-[#16834a]">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              Connected
            </div>
          </div>
          <p className="mt-5 text-center text-[11px] text-gray-400">
            AutoFlow AI · Version 1.0
          </p>
        </div>
      </aside>

      <main className="min-h-screen lg:ml-64">

        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#e6eee8] bg-white/90 px-5 backdrop-blur md:px-9">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden"
              onClick={() => setMobileMenu(true)}
            >
              <Menu />
            </button>
            <div>
              <p className="text-sm text-gray-400">
                Workspace / {active}
              </p>
              <h2 className="text-xl font-bold">{active}</h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-green-100 bg-green-50 px-3 py-2 text-xs font-medium text-green-700 sm:block">
              ● System operational
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#dff5e7] font-bold text-[#16834a]">
              A
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-7xl p-5 md:p-9">

          {active === 'Overview' && (
            <>
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-2xl font-bold">Welcome to AutoFlow AI</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Automate repetitive work. Focus on what matters.
                  </p>
                </div>

                <button
                  onClick={() => setActive('Workflows')}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#16834a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#116b3c]"
                >
                  <Plus size={18} /> Create workflow
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {statCards.map(stat => {
                  const Icon = stat.icon
                  return (
                    <div key={stat.label} className="rounded-2xl border border-[#e8eee9] bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-500">{stat.label}</span>
                        <div className="rounded-xl bg-[#eff8f1] p-2 text-[#16834a]">
                          <Icon size={18} />
                        </div>
                      </div>
                      <p className="mt-5 text-3xl font-bold">{stat.value}</p>
                      <p className="mt-1 text-xs text-gray-400">{stat.note}</p>
                    </div>
                  )
                })}
              </div>

<div className="mt-8 rounded-2xl border border-[#e8eee9] bg-white p-6 shadow-sm">
  <h3 className="text-lg font-semibold text-gray-800">
    Priority Distribution
  </h3>
  <p className="mt-1 text-sm text-gray-500">
    Breakdown of customer requests by priority
  </p>

  <div className="mt-6 h-72">
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={priorityChartData}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={95}
          label
        >
          {priorityChartData.map((entry) => (
            <Cell
              key={entry.name}
              fill={
                entry.name === 'High'
                  ? '#ef4444'
                  : entry.name === 'Medium'
                  ? '#f59e0b'
                  : '#22c55e'
              }
            />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  </div>
</div>
<div className="mt-6 rounded-2xl border border-[#e8eee9] bg-white p-6 shadow-sm">
  <h3 className="text-lg font-semibold text-gray-800">
    Category Distribution
  </h3>

  <p className="mt-1 text-sm text-gray-500">
    Customer requests grouped by category
  </p>

  <div className="mt-6 h-72">
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={categoryChartData}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={95}
          label
        >
          {categoryChartData.map((entry, index) => (
            <Cell
              key={entry.name}
              fill={[
                '#16834a',
                '#3b82f6',
                '#f59e0b',
                '#8b5cf6',
                '#ec4899',
                '#64748b'
              ][index % 6]}
            />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  </div>
</div>
<div className="mt-6 rounded-2xl border border-[#e8eee9] bg-white p-6 shadow-sm">
  <h3 className="text-lg font-semibold text-gray-800">
    Sentiment Distribution
  </h3>

  <p className="mt-1 text-sm text-gray-500">
    Customer sentiment across all executions
  </p>

  <div className="mt-6 h-72">
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={sentimentChartData}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={95}
          label
        >
          {sentimentChartData.map((entry) => (
            <Cell
              key={entry.name}
              fill={
                entry.name === 'Positive'
                  ? '#22c55e'
                  : entry.name === 'Negative'
                  ? '#ef4444'
                  : '#f59e0b'
              }
            />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  </div>
</div>
              <div className="mt-8 grid gap-6 xl:grid-cols-3">
                <div className="rounded-2xl border border-[#e8eee9] bg-white p-6 xl:col-span-2">
                  <h3 className="font-bold">Quick start</h3>
                  <p className="mt-1 text-sm text-gray-400">
                    Start automating your first task.
                  </p>

                  <div className="mt-6 rounded-2xl border border-dashed border-[#cbded0] bg-[#f8fcf9] p-8 text-center">
                    <Workflow className="mx-auto text-[#16834a]" size={35} />
                    <h4 className="mt-4 font-semibold">Start your first workflow</h4>
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
                      Analyze customer messages using Gemini AI.
                    </p>
                    <button
                      onClick={() => setActive('Workflows')}
                      className="mt-5 rounded-xl bg-[#16834a] px-5 py-3 text-sm font-semibold text-white"
                    >
                      Open workflow <ChevronRight className="inline" size={16} />
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#e8eee9] bg-white p-6">
                  <h3 className="font-bold">System status</h3>
                  <div className="mt-6 space-y-5">
                    {['Backend API', 'Gemini AI Engine', 'Frontend'].map(name => (
                      <div key={name} className="flex items-center justify-between">
                        <span className="text-sm font-medium">{name}</span>
                        <span className="text-xs font-semibold text-green-600">● Active</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {active === 'Workflows' && (
            <>
<div className="mb-8">
  <h3 className="text-xl font-bold text-gray-800">
    Workflow Management
  </h3>
  <p className="mt-1 text-sm text-gray-500">
    Manage and control your automation workflows.
  </p>

  <div className="mt-5 grid gap-4 lg:grid-cols-3">

    {[
      {
        id: 'analyzer',
        name: 'Customer Message Analyzer',
        description: 'AI classification and sentiment analysis',
        icon: MessageSquare
      },
      {
        id: 'documents',
        name: 'Document Processor',
        description: 'Extract information from uploaded documents',
        icon: FileText
      },
      {
        id: 'bulk',
        name: 'Bulk Classification',
        description: 'Process multiple customer messages',
        icon: Activity
      }
    ].map(workflow => {
      const Icon = workflow.icon
      const enabled = workflowStatus[workflow.id]

      return (
        <div
          key={workflow.id}
          className="rounded-2xl border border-[#e8eee9] bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div className="rounded-xl bg-[#eff8f1] p-3 text-[#16834a]">
              <Icon size={20} />
            </div>

            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
              enabled
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-500'
            }`}>
              {enabled ? 'Active' : 'Inactive'}
            </span>
          </div>

          <h4 className="mt-4 font-semibold text-gray-800">
            {workflow.name}
          </h4>

          <p className="mt-2 text-sm text-gray-500">
            {workflow.description}
          </p>

          
<div className="mt-5 flex items-center justify-between">
  <span className="text-sm font-medium text-gray-600">
    {enabled ? 'Workflow Enabled' : 'Workflow Disabled'}
  </span>

  <button
    type="button"
    role="switch"
    aria-checked={enabled}
    disabled={workflowSettingsLoading}
    onClick={async () => {
      const nextEnabled = !enabled

      try {
        const response = await fetch(
          `${API_URL}/api/workflow-settings/${workflow.id}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ enabled: nextEnabled })
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'Could not update workflow.')
        }

        setWorkflowStatus(data.settings)
      } catch (error) {
        alert(error.message)
      }
    }}
    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 ${
      enabled ? 'bg-[#16834a]' : 'bg-gray-300'
    }`}
  >
    <span
      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 ${
        enabled ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
</div>

        </div>
      )
    })}

  </div>
</div>
              <div className="mb-8">
                <div className="flex items-center gap-2 text-[#16834a]">
                  <Sparkles size={18} />
                  <span className="text-sm font-semibold">AI WORKFLOW STUDIO</span>
                </div>

                <h3 className="mt-3 text-2xl font-bold">
                  Customer Message Analyzer
                </h3>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
                  Analyze customer messages, detect sentiment, identify priority
                  and generate recommended support responses using Gemini AI.
                </p>
              </div>

<div className="mb-6 rounded-2xl border border-[#e8eee9] bg-white p-6 shadow-sm">
  <div className="flex items-center gap-3">
    <div className="rounded-xl bg-[#e9f7ee] p-3 text-[#16834a]">
      <FileText size={22} />
    </div>
    <div>
      <h4 className="font-bold">Upload your document</h4>
      <p className="text-xs text-gray-400">
        Extract text and data from your files.
      </p>
    </div>
  </div>

  <label
    onDragOver={e => e.preventDefault()}
   onDrop={e => {
  e.preventDefault()
  if (!workflowStatus.documents) return
  handleFileUpload(e.dataTransfer.files[0])
}}
    className="mt-5 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-[#cbded0] bg-[#f8fcf9] px-5 py-10 text-center hover:bg-[#eff8f1]"
  >
    <input
  type="file"
  accept=".pdf,.txt,.csv,.xlsx"
  disabled={!workflowStatus.documents}
  className="hidden"
  onChange={e => {
    if (!workflowStatus.documents) return
    handleFileUpload(e.target.files[0])
    e.target.value = ''
  }}
/>

    <Plus size={30} className="text-[#16834a]" />

    <p className="mt-3 font-semibold">
      Drag and drop your file here
    </p>

    <p className="mt-2 text-xs text-gray-400">
      Or click to browse · PDF, TXT, CSV, XLSX · Max 10 MB
    </p>
  </label>

  {uploadedFile && (
    <div className="mt-4 rounded-xl bg-[#f5f8f6] p-4">
      <p className="text-sm font-semibold">
        Selected: {uploadedFile.name}
      </p>
      <p className="mt-1 text-xs text-gray-400">
        {(uploadedFile.size / 1024).toFixed(1)} KB
      </p>
    </div>
  )}

  {uploadLoading && (
    <p className="mt-4 text-sm text-[#16834a]">
      Processing your document...
    </p>
  )}

  {uploadError && (
    <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
      {uploadError}
    </p>
  )}

  {uploadData && (
    <div className="mt-5">
      <div className="rounded-xl bg-green-50 p-4">
        <p className="font-semibold text-green-700">
          Document processed successfully!
        </p>
        <p className="mt-1 text-sm text-gray-600">
          {uploadData.filename}
        </p>
        <p className="mt-1 text-sm text-gray-600">
          Extracted records: {uploadData.total_records}
        </p>
      </div>

      <h4 className="mt-5 font-semibold">Extracted content preview</h4>

      <div className="mt-3 max-h-72 overflow-auto rounded-xl border border-[#e8eee9] p-4">
        {uploadData.records.map((record, index) => (
          <div
            key={index}
            className="border-b border-gray-100 py-2 text-sm leading-6 text-gray-600"
          >
            {typeof record === 'object'
              ? JSON.stringify(record)
              : record}
          </div>
        ))}
      </div>
    </div>
  )}
</div>


<div className="mb-6 rounded-2xl border border-[#e8eee9] bg-white p-6 shadow-sm">
  <div className="flex items-center gap-3">
    <div className="rounded-xl bg-[#e9f7ee] p-3 text-[#16834a]">
      <Activity size={22} />
    </div>
    <div>
      <h4 className="font-bold">Bulk AI Classification</h4>
      <p className="text-xs text-gray-400">
        Classify up to 20 customer messages from CSV or Excel.
      </p>
    </div>
  </div>

<label
  onDragOver={e => e.preventDefault()}
  onDrop={e => {
    e.preventDefault()
    if (!workflowStatus.bulk) return
    handleBatchUpload(e.dataTransfer.files[0])
  }}
  className={`mt-5 flex flex-col items-center rounded-xl border-2 border-dashed border-[#cbded0] bg-[#f8fcf9] px-5 py-8 text-center ${
    workflowStatus.bulk
      ? 'cursor-pointer hover:bg-[#eff8f1]'
      : 'cursor-not-allowed opacity-50'
  }`}
>
    <input
      type="file"
      accept=".csv,.xlsx"
      className="hidden"
      disabled={!workflowStatus.bulk || batchLoading}
     onChange={e => {
  if (!workflowStatus.bulk) return
  handleBatchUpload(e.target.files[0])
  e.target.value = ''
}}
    />
    <Upload size={28} className="text-[#16834a]" />
    <p className="mt-3 font-semibold">
      Upload customer spreadsheet
    </p>
    <p className="mt-2 text-xs text-gray-400">
      CSV or XLSX · Maximum 10 MB · 20 messages
    </p>
  </label>

  {batchLoading && (
    <div className="mt-5 flex items-center gap-3 text-sm text-[#16834a]">
      <Loader2 size={20} className="animate-spin" />
      Gemini is classifying your customer messages...
    </div>
  )}

  {batchError && (
    <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
      {batchError}
    </p>
  )}

  {batchData && (
    <div className="mt-6">
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-[#f0f8f2] p-3">
          <p className="text-xs text-gray-500">Total</p>
          <p className="mt-1 text-2xl font-bold">{batchData.total_messages}</p>
        </div>
        <div className="rounded-xl bg-green-50 p-3">
          <p className="text-xs text-gray-500">Successful</p>
          <p className="mt-1 text-2xl font-bold text-green-700">{batchData.successful}</p>
        </div>
        <div className="rounded-xl bg-red-50 p-3">
          <p className="text-xs text-gray-500">Failed</p>
          <p className="mt-1 text-2xl font-bold text-red-600">{batchData.failed}</p>
        </div>
      </div>

      <h4 className="mt-6 font-bold">Classification results</h4>

      <div className="mt-3 overflow-x-auto rounded-xl border border-[#e8eee9]">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-[#f5f8f6] text-xs text-gray-500">
            <tr>
              <th className="p-3">Message</th>
              <th className="p-3">Category</th>
              <th className="p-3">Priority</th>
              <th className="p-3">Sentiment</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {batchData.results.map((item, index) => (
              <tr key={index} className="border-t border-[#edf1ee]">
                <td className="max-w-xs p-3 text-gray-600">
                  {item.message}
                </td>
                <td className="p-3">
                  {item.success ? item.result.category : '—'}
                </td>
                <td className="p-3">
                  {item.success ? item.result.priority : '—'}
                </td>
                <td className="p-3">
                  {item.success ? item.result.sentiment : '—'}
                </td>
                <td className="p-3">
                  <span className={item.success
                    ? 'rounded-full bg-green-50 px-2 py-1 text-xs text-green-700'
                    : 'rounded-full bg-red-50 px-2 py-1 text-xs text-red-700'
                  }>
                    {item.success ? 'Success' : 'Failed'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          onClick={() => {
            const rows = batchData.results.map(item => ({
              Message: item.message,
              Category: item.result?.category || '',
              Priority: item.result?.priority || '',
              Sentiment: item.result?.sentiment || '',
              Summary: item.result?.summary || '',
              Recommended_Action: item.result?.recommended_action || '',
              Suggested_Reply: item.result?.suggested_reply || '',
              Status: item.success ? 'Success' : 'Failed'
            }))

            const csv = [
              Object.keys(rows[0] || {}).join(','),
              ...rows.map(row =>
                Object.values(row).map(value =>
                  `"${String(value).replace(/"/g, '""')}"`
                ).join(',')
              )
            ].join('\n')

            const blob = new Blob([csv], {
              type: 'text/csv;charset=utf-8;'
            })

            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = 'autoflow-classification-results.csv'
            link.click()
            URL.revokeObjectURL(url)
          }}
          className="flex items-center gap-2 rounded-xl bg-[#16834a] px-4 py-3 text-sm font-semibold text-white"
        >
          <FileText size={16} />
          Download CSV Report
        </button>

        <button
          onClick={() => setBatchData(null)}
          className="rounded-xl border border-[#dce8df] px-4 py-3 text-sm font-semibold text-gray-600"
        >
          Clear results
        </button>
      </div>
    </div>
  )}
</div>


              <div className="grid gap-6 xl:grid-cols-5">

                <div className="rounded-2xl border border-[#e8eee9] bg-white p-6 shadow-sm xl:col-span-3">

                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-[#e9f7ee] p-3 text-[#16834a]">
                      <MessageSquare size={22} />
                    </div>
                    <div>
                      <h4 className="font-bold">Input customer message</h4>
                      <p className="text-xs text-gray-400">
                        Enter the message you want AI to analyze.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={analyzeMessage} className="mt-7">

                    <label className="mb-2 block text-sm font-semibold">
                      Customer message
                    </label>

                    <textarea
                      value={message}
                      onChange={e => setMessage(e.target.value)}
                      placeholder="Example: My payment was deducted twice, but my order is still not confirmed. Please resolve this urgently..."
                      maxLength={10000}
                      rows={9}
                      className="w-full resize-y rounded-xl border border-[#dce8df] bg-[#fbfdfb] p-4 text-sm leading-6 outline-none transition focus:border-[#16834a] focus:ring-2 focus:ring-green-100"
                    />

                    <div className="mt-2 flex justify-between text-xs text-gray-400">
                      <span>Maximum 10,000 characters</span>
                      <span>{message.length}/10000</span>
                    </div>

                    {error && (
                      <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={!workflowStatus.analyzer || loading || message.trim().length < 3}
                      className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#16834a] px-5 py-4 text-sm font-semibold text-white transition hover:bg-[#116b3c] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          Gemini is analyzing...
                        </>
                      ) : (
                        <>
                          <Sparkles size={18} />
                          {workflowStatus.analyzer
  ? 'Analyze with Gemini AI'
  : 'Workflow Disabled'}
                        </>
                      )}
                    </button>

                  </form>

                  <div className="mt-5 flex items-center gap-2 text-xs text-gray-400">
                    <CheckCircle2 size={15} className="text-green-600" />
                    Your API key stays on the backend.
                  </div>
                </div>

                <div className="xl:col-span-2">

                  <div className="rounded-2xl border border-[#e8eee9] bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold">AI analysis results</h4>
                        <p className="mt-1 text-xs text-gray-400">
                          Gemini-generated insights
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#e9f7ee] p-3 text-[#16834a]">
                        <Bot size={22} />
                      </div>
                    </div>

                    {!result && !loading && (
                      <div className="py-16 text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f0f8f2] text-[#16834a]">
                          <Sparkles size={30} />
                        </div>
                        <h4 className="mt-5 font-semibold">Waiting for input</h4>
                        <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-gray-400">
                          Submit a customer message to see its AI-powered analysis here.
                        </p>
                      </div>
                    )}

                    {loading && (
                      <div className="py-16 text-center">
                        <Loader2 size={35} className="mx-auto animate-spin text-[#16834a]" />
                        <p className="mt-4 font-semibold">Analyzing message</p>
                        <p className="mt-2 text-sm text-gray-400">
                          Gemini is processing your request...
                        </p>
                      </div>
                    )}

                    {result && !loading && (
                      <div className="mt-7 space-y-5">

                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-xl bg-[#f3f8f4] p-4">
                            <p className="text-xs text-gray-500">Category</p>
                            <p className="mt-2 font-bold">{result.category}</p>
                          </div>

                          <div className="rounded-xl bg-[#fff7e9] p-4">
                            <p className="text-xs text-gray-500">Priority</p>
                            <p className="mt-2 font-bold">{result.priority}</p>
                          </div>

                          <div className="rounded-xl bg-[#f5f3ff] p-4">
                            <p className="text-xs text-gray-500">Sentiment</p>
                            <p className="mt-2 font-bold">{result.sentiment}</p>
                          </div>

                          <div className="rounded-xl bg-[#f0f7ff] p-4">
                            <p className="text-xs text-gray-500">AI Status</p>
                            <p className="mt-2 font-bold text-green-700">Completed</p>
                          </div>
                        </div>

                        <div>
                          <p className="text-sm font-semibold">Summary</p>
                          <p className="mt-2 text-sm leading-6 text-gray-600">
                            {result.summary}
                          </p>
                        </div>

                        <div>
                          <p className="text-sm font-semibold">Recommended action</p>
                          <p className="mt-2 rounded-xl bg-[#f5f8f6] p-4 text-sm leading-6 text-gray-600">
                            {result.recommended_action}
                          </p>
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold">Suggested reply</p>
                            <button
                              onClick={copyReply}
                              className="flex items-center gap-1 rounded-lg border border-[#dce8df] px-3 py-2 text-xs font-semibold text-[#16834a] hover:bg-green-50"
                            >
                              <Copy size={14} />
                              {copied ? 'Copied!' : 'Copy reply'}
                            </button>
                          </div>

                          <div className="mt-3 rounded-xl border border-[#dce8df] bg-[#fbfdfb] p-4 text-sm leading-6 text-gray-600">
                            {result.suggested_reply}
                          </div>
                        </div>

                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                          Review AI-generated recommendations before taking action.
                          No refunds or customer communications are automatically executed.
                        </div>

                        <button
                          onClick={resetAnalysis}
                          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#dce8df] py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                        >
                          <RotateCcw size={16} />
                          Analyze another message
                        </button>

                      </div>
                    )}
                  </div>

                  <div className="mt-5 rounded-2xl bg-[#eaf6ed] p-5">
                    <div className="flex items-center gap-2 font-semibold text-[#16834a]">
                      <Zap size={17} />
                      Workflow information
                    </div>
                    <p className="mt-2 text-xs leading-5 text-gray-600">
                      Input → Gemini AI → Classification → Recommended action → Human review.
                    </p>
                  </div>

                </div>
              </div>
            </>
          )}

         
{active === 'Approvals' && (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Approval Queue</h2>
        <p className="text-sm text-gray-500 mt-1">
          Review high-priority customer messages before processing.
        </p>
      </div>
      <button
        onClick={fetchApprovals}
        disabled={approvalLoading}
        className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
      >
        {approvalLoading ? 'Refreshing...' : 'Refresh'}
      </button>
    </div>

    {approvalError && (
      <div className="p-4 rounded-xl bg-red-50 text-red-700 text-sm">
        {approvalError}
      </div>
    )}

    {approvalLoading && approvals.length === 0 && (
      <p className="text-gray-500">Loading approvals...</p>
    )}

    {!approvalLoading && approvals.length === 0 && !approvalError && (
      <div className="bg-white border border-gray-100 rounded-2xl p-10 text-center">
        <Inbox className="w-10 h-10 text-gray-300 mx-auto mb-3" />
        <h3 className="font-semibold text-gray-800">No approval requests</h3>
        <p className="text-sm text-gray-500 mt-1">
          High-priority messages will appear here.
        </p>
      </div>
    )}

    <div className="space-y-4">
      {approvals.map((item) => (
        <div key={item.id} className="bg-white border border-gray-100 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-800">
                Request #{item.id}
              </span>
              <span className="px-2 py-1 rounded-lg bg-red-50 text-red-700 text-xs font-medium">
                {item.priority} Priority
              </span>
              <span className="px-2 py-1 rounded-lg bg-gray-100 text-gray-600 text-xs">
                {item.category}
              </span>
            </div>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
              item.status === 'Pending'
                ? 'bg-amber-50 text-amber-700'
                : item.status === 'Approved'
                  ? 'bg-green-50 text-green-700'
                  : 'bg-red-50 text-red-700'
            }`}>
              {item.status}
            </span>
          </div>

          <div>
            <p className="text-xs text-gray-400 mb-1">Customer message</p>
            <p className="text-sm text-gray-800">{item.message}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-400 mb-1">AI Summary</p>
              <p className="text-sm text-gray-700">{item.summary}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-400 mb-1">Recommended action</p>
              <p className="text-sm text-gray-700">{item.recommended_action}</p>
            </div>
          </div>

          <div>
            <p className="text-xs text-gray-400 mb-1">Suggested reply</p>
            <p className="text-sm text-gray-700">{item.suggested_reply}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
            <span className="text-xs text-gray-400">
              {new Date(item.created_at + ' UTC').toLocaleString()}
            </span>

            {item.status === 'Pending' && (
              <div className="flex gap-2">
                <button
                  onClick={() => handleApprovalAction(item.id, 'reject')}
                  disabled={approvalActionLoading !== null}
                  className="px-4 py-2 rounded-xl border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50 disabled:opacity-50"
                >
                  {approvalActionLoading === `${item.id}-reject` ? 'Rejecting...' : 'Reject'}
                </button>
                <button
                  onClick={() => handleApprovalAction(item.id, 'approve')}
                  disabled={approvalActionLoading !== null}
                  className="px-4 py-2 rounded-xl bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                >
                  {approvalActionLoading === `${item.id}-approve` ? 'Approving...' : 'Approve'}
                </button>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  </div>
)}

{active === 'Execution History' && (
  <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          Execution History
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Track every workflow execution and its outcome.
        </p>
      </div>

      <button
        onClick={fetchExecutions}
        disabled={executionLoading}
        className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
      >
        {executionLoading ? 'Refreshing...' : 'Refresh'}
      </button>
    </div>

{/* Execution Search and Filters */}
<div className="bg-white border border-gray-100 rounded-2xl p-5 space-y-4">
  <div>
    <h3 className="font-semibold text-gray-800">Search & Filters</h3>
    <p className="text-sm text-gray-500 mt-1">
      Find executions using messages, IDs, status or priority.
    </p>
  </div>

  <input
    type="text"
    value={executionSearch}
    onChange={e => setExecutionSearch(e.target.value)}
    placeholder="Search by execution ID or customer message..."
    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500"
  />

  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <div>
      <label className="block text-sm font-medium text-gray-600 mb-2">
        Filter by Status
      </label>
      <select
        value={executionStatusFilter}
        onChange={e => setExecutionStatusFilter(e.target.value)}
        className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm bg-white"
      >
        <option value="All">All Statuses</option>
        <option value="Completed">Completed</option>
        <option value="Pending Approval">Pending Approval</option>
        <option value="Approved">Approved</option>
        <option value="Rejected">Rejected</option>
        <option value="Failed">Failed</option>
      </select>
    </div>

    <div>
      <label className="block text-sm font-medium text-gray-600 mb-2">
        Filter by Priority
      </label>
      <select
        value={executionPriorityFilter}
        onChange={e => setExecutionPriorityFilter(e.target.value)}
        className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm bg-white"
      >
        <option value="All">All Priorities</option>
        <option value="High">High</option>
        <option value="Medium">Medium</option>
        <option value="Low">Low</option>
      </select>
    </div>
  </div>

  <div className="flex flex-wrap items-center justify-between gap-3">
    <p className="text-sm text-gray-500">
      Showing <span className="font-semibold text-gray-800">{filteredExecutions.length}</span> of {executions.length} executions
    </p>

    <button
      onClick={() => {
        setExecutionSearch('')
        setExecutionStatusFilter('All')
        setExecutionPriorityFilter('All')
      }}
      className="text-sm font-medium text-green-700 hover:text-green-800"
    >
      Clear Filters
    </button>
  </div>
</div>

    {executionError && (
      <div className="p-4 rounded-xl bg-red-50 text-red-700 text-sm">
        {executionError}
      </div>
    )}

    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="bg-white border border-gray-100 rounded-2xl p-5">
        <p className="text-sm text-gray-500">Total Executions</p>
        <h3 className="text-2xl font-bold mt-2">{executions.length}</h3>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl p-5">
        <p className="text-sm text-gray-500">Completed</p>
        <h3 className="text-2xl font-bold text-green-600 mt-2">
          {executions.filter(e => e.status === 'Completed').length}
        </h3>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl p-5">
        <p className="text-sm text-gray-500">Pending Approval</p>
        <h3 className="text-2xl font-bold text-amber-600 mt-2">
          {executions.filter(e => e.status === 'Pending Approval').length}
        </h3>
      </div>
    </div>

    {executionLoading && executions.length === 0 && (
      <p className="text-gray-500">Loading execution history...</p>
    )}

    {!executionLoading && executions.length === 0 && !executionError && (
      <div className="bg-white border border-gray-100 rounded-2xl p-10 text-center">
        <History className="w-10 h-10 text-gray-300 mx-auto mb-3" />
        <h3 className="font-semibold text-gray-800">No executions yet</h3>
        <p className="text-sm text-gray-500 mt-1">
          Your workflow execution records will appear here.
        </p>
      </div>
    )}

    <div className="space-y-4">
      {filteredExecutions.map(item => (
        <div
          key={item.id}
          className="bg-white border border-gray-100 rounded-2xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-800">
                Execution #{item.id}
              </span>
              <span className="text-xs px-2 py-1 rounded-lg bg-gray-100 text-gray-600">
                {item.category || 'Unclassified'}
              </span>
              <span className="text-xs px-2 py-1 rounded-lg bg-gray-100 text-gray-600">
                {item.priority || 'Unknown'} Priority
              </span>
            </div>

            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
              item.status === 'Completed'
                ? 'bg-green-50 text-green-700'
                : item.status === 'Pending Approval'
                  ? 'bg-amber-50 text-amber-700'
                  : item.status === 'Failed'
                    ? 'bg-red-50 text-red-700'
                    : 'bg-gray-100 text-gray-600'
            }`}>
              {item.status}
            </span>
          </div>

          <div>
            <p className="text-xs text-gray-400 mb-1">Customer Message</p>
            <p className="text-sm text-gray-800">{item.message}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-400 mb-1">Sentiment</p>
              <p className="text-sm font-medium text-gray-800">
                {item.sentiment || 'N/A'}
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-400 mb-1">Workflow Route</p>
              <p className="text-sm font-medium text-gray-800">
                {item.route || 'N/A'}
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-400 mb-1">Created At</p>
              <p className="text-sm font-medium text-gray-800">
                {item.created_at
                  ? new Date(item.created_at + ' UTC').toLocaleString()
                  : 'N/A'}
              </p>
            </div>
          </div>

          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-xs text-gray-400 mb-1">AI Summary</p>
            <p className="text-sm text-gray-700">
              {item.summary || 'No summary available'}
            </p>
          </div>

          {item.error && (
            <p className="text-sm text-red-600">
              Error: {item.error}
            </p>
          )}
        </div>
      ))}
      {filteredExecutions.length === 0 && executions.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-2xl p-10 text-center">
          <History className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <h3 className="font-semibold text-gray-800">
            No matching executions
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Try changing your search or filters.
          </p>
        </div>
      )}
    </div>
  </div>
)}


{active === 'Settings' && (
  <div className="space-y-6">
    <div>
      <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
      <p className="text-sm text-gray-500 mt-1">
        Manage your AutoFlow AI application preferences.
      </p>
    </div>

    <div className="bg-white border border-gray-100 rounded-2xl p-6 space-y-4">
      <div>
        <h3 className="font-semibold text-gray-800">Application Information</h3>
        <p className="text-sm text-gray-500 mt-1">
          Details about your workflow automation platform.
        </p>
      </div>

      <div className="flex justify-between border-b border-gray-100 py-3">
        <span className="text-sm text-gray-500">Application</span>
        <span className="text-sm font-medium text-gray-800">AutoFlow AI</span>
      </div>

      <div className="flex justify-between border-b border-gray-100 py-3">
        <span className="text-sm text-gray-500">Version</span>
        <span className="text-sm font-medium text-gray-800">1.0.0</span>
      </div>

      <div className="flex justify-between py-3">
        <span className="text-sm text-gray-500">Backend</span>
        <span className="text-sm font-medium text-green-700">FastAPI</span>
      </div>
    </div>

    <div className="bg-white border border-gray-100 rounded-2xl p-6 space-y-4">
      <div>
        <h3 className="font-semibold text-gray-800">Workflow Configuration</h3>
        <p className="text-sm text-gray-500 mt-1">
          Manage workflow availability from the Workflows section.
        </p>
      </div>

      {Object.entries(workflowStatus).map(([key, enabled]) => (
        <div key={key} className="flex items-center justify-between border-b border-gray-100 py-3 last:border-0">
          <span className="text-sm font-medium text-gray-700">
            {key === 'analyzer'
              ? 'Customer Message Analyzer'
              : key === 'documents'
                ? 'Document Processor'
                : 'Bulk Classification'}
          </span>

          <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
            enabled
              ? 'bg-green-50 text-green-700'
              : 'bg-gray-100 text-gray-600'
          }`}>
            {enabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>
      ))}
    </div>

    <div className="bg-white border border-gray-100 rounded-2xl p-6">
      <h3 className="font-semibold text-gray-800">Data Storage</h3>
      <p className="text-sm text-gray-500 mt-2">
        Your workflow settings, approval requests and execution records
        are stored in the local SQLite database.
      </p>
    </div>
  </div>
)}


        </div>
      </main>
      <Analytics />
    </div>
  )
}
