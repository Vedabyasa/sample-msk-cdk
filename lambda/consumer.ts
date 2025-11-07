import { Kafka, logLevel } from "kafkajs";

export const handler = async (event: any) => {
  const topic = event.topic ?? "demo-topic";
  const brokers = (process.env.BOOTSTRAP_BROKERS ?? "").split(",");

  const kafka = new Kafka({ clientId: "consumer-fn", brokers, logLevel: logLevel.INFO });
  const consumer = kafka.consumer({ groupId: "lambda-consumer" });
  await consumer.connect();
  await consumer.subscribe({ topic, fromBeginning: true });

  const messages: string[] = [];
  await new Promise<void>((resolve) => {
    consumer.run({
      eachMessage: async ({ message }) => {
        if (message.value) {
          const text = message.value.toString();
          messages.push(text);
          console.log("Received:", text);
          if (messages.length >= 1) resolve();
        }
      },
    });
  });

  await consumer.disconnect();
  return { received: messages };
};
