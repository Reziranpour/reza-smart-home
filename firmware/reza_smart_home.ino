/*
 * Reza Smart Home - ESP32 Firmware
 * ESP32-WROOM-32 with Arduino IDE
 * Hardware: DHT11 (GPIO4), Relay (GPIO18), OLED SSD1306 0x3C (SDA=21, SCL=22)
 * AP Mode: SSID "RezaSmartHome", IP 192.168.4.1, Port 80
 * TCP Server: Port 8080
 * UDP Broadcast: Port 4210 -> 192.168.4.255
 *
 * Libraries required (Arduino IDE Library Manager):
 *   - DHT sensor library by Adafruit
 *   - U8g2 by oliver / fastled
 *   - ArduinoJson (v7.x)
 *
 * Arduino IDE Board: "ESP32 WROOM module" (esp32 by Espressif)
 * Partition Scheme: "Huge App (3MB no OTA / SPIFFS)" recommended
 */

#include <WiFi.h>
#include <WebServer.h>
#include <WiFiUdp.h>
#include <DHT.h>
#include <U8g2lib.h>
#include <ArduinoJson.h>
#include <Preferences.h>
#include <ESPmDNS.h>

// ── Hardware Pins ──────────────────────────────────────────────────────────────
#define DHTPIN        4
#define DHTTYPE       DHT11
#define RELAY_PIN     18
#define RELAY_ACTIVE_LOW  true   // change to false for Active-High relay

// ── OLED ───────────────────────────────────────────────────────────────────────
#define OLED_ADDR     0x3C
#define OLED_SDA     21
#define OLED_SCL     22

// ── Network ────────────────────────────────────────────────────────────────────
const char* AP_SSID   = "RezaSmartHome";
const char* AP_PASS   = "12345678";       // min 8 chars
IPAddress AP_IP       (192, 168, 4, 1);
IPAddress AP_GATEWAY  (192, 168, 4, 1);
IPAddress AP_SUBNET   (255, 255, 255, 0);

const uint16_t HTTP_PORT    = 80;
const uint16_t TCP_PORT     = 8080;
const uint16_t UDP_PORT     = 4210;
const char*    UDP_BCAST   = "192.168.4.255";

// ── Timing ────────────────────────────────────────────────────────────────────
const uint32_t SENSOR_INTERVAL_MS  = 5000;   // read DHT every 5 s
const uint32_t UDP_INTERVAL_MS     = 5000;   // broadcast every 5 s
const uint32_t OLED_INTERVAL_MS    = 2000;   // refresh OLED every 2 s

// ── Sensor ─────────────────────────────────────────────────────────────────────
DHT dht(DHTPIN, DHTTYPE);

// ── OLED (SSD1306 128×64) ─────────────────────────────────────────────────────
U8G2_SSD1306_128X64_NONAME_F_SW_I2C u8g2(
    U8G2_R0, /* SCK */ OLED_SCL, /* SDA */ OLED_SDA, U8X8_PIN_NONE);

// ── Web Server ─────────────────────────────────────────────────────────────────
WebServer httpServer(HTTP_PORT);

// ── UDP ────────────────────────────────────────────────────────────────────────
WiFiUDP udp;

// ── Preferences (NVS) ──────────────────────────────────────────────────────────
Preferences prefs;
const char* PREFS_NS   = "reza-smart";
const char* KEY_THRESH = "threshold";

// ── Global State ───────────────────────────────────────────────────────────────
struct SensorSample {
  float  temp;       // NaN = invalid
  float  hum;        // NaN = invalid
  bool   sensorOk;
  bool   relayOn;    // physical output state
  String mode;       // "AUTO" or "MANUAL"
  float  threshold;
  uint32_t uptimeMs;
};

SensorSample      currentSample;
float             threshold      = 30.0;
bool              isAutoMode     = true;
bool              relayOn        = false;
uint32_t          bootId         = 0;
uint32_t          seqCounter     = 0;
String            deviceId       = "";
uint32_t          lastSensorMs   = 0;
uint32_t          lastUdpMs      = 0;
uint32_t          lastOledMs     = 0;

// ── Helpers ────────────────────────────────────────────────────────────────────
void setRelayOutput(bool on) {
  relayOn = on;
  if (RELAY_ACTIVE_LOW) {
    digitalWrite(RELAY_PIN, on ? LOW : HIGH);
  } else {
    digitalWrite(RELAY_PIN, on ? HIGH : LOW);
  }
  Serial.printf("[RELAY] %s\n", on ? "ON" : "OFF");
}

String relayStateStr() { return relayOn ? "ON" : "OFF"; }

