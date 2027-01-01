import Paho from 'paho-mqtt';

interface SensorData {
  temp: number;
  hum: number;
}

class MqttService {
  private client: Paho.Client | null = null;
  private isConnected: boolean = false;
  private onDataCallback: ((data: SensorData) => void) | null = null;
  private onRelayStateCallback: ((state: boolean) => void) | null = null;
  private onStatusChangeCallback: ((connected: boolean) => void) | null = null;

  connect(username: string, password: string) {
    const host = 'c1ed11f1.aka.eu-central-1.emqxsl.com';
    const port = 8084; // پورت ایمن WSS بروکر EMQX
    const path = '/mqtt';
    const clientId = 'RezaMobileApp_' + Math.random().toString(16).substring(2, 8);

    this.client = new Paho.Client(host, port, path, clientId);

    this.client.onConnectionLost = (responseObject) => {
      console.log('MQTT Connection Lost:', responseObject.errorMessage);
      this.isConnected = false;
      if (this.onStatusChangeCallback) this.onStatusChangeCallback(false);
    };

    this.client.onMessageArrived = (message) => {
      const topic = message.destinationName;
      const payload = message.payloadString;

      if (topic === 'reza/home/telemetry') {
        try {
          const parsed = JSON.parse(payload);
          if (this.onDataCallback) {
            this.onDataCallback({
              temp: Number(parsed.temp) || 0,
              hum: Number(parsed.hum) || 0,
            });
          }
        } catch (e) {
          console.error('Failed to parse telemetry', e);
        }
      } else if (topic === 'reza/home/relay/state') {
        if (this.onRelayStateCallback) {
          this.onRelayStateCallback(payload.toUpperCase() === 'ON');
        }
      }
    };

    const options: Paho.ConnectionOptions = {
      timeout: 10,
      keepAliveInterval: 30,
      cleanSession: true,
      useSSL: true, // اتصال ایمن WSS
      userName: username,
      password: password,
      onSuccess: () => {
        console.log('Connected to EMQX Broker');
        this.isConnected = true;
        if (this.onStatusChangeCallback) this.onStatusChangeCallback(true);

        // سابسکرایب به داده‌های برد
        this.client?.subscribe('reza/home/telemetry', { qos: 0 });
        this.client?.subscribe('reza/home/relay/state', { qos: 0 });
        this.client?.subscribe('reza/home/status', { qos: 0 });
      },
      onFailure: (err) => {
        console.error('MQTT Connection Failed:', err.errorMessage);
        this.isConnected = false;
        if (this.onStatusChangeCallback) this.onStatusChangeCallback(false);
      },
    };

    this.client.connect(options);
  }

  setRelay(turnOn: boolean) {
    if (this.client && this.isConnected) {
      const message = new Paho.Message(turnOn ? 'ON' : 'OFF');
      message.destinationName = 'reza/home/relay/set';
      this.client.send(message);
    }
  }

  setOnData(callback: (data: SensorData) => void) {
    this.onDataCallback = callback;
  }

  setOnRelayState(callback: (state: boolean) => void) {
    this.onRelayStateCallback = callback;
  }

  setOnStatusChange(callback: (connected: boolean) => void) {
    this.onStatusChangeCallback = callback;
  }

  getConnected(): boolean {
    return this.isConnected;
  }
}

export const mqttService = new MqttService();
