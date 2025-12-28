import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import { BucketConstruct } from "./bucket-construct";
import { DatabaseConstruct } from "./database-construct";
import { NetworkConstruct } from "./network-construct";

export interface BackendStackProps extends cdk.StackProps {
  stage: string;
}

export class BackendStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: BackendStackProps) {
    super(scope, id, props);

    const exchangeBucket = new BucketConstruct(
      this,
      "DocumentStorageBucket",
      { stage: props!.stage }
    );

    const network = new NetworkConstruct(this, "VPC", { stage: props!.stage });

    const db = new DatabaseConstruct(this, "PgDb", { vpc: network.vpc, stage: props!.stage });
    
  }
}
