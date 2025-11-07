import { Kafka, logLevel } from "kafkajs";

export const handler = async (event: any) => {
  const topic = event.topic ?? "demo-topic";
  const message = event.message ?? "Hello from Lambda!";
  const brokers = (process.env.BOOTSTRAP_BROKERS ?? "").split(",");

  const kafka = new Kafka({ clientId: "producer-fn", brokers, logLevel: logLevel.INFO });
  const producer = kafka.producer();
  await producer.connect();
  await producer.send({ topic, messages: [{ value: message }] });
  await producer.disconnect();

  return `Message sent to ${topic}`;
};
