import Paho from 'paho-mqtt';

const BROKER_HOST = 'c1ed11f1.aka.eu-central-1.emqxsl.com';
const BROKER_PORT = 8084;
const CLIENT_ID = 'reza_mobile_' + Math.random().toString(16).substring(2, 8);

const MQTT_USER = 'reza';
const MQTT_PASS = '123456'; // در صورت نیاز پسورد پنل EMQX را اصلاح کن

export const TOPIC_RELAY_SET = 'reza_home/relay1/set';
export const TOPIC_RELAY_STATUS = 'reza_home/relay1/status';
export const TOPIC_SENSORS = 'reza_home/sensors';

class MQTTService {
  private client: Paho.Client | null = null;
  private isConnected = false;

  init(onStatusChange: (status: boolean) => void, onMessageReceived: (topic: string, payload: string) => void) {
    this.client = new Paho.Client(BROKER_HOST, BROKER_PORT, '/mqtt', CLIENT_ID);

    this.client.onConnectionLost = (responseObject) => {
      console.log('MQTT Connection Lost:', responseObject.errorMessage);
      this.isConnected = false;
      onStatusChange(false);
      setTimeout(() => this.connect(onStatusChange, onMessageReceived), 3000);
    };

    this.client.onMessageArrived = (message) => {
      onMessageReceived(message.destinationName, message.payloadString);
    };

    this.connect(onStatusChange, onMessageReceived);
  }

  private connect(onStatusChange: (status: boolean) => void, onMessageReceived: (topic: string, payload: string) => void) {
    if (!this.client) return;

    this.client.connect({
      useSSL: true,
      userName: MQTT_USER,
      password: MQTT_PASS,
      timeout: 10,
      keepAliveInterval: 30,
      onSuccess: () => {
        console.log('MQTT Connected successfully to EMQX!');
        this.isConnected = true;
        onStatusChange(true);
        this.client?.subscribe(TOPIC_RELAY_STATUS);
        this.client?.subscribe(TOPIC_SENSORS);
      },
      onFailure: (err) => {
        console.log('MQTT Connection Failed:', err.errorMessage);
        this.isConnected = false;
        onStatusChange(false);
        setTimeout(() => this.connect(onStatusChange, onMessageReceived), 5000);
      },
    });
  }

  publish(topic: string, message: string) {
    if (this.client && this.isConnected) {
      const msg = new Paho.Message(message);
      msg.destinationName = topic;
      msg.qos = 1;
      this.client.send(msg);
    }
  }

  toggleRelay(currentState: boolean) {
    const nextCommand = currentState ? 'OFF' : 'ON';
    this.publish(TOPIC_RELAY_SET, nextCommand);
  }
}

export const mqttService = new MQTTService();
