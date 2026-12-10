import { useState } from 'react'
import { toast } from 'sonner'
import { useApi } from '../../hooks/useApi.js'
import { getTournamentDocumentTemplates, templateDownloadUrl } from '../../api/player/tournamentApi.js'
import { uploadDocumentFile } from '../../api/player/uploadApi.js'

// Hồ sơ giải theo ô (GET /tournaments/document-templates): Điều lệ, Ban tổ chức / trọng tài, Kế hoạch, Hợp đồng thuê sân
// (ô hợp đồng chỉ hiện khi contractRequired, tức Ban tổ chức không phải chủ sân).
// Mỗi ô 1 file PDF ≤ maxSizeMb, có link tải file mẫu. value = { [type]: { url, fileName, size } }.

const sizeText = (bytes) => (Number(bytes) > 0 ? `${(Number(bytes) / 1024 / 1024).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} MB` : '')

export default function TournamentDocumentsField({ value, onChange, contractRequired = false, disabled = false }) {
  const templates = useApi(getTournamentDocumentTemplates, [], { initialData: [] })
  const [uploading, setUploading] = useState('')
  const docs = value || {}

  const pick = async (template, file) => {
    if (!file) return
    const maxMb = Number(template.maxSizeMb) || 5
    if (!/\.pdf$/i.test(file.name) || file.size > maxMb * 1024 * 1024) {
      toast.error(`Chỉ nhận file PDF tối đa ${maxMb}MB.`)
      return
    }
    setUploading(template.type)
    try {
      const uploaded = await uploadDocumentFile(file)
      onChange({ ...docs, [template.type]: uploaded })
    } catch (error) {
      toast.error(error.message)
    } finally {
      setUploading('')
    }
  }
  const remove = (type) => {
    const next = { ...docs }
    delete next[type]
    onChange(next)
  }

  if (templates.loading && !templates.data.length) return <p className="snx-muted" style={{ margin: 0, fontSize: 13 }}>Đang tải danh sách hồ sơ…</p>
  if (templates.error) return <div className="snx-alert snx-alert--error">Không tải được danh sách hồ sơ giải: {templates.error}</div>

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {/* Hợp đồng thuê sân chỉ dành cho Ban tổ chức không phải chủ sân: chủ sân tổ chức tại cơ sở mình thì ẩn ô này */}
      {templates.data.filter((template) => template.type !== 'CONTRACT' || contractRequired).map((template) => {
        const required = template.required || (template.type === 'CONTRACT' && contractRequired)
        const doc = docs[template.type]
        const busy = uploading === template.type
        return (
          <div key={template.type} style={{ border: '1px dashed #CBD5E1', borderRadius: 12, padding: '10px 12px', background: '#F8FAFC' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>{template.label}{required && <span style={{ color: '#DC2626' }}> *</span>}</div>
                {template.description && <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>{template.description}</div>}
                {template.requiredNote && <div style={{ fontSize: 11.5, color: '#B45309', fontWeight: 600 }}>{template.requiredNote}</div>}
                {template.templateUrl && (
                  <a href={templateDownloadUrl(template.templateUrl)} download={template.templateFileName || true} style={{ fontSize: 12, color: '#1D4ED8', fontWeight: 600 }}>
                    Tải file mẫu{template.templateFileName ? ` (${template.templateFileName})` : ''}
                  </a>
                )}
              </div>
              <label className="snx-btn snx-btn--secondary snx-btn--sm" style={{ cursor: disabled || uploading ? 'not-allowed' : 'pointer', opacity: disabled || (uploading && !busy) ? 0.6 : 1 }}>
                {busy ? 'Đang tải…' : doc ? 'Đổi file' : 'Chọn file PDF'}
                <input type="file" accept={template.accept || '.pdf'} hidden disabled={disabled || !!uploading} onChange={(event) => { pick(template, event.target.files?.[0]); event.target.value = '' }} />
              </label>
            </div>
            {doc && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontSize: 12.5, flexWrap: 'wrap' }}>
                <a href={doc.url} target="_blank" rel="noreferrer" style={{ color: '#1D4ED8', fontWeight: 600, wordBreak: 'break-all' }}>📄 {doc.fileName || 'Xem file'}</a>
                {sizeText(doc.size) && <span className="snx-muted">{sizeText(doc.size)}</span>}
                {!disabled && <button type="button" onClick={() => remove(template.type)} style={{ background: 'none', border: 'none', padding: 0, color: '#B91C1C', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>Xóa</button>}
              </div>
            )}
          </div>
        )
      })}
      <p className="snx-muted" style={{ margin: 0, fontSize: 11.5 }}>Mỗi ô nộp 1 file PDF. Tải file mẫu, điền rồi xuất ra PDF trước khi nộp.</p>
    </div>
  )
}
