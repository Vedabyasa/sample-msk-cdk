import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as msk from "aws-cdk-lib/aws-msk";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as nodejs from "aws-cdk-lib/aws-lambda-nodejs";

export class SampleMskCdkStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // 1️⃣ Create a VPC
    const vpc = new ec2.Vpc(this, "MskVpc", { maxAzs: 2 });

    // Security group for MSK
    const mskSg = new ec2.SecurityGroup(this, "MskSG", { vpc });

    // 2️⃣ Provisioned MSK Cluster
    const cluster = new msk.CfnCluster(this, "MSKCluster", {
      clusterName: "sample-provisioned-msk",
      kafkaVersion: "4.0.x.kraft",
      numberOfBrokerNodes: 2,
      brokerNodeGroupInfo: {
        instanceType: "kafka.m5.large",
        clientSubnets: vpc.privateSubnets.map(subnet => subnet.subnetId),
        securityGroups: [mskSg.securityGroupId],
      },
      encryptionInfo: {
        encryptionInTransit: { clientBroker: "TLS", inCluster: true },
      },
    });

    // 3️⃣ Lambda environment
    const lambdaEnv = {
      // BOOTSTRAP_BROKERS: cluster.att,
      MSK_REGION: this.region,
    };

    // 4️⃣ CreateTopic Lambda
    const createTopicFn = new nodejs.NodejsFunction(this, "CreateTopicFn", {
      entry: "lambda/createTopic.ts",
      handler: "handler",
      runtime: lambda.Runtime.NODEJS_20_X,
      vpc,
      environment: lambdaEnv,
      timeout: cdk.Duration.seconds(30),
    });

    // 5️⃣ Producer Lambda
    const producerFn = new nodejs.NodejsFunction(this, "ProducerFn", {
      entry: "lambda/producer.ts",
      handler: "handler",
      runtime: lambda.Runtime.NODEJS_20_X,
      vpc,
      environment: lambdaEnv,
      timeout: cdk.Duration.seconds(30),
    });

    // 6️⃣ Consumer Lambda
    const consumerFn = new nodejs.NodejsFunction(this, "ConsumerFn", {
      entry: "lambda/consumer.ts",
      handler: "handler",
      runtime: lambda.Runtime.NODEJS_20_X,
      vpc,
      environment: lambdaEnv,
      timeout: cdk.Duration.seconds(30),
    });

    // 7️⃣ Outputs
    new cdk.CfnOutput(this, "ClusterArn", { value: cluster.ref });
    // new cdk.CfnOutput(this, "BootstrapBrokers", {
    //   value: cluster.attrBootstrapBrokersTls,
    // });
  }
}
