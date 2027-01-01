import Paho from 'paho-mqtt';

const MQTT_HOST = 'c1ed11f1.aka.eu-central-1.emqxsl.com';
const MQTT_PORT = 8084;
const MQTT_PATH = '/mqtt';
const MQTT_USER = 'rez';
const MQTT_PASS = '1234567890';

class MqttService {
  private client: Paho.Client | null = null;
  private isConnected = false;
  private onMessageCallback: ((topic: string, message: string) => void) | null = null;
  private onStatusChangeCallback: ((connected: boolean) => void) | null = null;

  connect() {
    if (this.isConnected) return;

    const clientId = `RN_Reza_${Math.random().toString(16).substring(2, 8)}`;
    this.client = new Paho.Client(MQTT_HOST, Number(MQTT_PORT), MQTT_PATH, clientId);

    this.client.onConnectionLost = (responseObject) => {
      console.log('MQTT Connection Lost:', responseObject.errorMessage);
      this.isConnected = false;
      if (this.onStatusChangeCallback) this.onStatusChangeCallback(false);
      setTimeout(() => this.connect(), 3000);
    };

    this.client.onMessageArrived = (message) => {
      if (this.onMessageCallback) {
        this.onMessageCallback(message.destinationName, message.payloadString);
      }
    };

    const options: Paho.ConnectionOptions = {
      timeout: 10,
      useSSL: true,
      userName: MQTT_USER,
      password: MQTT_PASS,
      keepAliveInterval: 30,
      cleanSession: true,
      onSuccess: () => {
        console.log('MQTT Connected Successfully!');
        this.isConnected = true;
        if (this.onStatusChangeCallback) this.onStatusChangeCallback(true);
        this.subscribe('reza_home/relay1/status');
        this.subscribe('reza_home/sensors');
      },
      onFailure: (err) => {
        console.log('MQTT Connection Failed:', err.errorMessage);
        this.isConnected = false;
        if (this.onStatusChangeCallback) this.onStatusChangeCallback(false);
        setTimeout(() => this.connect(), 4000);
      },
    };

    try {
      this.client.connect(options);
    } catch (e) {
      console.log('Connect error:', e);
    }
  }

  subscribe(topic: string) {
    if (this.client && this.isConnected) {
      this.client.subscribe(topic);
    }
  }

  publish(topic: string, message: string) {
    if (this.client && this.isConnected) {
      const msg = new Paho.Message(message);
      msg.destinationName = topic;
      this.client.send(msg);
    }
  }

  setOnMessage(callback: (topic: string, message: string) => void) {
    this.onMessageCallback = callback;
  }

  setOnStatusChange(callback: (connected: boolean) => void) {
    this.onStatusChangeCallback = callback;
  }
}

export const mqttService = new MqttService();
