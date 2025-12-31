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

        if (props!.stage !== "local") {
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
        } else {
            // in local we have cdk running inside container
            // PythonFunction won't work (Error: spawnSync docker ENOENT), since no docker inside docker
            // We can use local command to bundle.
            // Technically, we need to build on an aws lambda image for full library compatibility.
            // But for our simple case this should be close enough.
            // Create a lambda layer for Python dependencies
            const layerName = `${lambdaName}LibLayer`;
            const libLayer = new lambda.LayerVersion(this, layerName, {
                layerVersionName: layerName,
                code: lambda.Code.fromAsset("src/lambdas/indexer", {
                    bundling: {
                        image: lambda.Runtime.PYTHON_3_12.bundlingImage,
                        command: ["bash", "-c", "pip install -r requirements.txt -t /asset-output/python/lib/python3.12/site-packages/"],
                        local: {
                            tryBundle(outputDir: string) {
                                console.log(`Bundling layer locally for ${layerName} into ${outputDir}`);
                                const result = spawnSync('bash', ['-c', `
                                    mkdir -p ${outputDir}/python/lib/python3.12/site-packages && 
                                    pip3 install -r src/lambdas/indexer/requirements.txt -t ${outputDir}/python/lib/python3.12/site-packages/
                                `], { stdio: 'inherit' });
                                return result.status === 0;
                            },
                        },
                    },
                }),
                compatibleRuntimes: [lambda.Runtime.PYTHON_3_12],
            });

            this.function = new lambda.Function(this, "lambdaName", {
                runtime: lambda.Runtime.PYTHON_3_12,
                handler: "indexer.lambda_handler",
                code: lambda.Code.fromAsset("/code/src/lambdas/indexer"),
                functionName: lambdaName,
                timeout: cdk.Duration.minutes(5),
                memorySize: 512,
                environment: props.env,
                logRetention: logs.RetentionDays.TWO_WEEKS,
                layers: [libLayer],
            });
        }
    }
}