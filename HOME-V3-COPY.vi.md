# Nội dung trang chủ Yana V3

## Dành cho Claude khi đưa chữ vào giao diện

Dùng nguyên văn nội dung từ phần **Đầu trang** trở xuống. Tên các phần trong tài liệu là chỉ dẫn đặt nội dung. Giữ các liên kết điều hướng, pháp lý và ngôn ngữ đang hoạt động. Dùng bản tiếng Việt này làm gốc cho các bản dịch và cập nhật nguồn sinh footer khi dựng lại trang. Các liên kết `docs/` trong tài liệu trỏ tới các trang cùng thư mục với `home-v3.html`.

Hai sản phẩm chủ lực là `yana-rt` và Yana Studio. Bản tải cho Mac gồm IDE Yana Studio và app Yana viết bằng Swift với giao diện SwiftUI. Wheelbot xuất hiện sau hai sản phẩm với tư cách dự án phần cứng thử nghiệm.

Demo là tình huống minh họa với một tệp CSV. Giữ cùng một ví dụ giữa demo, IDE, app Mac và phần giải thích `yana-rt`.

## Đầu trang

**Tiêu đề tab**  
Yana · IDE, ứng dụng Mac và runtime cho AI

**Mô tả trang**  
Mở dự án trong Yana Studio để đọc code, tìm lỗi và xem đề xuất sửa. `yana-rt` kiểm tra quyền khi AI yêu cầu dùng công cụ. Tải IDE và app Yana trong cùng một gói cho Mac.

**Tiêu đề chính**

# Từ bài test lỗi đến bản sửa

Mở dự án trong Yana Studio, đưa lỗi cho AI và xem nó đề xuất sửa dòng nào. Khi AI yêu cầu ghi tệp hoặc chạy lệnh, `yana-rt` kiểm tra quyền. Nếu cần quyết định của bạn, thao tác sẽ chờ.

[Thử một lượt sửa lỗi](#live-demo) · [Tải Yana cho Mac](docs/download-v3.html)

<a id="live-demo"></a>

## Demo tương tác

### Sửa lỗi nhập danh sách sản phẩm

Một dòng trống làm dừng lần nhập. Xem bản sửa Yana đề xuất, rồi quyết định có cho cập nhật tệp mẫu hay không.

**Yêu cầu**  
Sửa lỗi nhập sản phẩm khi tệp CSV có dòng trống.

**Thay đổi đề xuất**  
`import-csv.js` · bỏ qua dòng trống trước khi nhập.

**Trước**  
`const rows = csv.split('\n').slice(1);`

**Sau**  
`const rows = csv.split('\n').slice(1).filter((row) => row.trim());`

**Quyền được yêu cầu**  
Ghi thay đổi vào `import-csv.js` trong dự án mẫu.

| Tình huống | Trạng thái | Nội dung hiển thị |
| --- | --- | --- |
| Khi mở demo | Chờ bạn duyệt | Lần nhập dừng ở dòng 4 vì dòng đó trống. |
| Bấm **Duyệt bản sửa** | Đã duyệt | Đã bỏ qua dòng trống. Cả 3 sản phẩm đã vào danh sách. |
| Bấm **Chặn** | Đã chặn | Bản sửa bị chặn. Lần nhập vẫn dừng ở dòng 4. |

**Chi tiết thay đổi**  
Tệp · Trước và sau khi sửa · Quyết định

**Ghi chú dưới demo**  
Demo mô phỏng trong trình duyệt bằng một tệp CSV mẫu.

**Nút đặt lại**  
Thử lại

## Yana Studio

### Mở đúng dự án, ở đúng chỗ bạn đang làm việc

Trên Mac, Yana có hai ứng dụng trong cùng một gói tải. Bạn có thể bắt đầu bằng một cuộc trò chuyện, rồi mở thư mục đang làm trong IDE để xem code và đi tiếp.

**IDE Yana Studio**  
Trình soạn mã dựa trên Code-OSS. Mở thư mục dự án, đọc code cạnh khung chat và xem kết quả trong terminal mà vẫn ở cùng cửa sổ.

**App Yana cho Mac**  
Ứng dụng viết bằng Swift với giao diện SwiftUI. Dùng để trò chuyện với AI, mở lại dự án và xem những yêu cầu đang chờ bạn duyệt.

[Khám phá Yana Studio](docs/studio-v3.html) · [Xem bản phát hành cho Mac](https://github.com/Horonomos-laps/Yana-studio/releases/latest)

## `yana-rt`

### Điều gì xảy ra trước khi AI sửa một tệp?

Khi AI muốn dùng công cụ, `yana-rt` kiểm tra thao tác và phạm vi được phép. Một yêu cầu có thể được cho qua, bị chặn hoặc dừng để bạn quyết định. Sau đó, bạn có thể xem lại thao tác và kết quả trong nhật ký.

**Xem AI định làm gì**  
Đọc tệp, ghi tệp và chạy lệnh là những thao tác khác nhau. Runtime kiểm tra yêu cầu theo quyền được cấp cho từng thao tác.

**Quyết định ở bước cần duyệt**  
Xem công cụ được yêu cầu và tệp hoặc lệnh liên quan trước khi trả lời.

**Xem lại sau khi xong việc**  
Đối chiếu yêu cầu, quyết định và kết quả trong bản ghi.

[Tìm hiểu `yana-rt`](docs/runtime-v3.html) · [Đọc cách kiểm tra quyền trên GitHub](https://github.com/Horonomos-laps/Yana-AI#how-it-works)

## Câu chuyện phát triển

### Vì sao tôi xây runtime

Khi xây Yana, tôi gặp một vấn đề: có những hook trông đúng khi đọc mã, nhưng lại không chạy lúc agent làm việc. Tôi bắt đầu tập trung vào bước ngay trước khi AI thực thi. Tôi cần thấy thao tác nào sắp xảy ra, nó được phép đi tới đâu và khi nào phải dừng lại hỏi tôi. `yana-rt` xử lý bước đó. Studio đưa bước kiểm tra vào ngay nơi tôi đọc code và sửa lỗi.

[Đọc nhật ký phát triển của Yana](https://github.com/Horonomos-laps/Yana-AI/blob/main/JOURNEY.md)

## Dự án thử nghiệm

### Wheelbot — khi một lệnh có thể làm robot di chuyển

Wheelbot là dự án robot thử nghiệm dùng ESP32-S3. GitHub có firmware, bản thiết kế khung in 3D và bộ điều khiển web. Tài liệu dự án ghi nhận firmware đã biên dịch được. Mốc tiếp theo là lắp và thử robot vật lý.

[Xem bản thiết kế Wheelbot](https://github.com/Horonomos-laps/yana-wheelbot#yana-wheelbot)

## Cuối trang

### Mở dự án đầu tiên trong Yana

Một gói tải gồm app Yana và IDE Yana Studio dành cho Mac dùng chip Apple, chạy macOS 14 trở lên.

[Tải Yana cho Mac](docs/download-v3.html) · [Xem mã nguồn `yana-rt`](https://github.com/Horonomos-laps/Yana-AI)

**Một câu dưới logo ở footer**  
Yana phát triển `yana-rt` và Yana Studio cho công việc với AI trên máy của bạn.
