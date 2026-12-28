# Khung giao diện dùng chung (Player · Chủ sân · Admin)

Cả 3 role dùng cùng một khung: sidebar 260px, thanh trên 60px, footer, thẻ tiêu đề trang.

| Thành phần | File | Dùng ở |
|---|---|---|
| Biến màu, kích thước, class `snx-*` | `src/styles/app-shell.css` | Mọi role |
| `AppSidebar`, `SidebarNav`, `AppTopbar`, `UserMenu`, `AppFooter`, `PageHeader` | `src/components/layout/AppShell.jsx` | Player, Chủ sân (Admin dùng `AppFooter`) |
| Sidebar & header Admin | `src/Admin/Layout/*` + `src/Admin/styles/admin-layout.css` (khối "Đồng bộ khung") | Admin |

## Quy ước cho trang mới

```jsx
import { PageHeader } from '../../components/layout/AppShell.jsx'

export default function MyPage() {
  return (
    <div className="snx-page">
      <PageHeader
        eyebrow="Nhãn nhỏ"
        eyebrowIcon="emoji_events"
        title="Tên trang"
        subtitle="Mô tả ngắn"
        actions={<button>…</button>}
      />
      {/* nội dung */}
    </div>
  )
}
```

- `snx-page`: lề 24px trên, 28px hai bên (16/12px trên điện thoại). Trang dạng form hẹp thêm `snx-page--narrow` (tối đa 1160px).
- Tiêu đề trang: font Outfit, 28px, đậm 800 (`snx-page-title`). Admin dùng `.admin-page-header` cùng kiểu.
- Tên trang trên thanh trên: Player sửa trong `PAGE_TITLES` (`src/Player/Layout/TopBar.jsx`), Chủ sân trong `getCurrentPageTitle` (`CourtOwnerLayout.jsx`), Admin lấy từ `adminMenu.js`.
- Thêm mục menu: Player `navItems` trong `TopSideBar.jsx`, Chủ sân `navItems` trong `CourtOwnerLayout.jsx`, Admin `adminMenu.js`.

## Hoa Tết rơi (Player · Chủ sân · Admin)

Trong dịp Tết, hoa đào và hoa mai rơi trên nền các trang của cả 3 khu, phía sau nội dung. Nút bông hoa trên thanh trên để bật tắt, chọn loại hoa và độ dày. Ngoài dịp Tết không có hoa và không có nút.

- Code: `src/components/tetFlowers/`, gắn trong `PlayerLayout.jsx` + `TopBar.jsx`, `CourtOwnerLayout.jsx`, `AdminLayout.jsx` + `AdminHeader.jsx` (lớp hoa + nút).
- Khoảng ngày dùng chung với đồ Tết của cóc: `TET_SEASON` trong `src/components/mascot/mascotConfig.js`.
- Lựa chọn lưu ở localStorage `sportnexus_tet_flowers`, dùng chung cho cả 3 khu trên cùng máy. Máy bật giảm chuyển động thì mặc định tắt.
- Canvas dùng `z-index: -1` trong `.sport-animated-bg` (Player, Chủ sân) và `.sn-admin`: không bỏ `isolation: isolate`, không đặt `z-index` cho `.snx-workspace` / `.snx-main`.
- Thử: `?hoaTet=1` ép hiện, `?hoaTet=0` ép ẩn (chỉ cho lần tải trang đó).
