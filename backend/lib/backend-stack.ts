import * as cdk from "aws-cdk-lib";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import { Construct } from "constructs";
import { BucketConstruct } from "./bucket-construct";
import { DatabaseConstruct } from "./database-construct";
import { LambdaIndexer } from "./lambda-indexer-construct";
import { LambdaServing } from "./backend-serving";
import { NetworkConstruct } from "./network-construct";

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
    const exchangeBucket = new BucketConstruct(this, "DocumentStorageBucket", {
      stage: props!.stage,
    });
    new LambdaIndexer(this, {
      stage: props!.stage,
      env: {
        S3_ENDPOINT_URL: process.env.AWS_ENDPOINT_URL_S3!,
        FILE_BUCKET: exchangeBucket.bucket.bucketName,
        OPENAI_API_KEY: process.env.OPENAI_API_KEY!,
        DB_HOST: process.env.DB_HOST!,
        DB_PORT: process.env.DB_PORT!,
        DB_USER: process.env.DB_USER!,
        DB_PASSWORD: process.env.DB_PASSWORD!,
        DB_NAME: process.env.DB_NAME!,
      },
    });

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

    // Create API Gateway REST API
    const api = new apigateway.RestApi(this, `ragh-${props!.stage}-ServingApi`, {
      restApiName: `RAG Serving API - ${props!.stage}`,
      description: "API Gateway for RAG serving lambda",
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ["Content-Type", "X-Amz-Date", "Authorization", "X-Api-Key"],
      },
    });

    // Create Lambda integration
    const lambdaIntegration = new apigateway.LambdaIntegration(servingLambda.function, {
      requestTemplates: { "application/json": '{"statusCode": "200"}' },
    });

    // Add /upload/presigned-url endpoint
    const uploadResource = api.root.addResource("upload");
    const presignedUrlResource = uploadResource.addResource("presigned-url");
    presignedUrlResource.addMethod("POST", lambdaIntegration);

    // Output the API Gateway URL
    new cdk.CfnOutput(this, "ServingApiUrl", {
      value: api.url,
      description: "URL of the Serving API Gateway",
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
