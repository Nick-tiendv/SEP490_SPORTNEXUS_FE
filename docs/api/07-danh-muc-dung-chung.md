# 7. Danh mục dùng chung

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/master-data/sports | Danh sách môn thể thao |
| GET | /api/v1/master-data/amenities | Danh sách tiện ích |

## 7.1. Danh sách môn thể thao

| **Endpoint** | **GET /api/v1/master-data/sports** |
|---|---|
| **Chức năng** | Danh sách môn thể thao |
| **Mục đích** | Danh sách môn thể thao. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ SportCategoryResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| rulesDescription | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |

## 7.2. Danh sách tiện ích

| **Endpoint** | **GET /api/v1/master-data/amenities** |
|---|---|
| **Chức năng** | Danh sách tiện ích |
| **Mục đích** | Danh sách tiện ích. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ AmenityResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| iconCode | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
