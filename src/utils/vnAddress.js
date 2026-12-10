// Tiện ích địa chỉ cơ sở. Danh mục tỉnh / phường lấy từ API (GET /api/v1/master-data/provinces...),
// các hàm đối chiếu ở đây nhận danh sách tên do API trả về, không giữ danh mục cứng trong FE.

// Bỏ dấu tiếng Việt và đưa về chữ thường để tìm kiếm / đối chiếu không phân biệt dấu.
export const normalizeVi = value =>
  String(value || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim()

const normalizeAreaKey = value =>
  normalizeVi(value)
    .replace(/^\s*(thanh pho|tinh|tp\.?)\s*/, '')
    .replace(/[^a-z0-9]/g, '')

const stripWardPrefix = value =>
  String(value || '')
    .trim()
    .replace(/^(phường|xã|thị trấn|đặc khu|p\.|x\.|tt\.)\s+/i, '')
    .trim()

const stripProvincePrefix = value =>
  String(value || '')
    .trim()
    .replace(/^(thành phố|tỉnh|tp\.?)\s+/i, '')
    .trim()

// Cách viết tắt hay gặp trong dữ liệu cũ → khóa so khớp tên tỉnh (đã bỏ dấu, bỏ tiền tố)
const PROVINCE_ALIASES = {
  hcm: 'hochiminh',
  tphcm: 'hochiminh',
  hochiminhcity: 'hochiminh',
  saigon: 'hochiminh',
  sg: 'hochiminh',
  hn: 'hanoi',
  dn: 'danang',
  hp: 'haiphong',
  ct: 'cantho',
  thuathienhue: 'hue',
}

const PROVINCE_SEARCH_KEYWORDS = {
  hochiminh: 'hcm tphcm tp hcm sai gon saigon sg',
  hanoi: 'hn ha noi hanoi',
  danang: 'dn da nang danang',
  haiphong: 'hp hai phong haiphong',
  cantho: 'ct can tho cantho',
  hue: 'hue thua thien hue',
}

// Lựa chọn cho SearchableSelect từ danh sách tên của API
export const toProvinceOptions = names =>
  names.map(name => ({
    value: name,
    label: name,
    keywords: [stripProvincePrefix(name), PROVINCE_SEARCH_KEYWORDS[normalizeAreaKey(name)] || ''].filter(Boolean).join(' '),
  }))

export const toWardOptions = names => names.map(name => ({ value: name, label: name, keywords: stripWardPrefix(name) }))

// Tìm tên tỉnh trong danh mục khớp với chuỗi nhập (bỏ dấu, bỏ tiền tố, nhận viết tắt). Không khớp → ''.
export const canonicalProvince = (provinceNames, value) => {
  const key = normalizeAreaKey(value)
  if (!key) return ''
  const target = PROVINCE_ALIASES[key] || key
  return provinceNames.find(name => normalizeAreaKey(name) === target) || ''
}

// Tìm tên phường / xã trong danh mục của tỉnh khớp với chuỗi nhập. Nhiều kết quả trùng khi bỏ dấu → không đoán, trả ''.
export const canonicalWard = (wardNames, value) => {
  const raw = String(value || '').trim()
  if (!raw) return ''
  if (wardNames.includes(raw)) return raw

  const lower = raw.toLowerCase()
  const caseInsensitive = wardNames.find(ward => ward.toLowerCase() === lower)
  if (caseInsensitive) return caseInsensitive

  const single = list => (list.length === 1 ? list[0] : '')
  const noPrefixLower = stripWardPrefix(raw).toLowerCase()
  const accented = noPrefixLower && single(wardNames.filter(ward => stripWardPrefix(ward).toLowerCase() === noPrefixLower))
  if (accented) return accented

  const normFull = normalizeVi(raw)
  const unaccented = single(wardNames.filter(ward => normalizeVi(ward) === normFull))
  if (unaccented) return unaccented

  const normNoPrefix = normalizeVi(stripWardPrefix(raw))
  return (normNoPrefix && single(wardNames.filter(ward => normalizeVi(stripWardPrefix(ward)) === normNoPrefix))) || ''
}

export const composeFacilityAddress = ({ street, district, province }) => {
  const cleanStreet = String(street || '')
    .trim()
    .replace(/,+$/, '')
    .trim()
  return [cleanStreet, String(district || '').trim(), String(province || '').trim()].filter(Boolean).join(', ')
}

// BE trả địa chỉ tách 3 trường streetAddress + wardName + provinceName; các màn hình vẫn đọc address / district / province.
export const withLegacyAddress = facility =>
  facility && typeof facility === 'object' && 'streetAddress' in facility
    ? {
        ...facility,
        address: composeFacilityAddress({ street: facility.streetAddress, district: facility.wardName, province: facility.provinceName }),
        district: facility.wardName || '',
        province: facility.provinceName || '',
      }
    : facility

// Tách địa chỉ của cơ sở thành tỉnh / phường / số nhà để điền form.
// Chưa đối chiếu danh mục: FacilityAddressFields đối chiếu với API sau khi tải xong
// (tên không có trong danh mục thì chuyển sang "Dữ liệu cũ" để chọn lại).
export const parseFacilityAddress = ({ address, province, district } = {}) => {
  const parts = String(address || '')
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
  let resolvedProvince = String(province || '').trim()
  let resolvedDistrict = String(district || '').trim()
  const streetParts = [...parts]
  const sameProvince = (a, b) => {
    const ka = normalizeAreaKey(a)
    const kb = normalizeAreaKey(b)
    return Boolean(ka) && (PROVINCE_ALIASES[ka] || ka) === (PROVINCE_ALIASES[kb] || kb)
  }

  // Không có tỉnh / phường riêng: suy từ cuối chuỗi địa chỉ "số nhà, phường, tỉnh"
  if (!resolvedProvince && streetParts.length >= 2) resolvedProvince = streetParts[streetParts.length - 1]
  const endsWithProvince = streetParts.length > 0 && sameProvince(streetParts[streetParts.length - 1], resolvedProvince)
  if (endsWithProvince) streetParts.pop()
  if (!resolvedDistrict && endsWithProvince && streetParts.length >= 2) resolvedDistrict = streetParts[streetParts.length - 1]
  if (streetParts.length && resolvedDistrict && normalizeVi(streetParts[streetParts.length - 1]) === normalizeVi(resolvedDistrict)) streetParts.pop()

  return {
    province: resolvedProvince,
    district: resolvedDistrict,
    street: streetParts.join(', '),
    legacyProvince: '',
    legacyDistrict: '',
  }
}

// Form chỉ giữ tên đã có trong danh mục API (FacilityAddressFields xóa tên không khớp), nên chỉ cần kiểm tra đủ 3 phần.
export const validateFacilityAddress = ({ province, district, street }) => {
  if (!String(province || '').trim()) return 'Vui lòng chọn Tỉnh / Thành phố.'
  if (!String(district || '').trim()) return 'Vui lòng chọn Phường / Xã.'
  if (!String(street || '').trim()) return 'Vui lòng nhập số nhà, tên đường.'
  return ''
}
