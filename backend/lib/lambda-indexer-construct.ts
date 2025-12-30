import * as cdk from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as logs from "aws-cdk-lib/aws-logs";
import { Construct } from "constructs";

export interface LambdaIndexerProps {
    stage: string;
    env?: { [key: string]: string };
}

export class LambdaIndexer extends Construct {
    public readonly function: lambda.Function;

    constructor(scope: Construct, props: LambdaIndexerProps) {
        const id = "Indexer";
        const lambdaName = `ragh-${props.stage}-${id}Lambda`;
        super(scope, id);

        this.function = new lambda.Function(this, "lambdaName", {
            runtime: lambda.Runtime.PYTHON_3_12,
            handler: "indexer.lambda_handler",
            code: lambda.Code.fromAsset("src/lambdas/indexer"),
            functionName: lambdaName,
            timeout: cdk.Duration.minutes(5),
            memorySize: 512,
            environment: props.env,
            logRetention: logs.RetentionDays.TWO_WEEKS,
        });
    }
}