void applyAutoMode() {
  if (!isAutoMode) return;
  if (!currentSample.sensorOk) {
    // Sensor error → turn OFF relay for safety
    setRelayOutput(false);
    return;
  }
  float t = currentSample.temp;
  if (t >= currentSample.threshold) {
    setRelayOutput(true);
  } else if (t <= currentSample.threshold - 1.0) {
    setRelayOutput(false);
  }
  // else: hysteresis band → keep previous state
}

void persistThreshold(float val) {
  threshold = val;
  prefs.putFloat(KEY_THRESH, val);
}

float loadThreshold() {
  if (prefs.isKey(KEY_THRESH)) {
    return prefs.getFloat(KEY_THRESH, 30.0);
  }
  return 30.0;
}

// ── JSON builders ──────────────────────────────────────────────────────────────
String buildStatusJson() {
  StaticJsonDocument<512> doc;
  doc["deviceId"]   = deviceId;
  doc["bootId"]     = bootId;
  doc["seq"]        = seqCounter;
  doc["uptimeMs"]   = millis();
  if (currentSample.sensorOk) {
    doc["temp"]     = currentSample.temp;
    doc["hum"]      = currentSample.hum;
    doc["sensorOk"] = true;
  } else {
    doc["temp"]     = nullptr;
    doc["hum"]      = nullptr;
    doc["sensorOk"] = false;
  }
  doc["relay"]     = relayStateStr();
  doc["mode"]      = isAutoMode ? "AUTO" : "MANUAL";
  doc["threshold"] = threshold;
  String out;
  serializeJson(doc, out);
  return out;
}

String buildErrorJson(const char* msg) {
  StaticJsonDocument<128> doc;
  doc["error"] = msg;
  String out;
  serializeJson(doc, out);
  return out;
}

// ── Sensor Read ─────────────────────────────────────────────────────────────────
void readSensorAndProcess() {
  seqCounter++;
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  bool ok = !(isnan(t) || isnan(h));

  currentSample.temp       = ok ? t : NAN;
  currentSample.hum        = ok ? h : NAN;
  currentSample.sensorOk   = ok;
  currentSample.relayOn    = relayOn;
  currentSample.mode       = isAutoMode ? "AUTO" : "MANUAL";
  currentSample.threshold  = threshold;
  currentSample.uptimeMs   = millis();

  if (isAutoMode) applyAutoMode();

  Serial.printf("[SENSOR] t=%.1f h=%.1f ok=%d relay=%s\n",
    ok ? t : -999, ok ? h : -999, ok, relayStateStr().c_str());
}

// ── OLED Update ────────────────────────────────────────────────────────────────
void updateOLED() {
  u8g2.clearBuffer();
  u8g2.setFont(u8g2_font_ncenB08_tr);

  char buf1[32], buf2[32], buf3[48];

  // Line 1: Temp / Hum
  if (currentSample.sensorOk) {
    snprintf(buf1, sizeof(buf1), "T:%.1fC  H:%.1f%%",
             currentSample.temp, currentSample.hum);
  } else {
    snprintf(buf1, sizeof(buf1), "Sensor Error");
  }
  u8g2.drawStr(0, 12, buf1);

  // Line 2: Relay + Mode
  snprintf(buf2, sizeof(buf2), "Relay:%-3s %s",
           relayStateStr().c_str(),
           isAutoMode ? "AUTO" : "MANUAL");
  u8g2.drawStr(0, 28, buf2);

  // Line 3: IP
  snprintf(buf3, sizeof(buf3), "AP:%s", WiFi.softAPIP().toString().c_str());
  u8g2.drawStr(0, 44, buf3);

  // Line 4: Seq
  snprintf(buf3, sizeof(buf3), "Seq:%lu  Up:%lus",
           (unsigned long)seqCounter, (unsigned long)(millis() / 1000));
  u8g2.drawStr(0, 60, buf3);

  u8g2.sendBuffer();
}

// ── HTTP Handlers ──────────────────────────────────────────────────────────────
void handleGetStatus() {
  httpServer.send(200, "application/json", buildStatusJson());
}

void handlePostRelay() {
  if (!httpServer.hasArg("plain")) {
    httpServer.send(400, "application/json",
      buildErrorJson("Missing body"));
    return;
  }
  String body = httpServer.arg("plain");
  StaticJsonDocument<128> doc;
  DeserializationError err = deserializeJson(doc, body);
  if (err) {
    httpServer.send(400, "application/json",
      buildErrorJson("Invalid JSON"));
    return;
  }

  // mode field
  const char* mode = doc["mode"] | "";
  if (strcmp(mode, "AUTO") == 0) {
    isAutoMode = true;
    applyAutoMode();
  } else if (strcmp(mode, "MANUAL") == 0) {
    isAutoMode = false;
    const char* rly = doc["relay"] | "";
    if (strcmp(rly, "ON") == 0)  setRelayOutput(true);
    if (strcmp(rly, "OFF") == 0) setRelayOutput(false);
    if (strcmp(rly, "") == 0) {
      httpServer.send(400, "application/json",
        buildErrorJson("Manual mode requires relay=ON/OFF"));
      return;
    }
  } else {
    httpServer.send(400, "application/json",
      buildErrorJson("mode must be AUTO or MANUAL"));
    return;
  }
  httpServer.send(200, "application/json", buildStatusJson());
}

