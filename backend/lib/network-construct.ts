import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';

export interface NetworkConstructProps {
    stage: string;
}

export class NetworkConstruct extends Construct {
    public readonly vpc: ec2.Vpc;
    
    constructor(scope: Construct, id: string, props: NetworkConstructProps) {
        super(scope, id);
        
        this.vpc = new ec2.Vpc(this, 'VPC', {
            vpcName: `ragathome-vpc-${props.stage}`,
            maxAzs: 2,
            cidr: '10.0.0.0/16',
            natGateways: 1,
            subnetConfiguration: [
                {
                    name: 'public',
                    subnetType: ec2.SubnetType.PUBLIC,
                    cidrMask: 24,
                },
                {
                    name: 'private',
                    subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
                    cidrMask: 24,
                },
            ],
        });
        
        new cdk.CfnOutput(this, 'VpcId', {
            value: this.vpc.vpcId,
            description: 'VPC ID',
        });
        
        new cdk.CfnOutput(this, 'PublicSubnets', {
            value: JSON.stringify(this.vpc.publicSubnets.map(subnet => subnet.subnetId)),
            description: 'Public Subnet IDs',
        });
        
        new cdk.CfnOutput(this, 'PrivateSubnets', {
            value: JSON.stringify(this.vpc.privateSubnets.map(subnet => subnet.subnetId)),
            description: 'Private Subnet IDs',
        });
        
        new cdk.CfnOutput(this, 'IsolatedSubnets', {
            value: JSON.stringify(this.vpc.isolatedSubnets.map(subnet => subnet.subnetId)),
            description: 'Isolated Subnet IDs',
        });
    }
}