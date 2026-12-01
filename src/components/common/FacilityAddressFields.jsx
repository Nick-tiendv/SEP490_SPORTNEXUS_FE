import { useEffect, useId, useMemo } from 'react'
import SearchableSelect from './SearchableSelect.jsx'
import { useApi } from '../../hooks/useApi.js'
import { getProvinces, getWards } from '../../api/owner/facilityApi.js'
import { canonicalProvince, canonicalWard, composeFacilityAddress, toProvinceOptions, toWardOptions } from '../../utils/vnAddress.js'

// Khối nhập địa chỉ chuẩn dùng chung cho Form Chủ sân & Form Admin:
// Dropdown tìm kiếm Tỉnh -> Dropdown tìm kiếm Phường (theo tỉnh) -> Ô nhập số nhà / tên đường.
// Danh mục tỉnh / phường lấy từ GET /api/v1/master-data/provinces và /provinces/{code}/wards.
export default function FacilityAddressFields({
  province = '',
  district = '',
  street = '',
  legacyProvince = '',
  legacyDistrict = '',
  onChange,
  disabled = false,
  errors = {},
}) {
  const baseId = useId()
  const provinceLabelId = `${baseId}-province-label`
  const districtLabelId = `${baseId}-district-label`

  const provinces = useApi(getProvinces, [], { initialData: [] })
  const provinceNames = useMemo(() => (provinces.data || []).map(item => item.name).filter(Boolean), [provinces.data])
  const provinceItem = (provinces.data || []).find(item => item.name === province) || null
  const provinceCode = provinceItem?.code || ''
  // Kèm mã tỉnh vào kết quả để biết danh sách phường đang có là của tỉnh nào
  const wards = useApi(async () => ({ code: provinceCode, items: await getWards(provinceCode) }), [provinceCode], {
    initialData: null,
    enabled: Boolean(provinceCode),
  })
  const wardsReady = Boolean(provinceCode) && wards.data?.code === provinceCode
  const wardNames = useMemo(() => (wardsReady ? wards.data.items.map(item => item.name).filter(Boolean) : []), [wardsReady, wards.data])

  // Tên tỉnh từ dữ liệu cơ sở (hoặc viết tắt kiểu "TP.HCM") → đổi sang đúng tên trong danh mục; không có thì chuyển sang "Dữ liệu cũ"
  useEffect(() => {
    if (provinces.loading || provinces.error || !province || provinceItem) return
    const match = canonicalProvince(provinceNames, province)
    onChange(match ? { province: match } : { province: '', district: '', legacyProvince: province, legacyDistrict: district || legacyDistrict })
  }, [provinces.loading, provinces.error, province, provinceItem, provinceNames, district, legacyDistrict, onChange])

  useEffect(() => {
    if (!wardsReady || !district || wardNames.includes(district)) return
    const match = canonicalWard(wardNames, district)
    onChange(match ? { district: match } : { district: '', legacyDistrict: district })
  }, [wardsReady, wardNames, district, onChange])

  const provinceOptions = useMemo(() => toProvinceOptions(provinceNames), [provinceNames])
  const wardOptions = useMemo(() => toWardOptions(wardNames), [wardNames])
  const preview = composeFacilityAddress({ street, district, province })

  const handleProvinceChange = nextProvince => {
    onChange({
      province: nextProvince,
      district: '',
      legacyProvince: '',
      legacyDistrict: '',
    })
  }

  const handleDistrictChange = nextDistrict => {
    onChange({
      district: nextDistrict,
      legacyDistrict: '',
    })
  }

  const districtPlaceholder = !provinceItem
    ? 'Chọn tỉnh / thành phố trước'
    : wardsReady ? '— Chọn phường / xã —' : 'Đang tải phường / xã…'

  return (
    <div className="snx-addr-block">
      <div className="snx-addr-grid">
        <div className="snx-addr-field">
          <span id={provinceLabelId} className="snx-addr-label">
            Tỉnh / Thành phố *
          </span>
          <SearchableSelect
            id={`${baseId}-province`}
            ariaLabelledBy={provinceLabelId}
            value={province}
            options={provinceOptions}
            placeholder={provinces.loading ? 'Đang tải tỉnh / thành phố…' : '— Chọn tỉnh / thành phố —'}
            searchPlaceholder="Tìm tỉnh / thành phố…"
            emptyText="Không tìm thấy tỉnh / thành phố."
            disabled={disabled || provinces.loading || Boolean(provinces.error)}
            invalid={Boolean(errors.province)}
            onChange={handleProvinceChange}
          />
          {provinces.error && <span className="snx-addr-hint" role="alert">Không tải được danh sách tỉnh / thành phố: {provinces.error}</span>}
          {legacyProvince && !province && <span className="snx-addr-hint">Dữ liệu cũ: “{legacyProvince}” — vui lòng chọn lại theo danh mục mới.</span>}
        </div>

        <div className="snx-addr-field">
          <span id={districtLabelId} className="snx-addr-label">
            Phường / Xã *
          </span>
          <SearchableSelect
            id={`${baseId}-district`}
            ariaLabelledBy={districtLabelId}
            value={district}
            options={wardOptions}
            placeholder={districtPlaceholder}
            searchPlaceholder="Tìm phường / xã…"
            emptyText="Không tìm thấy phường / xã."
            disabled={disabled || !wardsReady}
            invalid={Boolean(errors.district)}
            onChange={handleDistrictChange}
          />
          {provinceItem && wards.error && <span className="snx-addr-hint" role="alert">Không tải được danh sách phường / xã: {wards.error}</span>}
          {legacyDistrict && !district && <span className="snx-addr-hint">Dữ liệu cũ: “{legacyDistrict}” — vui lòng chọn lại Phường / Xã.</span>}
        </div>
      </div>

      <label className="snx-addr-field">
        <span className="snx-addr-label">Số nhà, tên đường *</span>
        <input
          type="text"
          className="snx-input"
          value={street}
          maxLength={180}
          disabled={disabled}
          aria-invalid={Boolean(errors.street) || undefined}
          placeholder="Ví dụ: 123 Nguyễn Văn Linh"
          onChange={event => onChange({ street: event.target.value })}
        />
      </label>

      {preview && (
        <div className="snx-addr-preview" aria-live="polite">
          Địa chỉ đầy đủ: <strong>{preview}</strong>
        </div>
      )}
    </div>
  )
}
