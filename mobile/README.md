# خانه هوشمند رضا

اپلیکیشن موبایل کامل برای کنترل و مانیتورینگ سیستم IoT مبتنی بر ESP32.

## 📱 مشخصات فنی

- **فریمورک:** React Native با Expo SDK 51
- **زبان:** TypeScript (strict mode)
- **پایگاه داده:** SQLite (expo-sqlite)
- **نمودارها:** react-native-svg
- **حالت آفلاین:** کاملاً بدون نیاز به اینترنت

## 🔧 سخت‌افزار

- **برورد:** ESP32-WROOM-32
- **سنسور:** DHT11 (دما و رطوبت)
- **رله:** تک‌کاناله (Active-Low پیش‌فرض)
- **نمایشگر:** OLED SSD1306 (I2C, آدرس 0x3C)
- **شبکه:** Access Point محلی (192.168.4.1:80)

## 📂 ساختار پروژه

```
reza-smart-home/
├── firmware/
│   └── reza_smart_home.ino      # کد Arduino ESP32
├── mobile/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.ts        # REST API client
│   │   ├── hooks/
│   │   │   └── usePolling.ts    # Hook برای polling
│   │   ├── screens/
│   │   │   ├── DashboardScreen.tsx
│   │   │   ├── RelayControlScreen.tsx
│   │   │   └── HistoryScreen.tsx
│   │   ├── utils/
│   │   │   ├── database.ts      # SQLite layer
│   │   │   ├── analysis.ts      # توابع تحلیل آماری
│   │   │   └── settings.ts      # تنظیمات
│   │   ├── navigation/
│   │   │   └── index.tsx        # Navigation
│   │   └── index.ts             # Entry point
│   ├── test/
│   │   ├── analysis.test.ts
│   │   └── client.test.ts
│   ├── package.json
│   ├── app.json
│   └── tsconfig.json
└── README.md
```

## 🚀 نصب و راه‌اندازی

### پیش‌نیازها

- **macOS** روی Apple Silicon (M1/M2/M3)
- **Node.js** نسخه 18 یا بالاتر
- **Yarn** یا **npm**
- **Arduino IDE** برای firmware
- **Expo CLI:** `npm install -g expo-cli`

### ۱. نصب firmware روی ESP32

#### نصب کتابخانه‌های Arduino

1. Arduino IDE را باز کنید
2. به **Sketch → Include Library → Manage Libraries** بروید
3. کتابخانه‌های زیر را نصب کنید:
   - `DHT sensor library` توسط Adafruit
   - `U8g2` توسط oliver
   - `ArduinoJson` نسخه 7.x

#### آپلود firmware

1. فایل `firmware/reza_smart_home.ino` را در Arduino IDE باز کنید
2. برد را انتخاب کنید: **Tools → Board → ESP32 Arduino → ESP32 WROOM Module**
3. پورت COM مربوطه را انتخاب کنید
4. دکمه **Upload** (فلش →) را بزنید

#### اتصال به WiFi

پس از آپلود، ESP32 یک Access Point ایجاد می‌کند:
- **SSID:** `RezaSmartHome`
- **رمز:** `12345678`
- **IP:** `192.168.4.1`

### ۲. نصب اپلیکیشن موبایل

```bash
cd mobile
npm install
# یا
yarn install
```

### ۳. اجرای Development Build (برای تست روی گوشی واقعی)

```bash
# ساخت Development Build
expo run:android

# یا برای iOS
expo run:ios
```

### ۴. ساخت APK مستقل (برای نصب دائم)

```bash
cd mobile

# ساخت Build نهایی
cd android
./gradlew assembleRelease

# APK در مسیر زیر خواهد بود:
# android/app/build/outputs/apk/release/app-release.apk
```

**نصب روی گوشی:**

1. فایل APK را به گوشی منتقل کنید
2. در تنظیمات گوشی، **Install from Unknown Sources** را فعال کنید
3. فایل APK را نصب کنید

### ۵. اجرای اپ در حالت Development

```bash
cd mobile
npm start
# یا
yarn start
```

سپس QR Code را با اپ **Expo Go** اسکن کنید (فقط برای توسعه).

## 🧪 تست

### اجرای تست‌های Unit

```bash
cd mobile
npm test
```

### تست API با curl

```bash
# دریافت وضعیت
curl http://192.168.4.1/api/status

# کنترل رله (روشن)
curl -X POST http://192.168.4.1/api/relay   -H "Content-Type: application/json"   -d '{"mode":"MANUAL","relay":"ON"}'

# تنظیم آستانه دما
curl -X POST http://192.168.4.1/api/threshold   -H "Content-Type: application/json"   -d '{"threshold":28}'

# تست TCP
echo "STATUS" | nc 192.168.4.1 8080

# تست UDP
echo "test" | nc -u 192.168.4.255 4210
```

