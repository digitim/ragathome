#!/bin/bash
# https://docs.localstack.cloud/user-guide/integrations/aws-cdk/
export MY_ACCOUNT_ID=$AWS_ACCESS_KEY_ID
# add  --verbose --debug to cdk commands for troubleshooting
cd /code && cdk synth -c stage=local && echo "synthed" && cdklocal bootstrap -c stage=local && echo "deploying" && cdklocal deploy -c stage=local --require-approval never
# to leave cdk container running, uncomment:
tail -f /dev/null
