import * as cdk from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as rds from "aws-cdk-lib/aws-rds";
import { Construct } from "constructs";

interface DatabaseProps {
  vpc: ec2.Vpc;
  stage: string;
}

export class DatabaseConstruct extends Construct {
  constructor(scope: Construct, id: string, props: DatabaseProps) {
    super(scope, id);
    const isProd = props.stage === "prod";
    const dbUserName = process.env.DB_USERNAME || "cluster_admin";

    let credentials: rds.Credentials;
    if (!isProd && process.env.DB_PASSWORD) {
      console.log("env properties provided for db credentials:", dbUserName);
      credentials = cdk.aws_rds.Credentials.fromPassword(
        dbUserName,
        cdk.SecretValue.unsafePlainText(process.env.DB_PASSWORD!)
      );
    } else {
      console.log("DB credentials configured via secret manager");
      const secret = new rds.DatabaseSecret(this, `PgSecret-${props.stage}`, {
        username: dbUserName,
      });
      credentials = cdk.aws_rds.Credentials.fromSecret(secret);
    }

    const pgSecurityGroup = new cdk.aws_ec2.SecurityGroup(
      this,
      "PgSecurityGroup",
      {
        vpc: props.vpc,
        description: "Controlling database connections",
        allowAllOutbound: false,
      }
    );

    pgSecurityGroup.addIngressRule(
      cdk.aws_ec2.Peer.ipv4(props.vpc.vpcCidrBlock),
      cdk.aws_ec2.Port.tcp(5432),
      "Allow PostgreSQL connections from within the VPC"
    );

    const engine = cdk.aws_rds.DatabaseClusterEngine.auroraPostgres({
      version: cdk.aws_rds.AuroraPostgresEngineVersion.of(
        "15.7",
        "15",
      ),
    })
    const cluster = new cdk.aws_rds.DatabaseCluster(this, "RagPgCluster", {
      engine: engine,
      vpc: props.vpc,
      credentials: credentials,
      defaultDatabaseName: `ragAtHomeDb${props.stage}`,
      securityGroups: [pgSecurityGroup],
      vpcSubnets: {
        subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
      },
      storageEncrypted: true,
      removalPolicy: isProd
        ? cdk.RemovalPolicy.SNAPSHOT
        : cdk.RemovalPolicy.DESTROY,
      writer: cdk.aws_rds.ClusterInstance.serverlessV2("ClusterWriter", {
        publiclyAccessible: false,
        enablePerformanceInsights: false,
      }),
      serverlessV2MinCapacity: 0.5,
      serverlessV2MaxCapacity: 8,
    });
    // we want to allow spinning down to save moneys
    // v2 actually supports it: https://aws.amazon.com/blogs/database/introducing-scaling-to-0-capacity-with-amazon-aurora-serverless-v2/
    // just need to bypass validation
    // https://github.com/aws/aws-cdk/issues/32234
    (cluster.node.defaultChild as cdk.CfnResource).addPropertyOverride('ServerlessV2ScalingConfiguration.MinCapacity', 0);
  }
}
