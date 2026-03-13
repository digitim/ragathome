import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import { BucketConstruct } from "./bucket-construct";
import { DatabaseConstruct } from "./database-construct";
import { LambdaIndexer } from "./lambda-indexer-construct";
import { LambdaServing } from "./backend-serving";
import { NetworkConstruct } from "./network-construct";
import { ServingApiConstruct } from "./serving-api-construct";

export interface BackendStackProps extends cdk.StackProps {
  stage: string;
}

export class BackendStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: BackendStackProps) {
    super(scope, id, props);

    console.log(
      "Creating backend stack for stage: ",
      props!.stage,
      props!.env?.region
    );

    const bucketName = `digitim-ragathome-internal-${props!.stage}`;
    const exchangeBucket = new BucketConstruct(this, "DocumentStorageBucket", {
      stage: props!.stage,
      bucketName: bucketName,
    });
    const indexer = new LambdaIndexer(this, {
      stage: props!.stage,
      env: {
        S3_ENDPOINT_URL: process.env.AWS_ENDPOINT_URL_S3!,
        FILE_BUCKET: bucketName,
        OPENAI_API_KEY: process.env.OPENAI_API_KEY!,
        DB_HOST: process.env.DB_HOST!,
        DB_PORT: process.env.DB_PORT!,
        DB_USER: process.env.DB_USER!,
        DB_PASSWORD: process.env.DB_PASSWORD!,
        DB_NAME: process.env.DB_NAME!,
      },
    });
    exchangeBucket.addObjectCreatedNotification(props!.stage, indexer.function);

    // Create serving lambda with API Gateway
    const servingLambda = new LambdaServing(this, {
      stage: props!.stage,
      env: {
        S3_ENDPOINT_URL: process.env.AWS_ENDPOINT_URL_S3!,
        FILE_BUCKET: exchangeBucket.bucket.bucketName,
      },
    });

    // Grant the lambda permission to generate presigned URLs
    exchangeBucket.bucket.grantPut(servingLambda.function);

    new ServingApiConstruct(this, {
      stage: props!.stage,
      handler: servingLambda.function,
      corsAllowOrigins: ["*"], // http://localhost:3000
    });

    if (props!.stage !== "local") {
      console.log("Preparing network and db for stage: ", props!.stage);
      // skip in local, since db and network provided by docker
      const network = new NetworkConstruct(this, "VPC", {
        stage: props!.stage,
      });

      new DatabaseConstruct(this, "PgDb", {
        vpc: network.vpc,
        stage: props!.stage,
      });
    }
  }
}
