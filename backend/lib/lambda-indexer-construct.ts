import * as cdk from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as logs from "aws-cdk-lib/aws-logs";
import * as python from "@aws-cdk/aws-lambda-python-alpha";
import { Construct } from "constructs";
import { spawnSync } from "child_process";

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

        // https://docs.aws.amazon.com/cdk/api/v2/docs/aws-lambda-python-alpha-readme.html
        // PythonFunction construct is experimental
        // without it would need to use bundling command to handle dependencies
        // I'm using requirements.txt file
        this.function = new python.PythonFunction(this, lambdaName, {
            runtime: lambda.Runtime.PYTHON_3_12,
            entry: "src/lambdas/indexer",
            index: "indexer.py",
            bundling: {
                // translates to `rsync --exclude='venv'`
                assetExcludes: ['venv'],
            },
            handler: 'lambda_handler',
            functionName: lambdaName,
            timeout: cdk.Duration.minutes(5),
            memorySize: 512,
            environment: props.env,
            logRetention: logs.RetentionDays.TWO_WEEKS, 
        });
    }
}
