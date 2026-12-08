# 📱 HƯỚNG DẪN & KẾ HOẠCH CHUYỂN ĐỔI LIFEHUB TỪ WEB THÀNH MOBILE APP

> **Tài liệu thiết kế kỹ thuật và lộ trình triển khai ứng dụng di động cho dự án LifeHub**  
> *Ngày kiểm tra & khởi tạo: 18/10/2026*

---

## 📌 PHẦN 1: KẾT QUẢ RÀ SOÁT DỰ ÁN HIỆN TẠI

### 1. Hiện trạng kiến trúc dự án
Dự án **LifeHub - Quản lý đời sống cá nhân** hiện được tổ chức theo mô hình Client - Server tách biệt:
* **Frontend (`client/`)**:
  * Công nghệ: **React 18** + **Vite 6** (Single Page Application).
  * Giao diện: Thiết kế thuần **Vanilla CSS** hiện đại, chuẩn Design System (CSS variables, Dark/Light mode, hiệu ứng glassmorphism, micro-animations).
  * Độ tương thích di động: Đã có sẵn thẻ viewport chuẩn và các media query responsive cho màn hình nhỏ (`@media (max-width: 1024px)` với thanh sidebar dạng trượt / drawer).
  * Định tuyến: `react-router-dom` v6.
* **Backend (`server/`)**:
  * Công nghệ: **Node.js** + **Express 4.21** + **SQLite** tích hợp (`--experimental-sqlite`).
  * Giao thức: RESTful API với JSON, xác thực Bearer JWT token.
  * CORS: Đã được cấu hình mở (`origin: '*'`), **rất thuận lợi khi giao tiếp từ Mobile App**.

### 2. Điểm cốt lõi cần điều chỉnh khi lên Mobile
* **URL gọi API**:
  * Trên Web chạy localhost, frontend dùng đường dẫn tương đối `/api` (được proxy qua Vite).
  * Khi đóng gói sang Mobile App (Android/iOS), ứng dụng chạy trong WebView local (`http://localhost` hoặc `capacitor://localhost`). Đường dẫn `/api` tương đối sẽ **không hoạt động** nếu không chỉ định rõ địa chỉ máy chủ backend.
  * **Giải pháp đã xử lý**: Tệp `client/src/services/api.js` đã được nâng cấp để đọc biến môi trường `VITE_API_BASE_URL`. Khi đóng gói Mobile, bạn chỉ cần chỉ định địa chỉ IP máy chủ (ví dụ `http://10.0.2.2:5000` cho máy ảo hoặc `http://192.168.x.x:5000` cho điện thoại thật).

---

## 💻 PHẦN 2: BÁO CÁO KIỂM TRA CÔNG CỤ TRÊN MÁY TÍNH

Đã thực hiện kiểm tra tự động hệ thống thực tế trên máy tính của bạn:

| Công cụ | Trạng thái hiện tại | Đánh giá & Khuyến nghị |
| :--- | :--- | :--- |
| **Hệ điều hành** | Windows 11 (NT 10.0.26200) | ✔ Rất tốt, tương thích hoàn hảo. |
| **Node.js & npm** | Node `v23.3.0` / npm `11.14.1` | ✔ Đạt chuẩn cao, tương thích tốt với các thư viện Mobile CLI. |
| **Git** | `2.53.0.windows.2` | ✔ Đã có sẵn. |
| **Android Studio** | Đã cài tại `C:\Program Files\Android\Android Studio` | ✔ Tuyệt vời, đã có sẵn phần mềm cốt lõi. |
| **Android SDK** | Đã có tại `C:\Users\ASUS\AppData\Local\Android\Sdk` | ✔ Đã cài sẵn `platforms/android-36`, `build-tools` 35, 36, 37. |
| **Java / JDK** | Hệ thống nhận `Java 1.8 (Java 8)`<br>**`JAVA_HOME` đang TRỐNG** | ⚠️ **CẦN SỬA**: Gradle Android yêu cầu **JDK 17 hoặc JDK 21**. Trong Android Studio đã có sẵn OpenJDK 21 tại: `C:\Program Files\Android\Android Studio\jbr`. Chỉ cần cấu hình lại biến môi trường. |
| **Biến ANDROID_HOME** | Đang **TRỐNG** | ⚠️ **CẦN SỬA**: Cần trỏ đến `C:\Users\ASUS\AppData\Local\Android\Sdk`. |
| **Công cụ adb (Android Debug Bridge)** | Chưa có trong biến `Path` | ⚠️ **CẦN SỬA**: Thêm thư mục `platform-tools` vào Path. |

---

## ⚙️ PHẦN 3: HƯỚNG DẪN CẤU HÌNH BIẾN MÔI TRƯỜNG (LÀM TRƯỚC TIÊN)

Để máy tính sẵn sàng biên dịch (build) mã nguồn sang Android APK mà không gặp lỗi JDK hay Gradle, bạn chỉ cần cấu hình theo 1 trong 2 cách sau:

