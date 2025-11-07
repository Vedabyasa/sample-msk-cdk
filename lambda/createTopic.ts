import { Kafka, logLevel } from "kafkajs";

export const handler = async (event: any) => {
  const topic = event.topic ?? "demo-topic";
  const brokers = (process.env.BOOTSTRAP_BROKERS ?? "").split(",");

  const kafka = new Kafka({ clientId: "create-topic-fn", brokers, logLevel: logLevel.INFO });
  const admin = kafka.admin();
  await admin.connect();

  const topics = await admin.listTopics();
  if (!topics.includes(topic)) {
    await admin.createTopics({ topics: [{ topic, numPartitions: 1, replicationFactor: 2 }] });
    console.log(`Created topic ${topic}`);
  } else console.log(`Topic ${topic} already exists`);

  await admin.disconnect();
  return `Topic ${topic} ready.`;
};
