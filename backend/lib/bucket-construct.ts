import * as cdk from "aws-cdk-lib";
import { Stack } from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3n from "aws-cdk-lib/aws-s3-notifications";
import { Construct } from "constructs";

interface BucketProps {
  stage: string;
  bucketName: string;
}

export class BucketConstruct extends Construct {
  public readonly bucket: s3.Bucket;

  constructor(scope: Construct, id: string, props: BucketProps) {
    const bucketName = props.bucketName;
    super(scope, bucketName);

    this.bucket = new s3.Bucket(this, "BackendBucket", {
      bucketName: bucketName,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // Needed for browser-based uploads via pre-signed URLs on dev.
    this.bucket.addCorsRule({
      allowedMethods: [
        s3.HttpMethods.PUT,
        s3.HttpMethods.GET,
        s3.HttpMethods.HEAD,
      ],
      allowedOrigins: ["http://localhost:3000", "http://127.0.0.1:3000"],
      allowedHeaders: ["*"],
      exposedHeaders: ["ETag"],
      maxAge: 3000,
    });

    new cdk.CfnOutput(this, "BackendBucketName", {
      value: this.bucket.bucketName,
    });
  }

  /**
   * Send s3:ObjectCreated:* notifications to the given Lambda (e.g. LambdaIndexer).
   * Grants the bucket permission to invoke the function.
   */
  addObjectCreatedNotification(stage: string, fn: lambda.IFunction): void {
    fn.addPermission("AllowBucketInvoke", {
      principal: new iam.ServicePrincipal("s3.amazonaws.com"),
      // to avoid circular dependency, allow from any bucket in the account
      // (alternatively, could manually construct the ARN instead of using reference)
      // sourceArn: this.bucket.bucketArn,
      sourceAccount: Stack.of(this).account,
    });

    if (stage === "local") {
      // localstack does not handle notifications properly, need to workaround:
      const cfnBucket = this.bucket.node.defaultChild as s3.CfnBucket;
      cfnBucket.notificationConfiguration = {
        lambdaConfigurations: [
          {
            event: "s3:ObjectCreated:*",
            function: fn.functionArn,
          },
        ],
      };
    } else {
      this.bucket.addEventNotification(
        s3.EventType.OBJECT_CREATED,
        new s3n.LambdaDestination(fn)
      );
    }
  }
}
