import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'

test('Địa chỉ hành chính Việt Nam 2025 và đồng bộ form cơ sở', async t => {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  })

  try {
    const vnAddress = await server.ssrLoadModule('/src/utils/vnAddress.js')
    const ssMod = await server.ssrLoadModule('/src/components/common/SearchableSelect.jsx')
    const addrMod = await server.ssrLoadModule('/src/components/common/FacilityAddressFields.jsx')
    const dialogMod = await server.ssrLoadModule('/src/Admin/Facilities/FacilityDialogs.jsx')

    const SearchableSelect = ssMod.default || ssMod.SearchableSelect
    const FacilityAddressFields = addrMod.default || addrMod.FacilityAddressFields
    const { FacilityFormDialog } = dialogMod

    const hcm = 'Thành phố Hồ Chí Minh'
    const hn = 'Thành phố Hà Nội'
    // Danh mục mẫu thay cho dữ liệu GET /api/v1/master-data/provinces và /wards
    const provinceNames = [hn, hcm, 'Thành phố Đà Nẵng', 'Tỉnh Lạng Sơn']
    const hcmWardNames = ['Phường Sài Gòn', 'Phường Bến Thành', 'Xã Thanh An', 'Xã Thạnh An']
    const langSonWardNames = ['Xã Bắc Sơn', 'Xã Hưng Vũ']
    const sampleHcmWard = hcmWardNames[0]

    await t.test('canonicalProvince đối chiếu theo danh mục API, nhận viết tắt và bỏ dấu', () => {
      assert.equal(vnAddress.canonicalProvince(provinceNames, hcm), hcm)
      assert.equal(vnAddress.canonicalProvince(provinceNames, 'TP.HCM'), hcm)
      assert.equal(vnAddress.canonicalProvince(provinceNames, 'tp hcm'), hcm)
      assert.equal(vnAddress.canonicalProvince(provinceNames, 'Hà Nội'), hn)
      assert.equal(vnAddress.canonicalProvince(provinceNames, 'ha noi'), hn)
      assert.equal(vnAddress.canonicalProvince(provinceNames, 'Quận 1'), '')
      assert.equal(vnAddress.canonicalProvince([], hcm), '')
      assert.equal(vnAddress.toProvinceOptions(provinceNames).length, provinceNames.length)
      assert.match(vnAddress.toProvinceOptions([hcm])[0].keywords, /tphcm/)
    })

    await t.test('canonicalWard phân biệt đúng phường/xã trùng âm', () => {
      assert.equal(vnAddress.canonicalWard(hcmWardNames, sampleHcmWard), sampleHcmWard)
      assert.equal(vnAddress.canonicalWard(hcmWardNames, 'Xã Thanh An'), 'Xã Thanh An')
      assert.equal(vnAddress.canonicalWard(hcmWardNames, 'Xã Thạnh An'), 'Xã Thạnh An')
      // Bỏ dấu thì trùng 2 xã: không đoán
      assert.equal(vnAddress.canonicalWard(hcmWardNames, 'Xa Thanh An'), '')
      assert.equal(vnAddress.canonicalWard(hcmWardNames, 'phường bến thành'), 'Phường Bến Thành')
      assert.equal(vnAddress.canonicalWard(langSonWardNames, 'Bắc Sơn'), 'Xã Bắc Sơn')
      assert.equal(vnAddress.canonicalWard(hcmWardNames, 'Xã Bắc Sơn'), '')
    })

    await t.test('parseFacilityAddress tách địa chỉ chuẩn và xử lý dữ liệu cũ không gộp trùng', () => {
      const parsedStandard = vnAddress.parseFacilityAddress({
        address: `123 Nguyễn Huệ, ${sampleHcmWard}, ${hcm}`,
        province: hcm,
        district: sampleHcmWard,
      })
      assert.equal(parsedStandard.province, hcm)
      assert.equal(parsedStandard.district, sampleHcmWard)
      assert.equal(parsedStandard.street, '123 Nguyễn Huệ')

      const parsedInferred = vnAddress.parseFacilityAddress({
        address: `45 Lê Lợi, ${sampleHcmWard}, ${hcm}`,
        province: '',
        district: '',
      })
      assert.equal(parsedInferred.province, hcm)
      assert.equal(parsedInferred.district, sampleHcmWard)
      assert.equal(parsedInferred.street, '45 Lê Lợi')

      // Dữ liệu cũ giữ nguyên tên để form đối chiếu với danh mục API sau khi tải
      const parsedLegacy = vnAddress.parseFacilityAddress({
        address: '100 Pasteur, Phường Bến Nghé, Quận 1, TP.HCM',
        province: 'TP.HCM',
        district: 'Quận 1',
      })
      assert.equal(parsedLegacy.province, 'TP.HCM')
      assert.equal(parsedLegacy.district, 'Quận 1')
      assert.equal(parsedLegacy.street, '100 Pasteur, Phường Bến Nghé')
    })

    await t.test('composeFacilityAddress và validateFacilityAddress bắt buộc chọn đủ 3 phần', () => {
      assert.equal(
        vnAddress.composeFacilityAddress({ street: '123 Nguyễn Huệ', district: sampleHcmWard, province: hcm }),
        `123 Nguyễn Huệ, ${sampleHcmWard}, ${hcm}`,
      )
      assert.notEqual(vnAddress.validateFacilityAddress({ province: '', district: '', street: '123' }), '')
      assert.notEqual(vnAddress.validateFacilityAddress({ province: hcm, district: '', street: '123' }), '')
      assert.notEqual(vnAddress.validateFacilityAddress({ province: hcm, district: sampleHcmWard, street: '   ' }), '')
      assert.equal(vnAddress.validateFacilityAddress({ province: hcm, district: sampleHcmWard, street: '123 Nguyễn Huệ' }), '')
    })

    await t.test('SSR render SearchableSelect, FacilityAddressFields và FacilityFormDialog', () => {
      const ssHtml = renderToString(
        createElement(SearchableSelect, {
          value: hcm,
          options: vnAddress.toProvinceOptions(provinceNames),
          onChange: () => {},
          placeholder: 'Chọn tỉnh/thành phố',
          searchPlaceholder: 'Tìm tỉnh/thành phố...',
        }),
      )
      assert.match(ssHtml, /aria-haspopup="listbox"/)
      assert.match(ssHtml, /aria-expanded="false"/)
      assert.match(ssHtml, /Thành phố Hồ Chí Minh/)

      const fieldsHtml = renderToString(
        createElement(FacilityAddressFields, {
          province: hcm,
          district: sampleHcmWard,
          street: '99 Trần Hưng Đạo',
          onChange: () => {},
        }),
      )
      assert.match(fieldsHtml, /Tỉnh \/ Thành phố/)
      assert.match(fieldsHtml, /Phường \/ Xã/)
      assert.match(fieldsHtml, /Số nhà, tên đường/)
      assert.match(fieldsHtml, /Địa chỉ đầy đủ:/)
      assert.match(fieldsHtml, /99 Trần Hưng Đạo/)

      const legacyHtml = renderToString(
        createElement(FacilityAddressFields, {
          province: '',
          district: '',
          street: '100 Pasteur',
          legacyProvince: 'TP.HCM cũ',
          legacyDistrict: 'Quận 1',
          onChange: () => {},
        }),
      )
      assert.match(legacyHtml, /Dữ liệu cũ:.*TP\.HCM cũ/)
      assert.match(legacyHtml, /Dữ liệu cũ:.*Quận 1/)

      const dialogHtml = renderToString(
        createElement(FacilityFormDialog, {
          facility: {
            id: 'fac-1',
            name: 'Sân Cầu Lông Demo',
            address: `99 Trần Hưng Đạo, ${sampleHcmWard}, ${hcm}`,
            province: hcm,
            district: sampleHcmWard,
            latitude: 10.77,
            longitude: 106.69,
            images: [],
            amenityIds: [],
            amenities: [],
          },
          onClose: () => {},
          onDone: () => {},
        }),
      )
      assert.match(dialogHtml, /Chỉnh sửa cơ sở/)
      assert.match(dialogHtml, /Tỉnh \/ Thành phố/)
      assert.match(dialogHtml, /Phường \/ Xã/)
      assert.match(dialogHtml, /Số nhà, tên đường/)
      assert.doesNotMatch(dialogHtml, />\s*(Active|Inactive|Pending|Confirmed|Completed|Draft|Court Owner|Verified|Select|Showing)\s*</)
    })
  } finally {
    await server.close()
  }
})