void handlePostThreshold() {
  if (!httpServer.hasArg("plain")) {
    httpServer.send(400, "application/json",
      buildErrorJson("Missing body"));
    return;
  }
  String body = httpServer.arg("plain");
  StaticJsonDocument<128> doc;
  DeserializationError err = deserializeJson(doc, body);
  if (err) {
    httpServer.send(400, "application/json",
      buildErrorJson("Invalid JSON"));
    return;
  }
  if (!doc.containsKey("threshold")) {
    httpServer.send(400, "application/json",
      buildErrorJson("Missing 'threshold'"));
    return;
  }
  float val = doc["threshold"].as<float>();
  if (isnan(val) || isinf(val) || val < 0 || val > 80) {
    httpServer.send(400, "application/json",
      buildErrorJson("threshold must be 0-80 C"));
    return;
  }
  persistThreshold(val);
  currentSample.threshold = threshold;
  if (isAutoMode) applyAutoMode();
  httpServer.send(200, "application/json", buildStatusJson());
}

// Legacy /api/data — returns same as status for backward compat
void handleLegacyData() {
  httpServer.send(200, "application/json", buildStatusJson());
}

// Simple HTML dashboard (legacy web panel)
void handleRoot() {
  String html = F(
    "<!DOCTYPE html><html dir='rtl'><head><meta charset='UTF-8'>"
    "<meta name='viewport' content='width=device-width,initial-scale=1'>"
    "<title>خانه هوشمند رضا</title>"
    "<style>body{font-family:sans-serif;background:#f0f4f8;text-align:center;padding:20px}"
    ".card{background:#fff;margin:10px auto;padding:20px;border-radius:12px;"
    "max-width:420px;box-shadow:0 2px 8px rgba(0,0,0,.12)}"
    ".big{font-size:2.2rem;font-weight:bold;color:#1a73e8}"
    ".label{font-size:.85rem;color:#555;margin:4px 0}"
    ".badge{display:inline-block;padding:3px 10px;border-radius:20px;"
    "font-size:.8rem;font-weight:bold}"
    ".on{background:#d4edda;color:#155724}.off{background:#f8d7da;color:#721c24}"
    ".auto{background:#cce5ff;color:#004085}.manual{background:#fff3cd;color:#856404}"
    "</style></head><body>"
  );

  String body = "<h2 style='margin-bottom:4px'>خانه هوشمند رضا</h2>"
    "<div class='card'><div class='label'>دما</div>"
    "<div class='big'>" + String(currentSample.sensorOk ? currentSample.temp : 0, 1) + " °C</div>"
    "<div class='label'>رطوبت</div>"
    "<div class='big'>" + String(currentSample.sensorOk ? currentSample.hum : 0, 1) + " %</div>"
    "</div>"
    "<div class='card'>"
    "<span class='badge " + String(currentSample.relayOn ? "on":"off") + "'>رله: " + relayStateStr() + "</span>"
    "<span class='badge " + String(isAutoMode ? "auto":"manual") + "'>حالت: " + (isAutoMode?"AUTO":"MANUAL") + "</span>"
    "<div class='label'>آستانه: " + String(threshold, 1) + " °C</div>"
    "</div>"
    "<script>setTimeout(()=>location.reload(),5000);</script>"
    "</body></html>";

  httpServer.send(200, "text/html; charset=utf-8", html + body);
}

void handleNotFound() {
  httpServer.send(404, "application/json", buildErrorJson("Not found"));
}

// ── TCP Server (command interface) ────────────────────────────────────────────
WiFiServer tcpServer(TCP_PORT);
WiFiClient tcpClient;

void handleTCPCommand(String cmd) {
  cmd.trim();
  cmd.toUpperCase();
  String reply;

  if (cmd == "STATUS") {
    reply = buildStatusJson();
  } else if (cmd == "GET_TEMP") {
    reply = currentSample.sensorOk
      ? String("{\"temp\":") + currentSample.temp + ",\"hum\":" + currentSample.hum
        + ",\"sensorOk\":true}"
      : "{\"sensorOk\":false,\"temp\":null,\"hum\":null}";
  } else if (cmd == "RELAY_ON") {
    if (!isAutoMode) { setRelayOutput(true); reply = buildStatusJson(); }
    else reply = buildErrorJson("Switch to MANUAL mode first");
  } else if (cmd == "RELAY_OFF") {
    if (!isAutoMode) { setRelayOutput(false); reply = buildStatusJson(); }
    else reply = buildErrorJson("Switch to MANUAL mode first");
  } else if (cmd == "AUTO") {
    isAutoMode = true; applyAutoMode(); reply = buildStatusJson();
  } else if (cmd.startsWith("SET_TEMP ")) {
    float v = cmd.substring(9).toFloat();
    if (v >= 0 && v <= 80) { persistThreshold(v); reply = buildStatusJson(); }
    else reply = buildErrorJson("Invalid threshold");
  } else {
    reply = buildErrorJson("Unknown command");
  }
  tcpClient.println(reply);
  Serial.printf("[TCP] cmd=%s → %s\n", cmd.c_str(), reply.c_str());
}

