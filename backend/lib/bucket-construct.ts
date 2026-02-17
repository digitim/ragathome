import * as cdk from "aws-cdk-lib";
import * as s3 from "aws-cdk-lib/aws-s3";
import { Construct } from "constructs";

interface BucketProps {
  stage: string;
}

export class BucketConstruct extends Construct {
  public readonly bucket: s3.Bucket;

  constructor(scope: Construct, id: string, props: BucketProps) {
    const bucketName = `digitim-ragathome-internal-${props.stage}`;
    super(scope, bucketName);

    this.bucket = new s3.Bucket(this, "BackendBucket", {
      bucketName: bucketName,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    new cdk.CfnOutput(this, "BackendBucketName", {
      value: this.bucket.bucketName,
    });
  }
}
