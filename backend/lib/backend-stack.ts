import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';

export interface BackendStackProps extends cdk.StackProps {
  stage: string;
}


export class BackendStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: BackendStackProps) {
    super(scope, id, props);

    // todo S3 bucket
  }
}