void handleTCP() {
  if (!tcpClient || !tcpClient.connected()) {
    tcpClient = tcpServer.available();
    if (tcpClient) Serial.println("[TCP] client connected");
  }
  if (tcpClient && tcpClient.connected() && tcpClient.available()) {
    String line = tcpClient.readStringUntil('\n');
    handleTCPCommand(line);
  }
}

// ── UDP Broadcast ──────────────────────────────────────────────────────────────
void sendUDPBroadcast() {
  StaticJsonDocument<256> doc;
  doc["deviceId"]   = deviceId;
  doc["bootId"]     = bootId;
  doc["seq"]        = seqCounter;
  doc["temp"]       = currentSample.sensorOk ? currentSample.temp : nullptr;
  doc["hum"]        = currentSample.sensorOk ? currentSample.hum  : nullptr;
  doc["sensorOk"]   = currentSample.sensorOk;
  doc["relay"]      = relayStateStr();
  doc["mode"]       = isAutoMode ? "AUTO" : "MANUAL";
  doc["threshold"]  = threshold;
  String payload;
  serializeJson(doc, payload);

  udp.beginPacket(IPAddress(192,168,4,255), UDP_PORT);
  udp.print(payload);
  udp.endPacket();
  Serial.printf("[UDP] sent seq=%lu\n", (unsigned long)seqCounter);
}

// ── Setup ───────────────────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  delay(200);
  Serial.println("\n[BOOT] Reza Smart Home starting...");

  // Relay default OFF (safety)
  pinMode(RELAY_PIN, OUTPUT);
  if (RELAY_ACTIVE_LOW) digitalWrite(RELAY_PIN, HIGH);
  else                   digitalWrite(RELAY_PIN, LOW);
  relayOn = false;

  // NVS
  prefs.begin(PREFS_NS, false);
  threshold = loadThreshold();
  currentSample.threshold = threshold;
  currentSample.sensorOk  = false;

  // DHT
  dht.begin();

  // OLED
  u8g2.begin();
  u8g2.setBusClock(400000);
  Serial.println("[OLED] initialized");

  // AP
  WiFi.mode(WIFI_AP);
  WiFi.softAPConfig(AP_IP, AP_GATEWAY, AP_SUBNET);
  bool ok = WiFi.softAP(AP_SSID, AP_PASS);
  Serial.printf("[WIFI] AP %s ok=%d IP=%s\n",
    AP_SSID, ok, WiFi.softAPIP().toString().c_str());

  // mDNS
  if (MDNS.begin("rezasmart")) MDNS.addService("http","tcp",HTTP_PORT);

  // Build a stable device ID from MAC
  uint8_t mac[6]; WiFi.macAddress(mac);
  char id[20]; snprintf(id, sizeof id, "esp32-%02X%02X", mac[4], mac[5]);
  deviceId = String(id);

  // bootId changes every power cycle
  bootId = millis();

  // HTTP routes
  httpServer.on("/",              handleRoot);
  httpServer.on("/api/status",    handleGetStatus);
  httpServer.on("/api/relay",     HTTP_POST, handlePostRelay);
  httpServer.on("/api/threshold", HTTP_POST, handlePostThreshold);
  httpServer.on("/api/data",      handleLegacyData);   // legacy compat
  httpServer.onNotFound(handleNotFound);
  httpServer.begin();
  Serial.println("[HTTP] server started on :80");

  // TCP
  tcpServer.begin();
  Serial.println("[TCP] server started on :8080");

  Serial.println("[BOOT] Ready.\n");
}

void loop() {
  uint32_t now = millis();

  // HTTP serve
  httpServer.handleClient();

  // TCP serve
  handleTCP();

  // Sensor read every 5 s
  if (now - lastSensorMs >= SENSOR_INTERVAL_MS) {
    readSensorAndProcess();
    lastSensorMs = now;
    // OLED
    if (now - lastOledMs >= OLED_INTERVAL_MS) {
      updateOLED();
      lastOledMs = now;
    }
    // UDP broadcast
    if (now - lastUdpMs >= UDP_INTERVAL_MS) {
      sendUDPBroadcast();
      lastUdpMs = now;
    }
  }

  delay(10);
}
