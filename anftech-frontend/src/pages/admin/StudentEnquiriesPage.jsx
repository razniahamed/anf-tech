import { useState } from 'react'
import { FileSpreadsheet, GraduationCap, MessageCircle } from 'lucide-react'
import { Button, EmptyState, ErrorState, PageHeader, Pagination, Select } from '../../components/ui'
import { DataTable, TableSearch } from '../../components/admin'
import { useToast } from '../../context/AppProviders'
import { useApi, useDocumentTitle, useQueryParams } from '../../hooks'
import { studentEnquiryService } from '../../services/admin/adminService'
import { formatDateTime, formatPhone } from '../../utils'

/** Admin → Student Enquiries: details left in the website welcome popup (Requirement 01). */
export default function StudentEnquiriesPage() {
  useDocumentTitle('Student Enquiries')
  const toast = useToast()
  const [q, setQ] = useQueryParams()
  const page = Number(q.page || 0)
  const [downloading, setDownloading] = useState(false)
  const { data, loading, error, reload } = useApi(
    () => studentEnquiryService.list({ q: q.q, location: q.location, page }), [q.q, q.location, page])
  const locations = useApi(() => studentEnquiryService.locations(), [])
  const filtered = !!(q.q || q.location)

  const download = async () => {
    setDownloading(true)
    try {
      const { blob, filename } = await studentEnquiryService.exportExcel()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast.success('Excel file downloaded')
    } catch (e) {
      toast.error(e?.status === 0 ? e : 'Could not create the Excel file. Please try again.')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div>
      <PageHeader title="Student Enquiries"
        subtitle={`Details submitted through the website welcome popup, newest first.${data ? ` ${data.totalElements} ${filtered ? 'matching' : 'total'}.` : ''}`}
        actions={<Button icon={FileSpreadsheet} loading={downloading} onClick={download}>Download Excel</Button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <TableSearch value={q.q} onChange={(v) => setQ({ q: v })} placeholder="Search by student name" />
        <Select aria-label="Filter by location" value={q.location || ''} onChange={(e) => setQ({ location: e.target.value })}
          placeholder="All locations" className="w-full sm:w-56">
          {(locations.data || []).map((l) => <option key={l} value={l}>{l}</option>)}
        </Select>
        {filtered && <Button variant="ghost" onClick={() => setQ({ q: null, location: null })}>Clear filters</Button>}
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : (
        <DataTable loading={loading} rows={data?.content}
          empty={<EmptyState icon={GraduationCap} title={filtered ? 'No matching enquiries' : 'No student enquiries yet'}
            message={filtered ? 'Try a different name or location.' : 'Details submitted in the website welcome popup will appear here.'} />}
          columns={[
            { key: 'studentName', header: 'Student name', render: (r) => <b>{r.studentName}</b> },
            { key: 'location', header: 'Town / Location' },
            {
              key: 'whatsappNumber', header: 'WhatsApp number', render: (r) => (
                <a href={`https://wa.me/${r.whatsappNumber.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-brand hover:underline">
                  <MessageCircle className="size-4" aria-hidden />{formatPhone(r.whatsappNumber)}
                </a>
              ),
            },
            { key: 'createdAt', header: 'Submitted', render: (r) => <span className="whitespace-nowrap">{formatDateTime(r.createdAt)}</span> },
          ]} />
      )}
      {data && <Pagination className="mt-6" page={page} totalPages={data.totalPages} onChange={(p) => setQ({ page: p || null }, { keepPage: true })} />}
    </div>
  )
}