### Cách 1: Thiết lập tự động vĩnh viễn bằng PowerShell (Khuyên dùng)
Mở **PowerShell (Run as Administrator)** và dán đoạn lệnh sau:

```powershell
# 1. Cấu hình JAVA_HOME trỏ vào JDK 21 của Android Studio
[System.Environment]::SetEnvironmentVariable("JAVA_HOME", "C:\Program Files\Android\Android Studio\jbr", "User")

# 2. Cấu hình ANDROID_HOME
[System.Environment]::SetEnvironmentVariable("ANDROID_HOME", "C:\Users\ASUS\AppData\Local\Android\Sdk", "User")

# 3. Thêm Java và Android platform-tools vào biến PATH
$currentPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
$newEntries = "C:\Program Files\Android\Android Studio\jbr\bin;C:\Users\ASUS\AppData\Local\Android\Sdk\platform-tools"
if ($currentPath -notlike "*Android Studio\jbr\bin*") {
    [System.Environment]::SetEnvironmentVariable("Path", "$newEntries;$currentPath", "User")
}

Write-Host ">>> Đã cấu hình thành công biến môi trường cho Android & Java!" -ForegroundColor Green
```

### Cách 2: Thiết lập thủ công qua giao diện Windows
1. Nhấn phím `Windows` gõ **env** và chọn **Edit the system environment variables**.
2. Bấm nút **Environment Variables...** ở góc dưới.
3. Trong mục **User variables for ASUS**, bấm **New...**:
   * Variable name: `JAVA_HOME`
   * Variable value: `C:\Program Files\Android\Android Studio\jbr`
4. Bấm **New...** lần nữa:
   * Variable name: `ANDROID_HOME`
   * Variable value: `C:\Users\ASUS\AppData\Local\Android\Sdk`
5. Tìm biến `Path` trong danh sách, chọn **Edit...** -> bấm **New** và thêm 2 dòng:
   * `C:\Program Files\Android\Android Studio\jbr\bin`
   * `C:\Users\ASUS\AppData\Local\Android\Sdk\platform-tools`
6. Bấm **OK** để lưu lại.

---

## 🚀 PHẦN 4: LỰA CHỌN CÔNG NGHỆ CHUYỂN ĐỔI WEB THÀNH MOBILE

### Lựa chọn tối ưu nhất: **Capacitor (phiên bản mới nhất)**
Dự án LifeHub hiện tại là web React + CSS đã hoàn thiện. Giải pháp tốt nhất là sử dụng **Capacitor**:
* **Tái sử dụng 100% mã nguồn**: Giữ nguyên toàn bộ React component, CSS giao diện, Hooks, context, biểu đồ, router.
* **Thời gian chuyển đổi cực nhanh**: Chỉ mất từ 10 - 15 phút là đã có project Android Studio sẵn sàng chạy APK.
* **Hỗ trợ truy cập phần cứng di động**: Thông qua hệ sinh thái plugin chính hãng:
  * Thông báo nhắc nhở việc/thói quen (`@capacitor/local-notifications`)
  * Thông báo đẩy server (`@capacitor/push-notifications`)
  * Phản hồi xúc giác rung (`@capacitor/haptics`)
  * Trạng thái mạng (`@capacitor/network`)
  * Đăng nhập vân tay/FaceID (`@capacitor-community/biometric-auth`)
  * Lưu trữ bảo mật an toàn (`@capacitor/preferences`)

*(Lưu ý: Nếu dùng React Native hoặc Flutter, bạn sẽ phải viết lại 100% giao diện JSX sang `<View>`, `<Text>`, viết lại toàn bộ CSS variables và cấu trúc định tuyến, tốn hàng tuần đến hàng tháng phát triển).*

---

## 🛠️ PHẦN 5: LỘ TRÌNH 7 BƯỚC CHUYỂN ĐỔI SANG MOBILE APP

### Bước 1: Kiểm tra lại môi trường bằng script có sẵn
Trong thư mục dự án, chạy script chẩn đoán đã được tạo sẵn:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\check-and-setup-mobile.ps1
```

### Bước 2: Cài đặt Capacitor vào thư mục `client`
Mở terminal và di chuyển vào thư mục `client`:
```bash
cd c:\quanlydoisongcanhan\client
npm install @capacitor/core @capacitor/cli @capacitor/android
```

### Bước 3: Khởi tạo cấu hình Capacitor
Chạy lệnh khởi tạo:
```bash
npx cap init LifeHub com.lifehub.app --web-dir dist
```
Lệnh này sẽ tạo ra tệp `capacitor.config.json` (hoặc `capacitor.config.ts`) trong thư mục `client`.

### Bước 4: Cấu hình địa chỉ kết nối API cho Mobile
Tạo tệp `.env.production` trong thư mục `client` với nội dung:
* **Nếu chạy trên Android Emulator (máy ảo)**:
  ```env
  VITE_API_BASE_URL=http://10.0.2.2:5000
  ```
  *(Địa chỉ `10.0.2.2` là alias đặc biệt của Android Emulator để trỏ về `localhost` của máy tính).*

* **Nếu chạy trên điện thoại thật (cùng mạng Wi-Fi với máy tính)**:
  ```env
  VITE_API_BASE_URL=http://192.168.1.XX:5000
  ```
  *(Thay `192.168.1.XX` bằng địa chỉ IPv4 máy tính của bạn thông qua lệnh `ipconfig`).*

* **Nếu đã deploy backend lên Cloud (Render/Railway/VPS)**:
  ```env
  VITE_API_BASE_URL=https://api-lifehub.yourdomain.com
  ```

### Bước 5: Build ứng dụng React và thêm nền tảng Android
```bash
# Build mã nguồn web sang thư mục dist
npm run build

