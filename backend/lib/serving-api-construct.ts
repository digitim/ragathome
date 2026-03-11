import * as cdk from "aws-cdk-lib";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as lambda from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";

export interface ServingApiConstructProps {
  stage: string;
  handler: lambda.IFunction;
  corsAllowOrigins?: string[];
}

export class ServingApiConstruct extends Construct {
  public readonly api: apigateway.RestApi;

  constructor(scope: Construct, props: ServingApiConstructProps) {
    const id = "ServingApi";
    super(scope, id);

    this.api = new apigateway.RestApi(this, id, {
      restApiName: `ragh-${props.stage}-ServingApi`,
      deploy: true,
      deployOptions: {
        stageName: props.stage,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: props.corsAllowOrigins ?? ["*"],
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ["*"],
      },
    });

    // use fixed api id locally: https://docs.localstack.cloud/user-guide/aws/apigateway/#custom-ids-for-api-gateway-resources-via-tags
    cdk.Tags.of(this.api).add("_custom_id_", "serving");

    this.api.root.addProxy({
      defaultIntegration: new apigateway.LambdaIntegration(props.handler, {
        proxy: true,
      }),
      anyMethod: true,
    });

    new cdk.CfnOutput(this, "ServingApiUrl", {
      value: this.api.url,
      description: "URL of the Serving API Gateway",
    });
  }
}