## 📡 API Documentation

### GET /api/status

دریافت وضعیت فعلی دستگاه.

**پاسخ موفق:**

```json
{
  "deviceId": "esp32-01",
  "bootId": 72839,
  "seq": 150,
  "uptimeMs": 155000,
  "temp": 27.0,
  "hum": 45.0,
  "sensorOk": true,
  "relay": "OFF",
  "mode": "AUTO",
  "threshold": 30.0
}
```

### POST /api/relay

کنترل رله.

**بدنه برای حالت دستی:**

```json
{
  "mode": "MANUAL",
  "relay": "ON"
}
```

**بدنه برای حالت خودکار:**

```json
{
  "mode": "AUTO"
}
```

### POST /api/threshold

تغییر آستانه دما برای حالت AUTO.

**بدنه:**

```json
{
  "threshold": 28
}
```

## 🎯 قابلیت‌ها

### داشبورد

- نمایش زنده دما و رطوبت
- وضعیت رله و حالت (AUTO/MANUAL)
- نمایش اتصال و وضعیت سنسور
- آمار روزانه (به‌زودی)

### کنترل رله

- روشن/خاموش کردن دستی
- تغییر به حالت خودکار
- تنظیم آستانه دما
- نمایش وضعیت بلادرنگ

### تاریخچه

- ذخیره داده‌ها در SQLite
- فیلتر بر اساس تاریخ
- نمایش جدول با جزئیات کامل
- امکان انتخاب و حذف ردیف‌ها

## 🔌 پروتکل TCP

پورت 8080 روی ESP32 برای کنترل TCP باز است.

**دستورات پشتیبانی‌شده:**

- `STATUS` - دریافت وضعیت کامل
- `GET_TEMP` - دریافت دما و رطوبت
- `RELAY_ON` - روشن کردن رله (فقط در حالت MANUAL)
- `RELAY_OFF` - خاموش کردن رله
- `AUTO` - فعال کردن حالت خودکار
- `SET_TEMP 28` - تنظیم آستانه دما

**مثال تست:**

```bash
echo "STATUS" | nc 192.168.4.1 8080
```

## 📡 پروتکل UDP

ESP32 هر 5 ثانیه داده را به UDP broadcast می‌فرستد:
- **IP:** `192.168.4.255`
- **پورت:** `4210`

## 🐛 عیب‌یابی

### اپ به ESP32 وصل نمی‌شود

1. **بررسی WiFi:**
   - مطمئن شوید به WiFi برد (`RezaSmartHome`) وصل هستید
   - IP پیش‌فرض: `192.168.4.1`

2. **تغییر IP در اپ:**
   - در فایل `src/utils/settings.ts` مقدار `DEFAULT_HOST` را تغییر دهید

3. **تست با curl:**
   ```bash
   curl http://192.168.4.1/api/status
   ```

### خطای SQLite

اگر خطای پایگاه داده دریافت کردید:

```bash
# حذف دیتابیس و راه‌اندازی مجدد
# در گوشی: Settings → Apps → Reza Smart Home → Clear Data
```

### رله کار نمی‌کند

1. **بررسی polarity:**
   - در firmware، اگر رله Active-High است:
   ```cpp
   #define RELAY_ACTIVE_LOW false
   ```

2. **تست مستقیم:**
   ```bash
   curl -X POST http://192.168.4.1/api/relay      -H "Content-Type: application/json"      -d '{"mode":"MANUAL","relay":"ON"}'
   ```

## 📋 چک‌لیست تست

- [ ] اتصال به WiFi برد
- [ ] دریافت وضعیت در داشبورد
- [ ] روشن/خاموش کردن رله
- [ ] تغییر آستانه دما
- [ ] ذخیره داده در SQLite
- [ ] مشاهده تاریخچه
- [ ] کارکرد آفلاین (قطع اینترنت)
- [ ] نمایش خطای سنسور

## 🔒 نکات امنیتی

- اپ فقط به شبکه محلی وصل می‌شود
- رمز WiFi به‌صورت پیش‌فرض `12345678` است
- برای محیط production، رمز را تغییر دهید

## 📄 لایسنس

این پروژه برای اهداف آموزشی ایجاد شده است.

## 👨‍💻 توسعه‌دهنده

ایده و پیاده‌سازی: رضا

---

**نسخه:** 1.0.0  
**تاریخ انتشار:** 2024  
**Expo SDK:** 51  
**React Native:** 0.74.0