# Tạo dự án native Android
npx cap add android
```
Thư mục `client/android/` sẽ được tự động tạo với toàn bộ cấu trúc dự án Gradle chuẩn của Android Studio.

### Bước 6: Đồng bộ mã nguồn mỗi khi có thay đổi
Bất cứ khi nào bạn sửa code giao diện hoặc logic trong `src/`:
```bash
npm run build
npx cap sync android
```

### Bước 7: Mở dự án trong Android Studio & Chạy / Build APK
Chạy lệnh để tự động mở dự án trong Android Studio:
```bash
npx cap open android
```
Trong giao diện Android Studio:
1. Đợi Gradle đồng bộ (Sync) lần đầu hoàn tất.
2. Bấm nút **Run (tam giác xanh ▶)** để chạy trên máy ảo hoặc điện thoại Android cắm cáp USB (đã bật chế độ USB Debugging).
3. Để xuất file `.apk` cài đặt trực tiếp vào điện thoại:
   * Vào menu: **Build** -> **Build Bundle(s) / APK(s)** -> **Build APK(s)**.
   * File `.apk` hoàn chỉnh sẽ nằm tại:  
     `client/android/app/build/outputs/apk/debug/app-debug.apk`

---

## 📱 PHẦN 6: CÁC TINH CHỈNH TỐI ƯU TRẢI NGHIỆM MOBILE (UX/UI)

### 1. Xử lý vùng an toàn tai thỏ (Safe Area)
Để thanh header và footer không bị chìm vào phần viền khuyết màn hình (notch) hoặc thanh điều hướng cử chỉ của điện thoại:
Thêm thuộc tính `viewport-fit=cover` vào thẻ `<meta name="viewport">` trong `client/index.html`:
```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
```
Và trong CSS `index.css`:
```css
body {
  padding-top: env(safe-area-inset-top);
  padding-bottom: env(safe-area-inset-bottom);
}
```

### 2. Xử lý nút Back vật lý trên Android
Cài plugin `@capacitor/app`:
```bash
npm install @capacitor/app
```
Trong `client/src/App.jsx`, lắng nghe sự kiện nút quay lại của điện thoại để điều hướng lùi trang thay vì thoát ứng dụng ngay lập tức:
```jsx
import { App as CapApp } from '@capacitor/app';
import { useNavigate } from 'react-router-dom';

// Trong App component:
const navigate = useNavigate();
useEffect(() => {
  const backHandler = CapApp.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) {
      window.history.back();
    } else {
      CapApp.exitApp();
    }
  });
  return () => {
    backHandler.then(h => h.remove());
  };
}, [navigate]);
```

### 3. Tích hợp thông báo nhắc nhở công việc (Local Notifications)
Khi người dùng đặt nhắc hẹn công việc hoặc thói quen, ứng dụng có thể phát thông báo chuông/rung ngay cả khi tắt màn hình:
```bash
npm install @capacitor/local-notifications
```
Khởi tạo thông báo:
```javascript
import { LocalNotifications } from '@capacitor/local-notifications';

await LocalNotifications.requestPermissions();
await LocalNotifications.schedule({
  notifications: [
    {
      title: 'Nhắc nhở LifeHub',
      body: 'Đã đến giờ hoàn thành thói quen: Đọc sách 15 phút!',
      id: 1,
      schedule: { at: new Date(Date.now() + 1000 * 60 * 30) }, // 30 phút sau
      sound: 'default'
    }
  ]
});
```

---

## 🎯 KẾT LUẬN & BƯỚC TIẾP THEO

Máy tính của bạn **đã có sẵn hơn 80% công cụ nặng nhất** (Android Studio, Android SDK 35/36, OpenJDK 21, Node.js 23).  
Bạn chỉ cần:
1. Chạy lệnh cập nhật biến môi trường `JAVA_HOME` và `ANDROID_HOME` (Phần 3).
2. Chạy thử các lệnh cài đặt và khởi tạo Capacitor trong `client/` (Phần 5).
3. Biên dịch và trải nghiệm LifeHub trực tiếp trên thiết bị di động!
