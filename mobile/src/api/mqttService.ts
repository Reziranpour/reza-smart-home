import Paho from 'paho-mqtt';

export interface SensorData {
  temperature: number;
  humidity: number;
  gas: number;
  relay: boolean;
}

class MqttService {
  private client: Paho.Client | null = null;
  private isConnected: boolean = false;
  private onDataCallback: ((data: SensorData) => void) | null = null;
  private onRelayStateCallback: ((state: boolean) => void) | null = null;
  private onStatusChangeCallback: ((connected: boolean) => void) | null = null;

  connect(username?: string, password?: string) {
    if (this.client && this.isConnected) return;

    const clientId = 'AppClient_' + Math.random().toString(16).substring(2, 10);
    this.client = new Paho.Client(
      'c1ed11f1.aka.eu-central-1.emqxsl.com',
      8084,
      '/mqtt',
      clientId
    );

    this.client.onConnectionLost = () => {
      this.isConnected = false;
      if (this.onStatusChangeCallback) this.onStatusChangeCallback(false);
      setTimeout(() => this.connect(username, password), 5000);
    };

    this.client.onMessageArrived = (message: Paho.Message) => {
      try {
        if (message.destinationName === 'reza/home/telemetry') {
          const data = JSON.parse(message.payloadString);
          if (this.onDataCallback) this.onDataCallback(data);
        } else if (message.destinationName === 'reza/home/relay/state') {
          const state = message.payloadString === 'ON' || message.payloadString === 'true';
          if (this.onRelayStateCallback) this.onRelayStateCallback(state);
        }
      } catch (err) {
        console.error('MQTT JSON parse error:', err);
      }
    };

    const options: Paho.ConnectionOptions = {
      useSSL: true,
      timeout: 10,
      keepAliveInterval: 30,
      onSuccess: () => {
        this.isConnected = true;
        if (this.onStatusChangeCallback) this.onStatusChangeCallback(true);
        this.client?.subscribe('reza/home/telemetry');
        this.client?.subscribe('reza/home/relay/state');
      },
      onFailure: (err) => {
        this.isConnected = false;
        if (this.onStatusChangeCallback) this.onStatusChangeCallback(false);
        setTimeout(() => this.connect(username, password), 5000);
      },
    };

    if (username) options.userName = username;
    if (password) options.password = password;

    this.client.connect(options);
  }

  toggleRelay(state: boolean) {
    if (this.client && this.isConnected) {
      const msg = new Paho.Message(state ? 'ON' : 'OFF');
      msg.destinationName = 'reza/home/relay/set';
      msg.qos = 1;
      this.client.send(msg);
    }
  }

  setOnData(cb: (data: SensorData) => void) { this.onDataCallback = cb; }
  setOnRelayState(cb: (state: boolean) => void) { this.onRelayStateCallback = cb; }
  setOnStatusChange(cb: (connected: boolean) => void) { this.onStatusChangeCallback = cb; }
  getConnected(): boolean { return this.isConnected; }
}

export const mqttService = new MqttService();
