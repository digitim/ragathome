## Useful commands

- `npm run build` compile typescript to js
- `npm run watch` watch for changes and compile
- `npm run test` perform the jest unit tests
- `npx cdk deploy` deploy this stack to your default AWS account/region
- `npx cdk diff` compare deployed stack with current state
- `npx cdk synth` emits the synthesized CloudFormation template

# Backend module

## Overview

This module contains infrastructure and backend logic: vpc/network, database, lambdas, etc.
Using AWS CDK.

## CDK

Note: CDK needs at least node 20

`nvm install 20 && nvm alias default 20 && nvm use node`

To switch between installed versions: `nvm use ###`.

**Properties**:

env.[stage name] files are used for setting environment properties.

- DB_USERNAME - (optional) defaults to 'cluster_admin'

- DB_PASSWORD - (optional) specifies password (non-prod only). Otherwise creates rds.DatabaseSecret

### Deploying

Add a profile to ~/.aws/credentials (e.g. "sandbox").

Bootstrap:

```bash
export MY_ACCOUNT_ID=###
export REGION=us-west-2
cdk bootstrap aws://$MY_ACCOUNT_ID/$REGION --profile sandbox
```

Building/deploying (e.g. for local stage):

```bash
cdk synth
cdk deploy --profile sandbox -c stage=dev
```

Cleaning up:

```bash
cdk destroy --profile sandbox -c stage=dev
```

### S3 cleanup on deletion

To clean up S3 bucket on deletion, using [S3_DeleteBucketContents](https://github.com/aws-cloudformation/community-registry-extensions/tree/main/resources/S3_DeleteBucketContents) community extension. In needs to be enabled in you account/region, otherwise you will get “Unrecognized resource types: [AwsCommunity::S3::DeleteBucketContents]” error. You would need to create IAM [role](https://github.com/aws-cloudformation/community-registry-extensions/blob/main/resources/S3_DeleteBucketContents/resource-role-prod.yaml) to allow corresponding S3 actions.

## Database

Choice of database was guided by several considerations.

1. support vector search.
   A number of databases/plugins currently offer this feature:

- [Mosaic AI vector search](https://docs.databricks.com/en/generative-ai/vector-search.html) in databricks
- [Atlas vector search](https://www.mongodb.com/products/platform/atlas-vector-search) in MongoDb
- [AWS OpenSearch](https://aws.amazon.com/blogs/big-data/amazon-opensearch-services-vector-database-capabilities-explained/)
- Postgres [pgvector](https://github.com/pgvector/pgvector) extension (needs version 13+).
- (list isn't exhaustive, there are more options out there, e.g. see [vector stores in LangChain](https://python.langchain.com/docs/integrations/vectorstores/) )

2. Support storing additional metadata. This isn't particularly restrictive, due to low volume, and lack of complex relations.

3. Cheap. Since it is a small-scale project, there is a strong preference to NOT pay for keeping any big db instances constantly running.

Hence, I have chosen the serverless version of postgres in AWS.

For storing library, using [PGVector from langchain](https://docs.langchain.com/oss/python/integrations/vectorstores/pgvector), because it provides a simpler api (auto-manages tables, for example).

## Embedding model

There's a fairly long [list](https://huggingface.co/spaces/mteb/leaderboard) of available pre-trained embedding models. Some are accessible via API, some can be self-hosted.
For the actual production use-case, it would have been wise to test a number of different models and pick the best for my domain.
However, I do not really have enough examples for reliable scoring, so instead taking a "good enough" approach with [text-embedding-3-small](https://platform.openai.com/docs/guides/embeddings#do-v3-embedding-models-know-about-recent-events) (available via API).

## Indexing

Using [LangChain PyPDFLoader](https://python.langchain.com/docs/integrations/document_loaders/pypdfloader/) to split pdf into pages, with further chunking by RecursiveCharacterTextSplitter

There is a check for already indexed chunks (using hashes, collisions are considered too low probability to deal with). However, I currently do not replace already existing chunks for the file name if the content has changed. Neither do I support doc removal from the index. Both of these can be added using the file_name attribute in the metadata (or possibly by maintaining a separate table/entity for keeping track of file chunks).

## Local unit-testing

Lambda functions live in their own directories. You can congifure a [venv](https://docs.python.org/3/library/venv.html) there. E.g. for indexer

```bash
cd src/lambdas/indexer
python3 -m venv ./venv
source ./venv/bin/activate
pip install -r requirements.txt
# to update requirements after installing something additional:
# pip freeze > requirements.txt

```

### Using docker to run local environment

```
docker-compose build
docker-compose run
```

Db will run on 127.0.0.1:5433 (see docker-compose.yml)
Set DB_USERNAME and DB_PASSWORD in env.local file

For cdk build, use cdklocal:

```bash
# add to /etc/hosts::
# 127.0.0.1       digitim-ragathome-internal-local.s3.localhost.localstack.cloud
export CDK_DEFAULT_REGION=us-east-1
export CDK_DEFAULT_ACCOUNT=000000000000
export AWS_ACCESS_KEY_ID=000000000000
export AWS_SECRET_ACCESS_KEY=local
export AWS_REGION=us-east-1
export AWS_ENDPOINT_URL=http://localhost:4566
export AWS_ENDPOINT_URL_S3=http://s3.localhost.localstack.cloud:4566

cdk synth -c stage=local
# with localstack container running:
alias cdklocal='node_modules/.bin/cdklocal'
cdklocal bootstrap -c stage=local && cdklocal deploy -c stage=local --require-approval never
```

To access awscli in localstack, go into container, run

```bash
awslocal configure
# use values of AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY from docker-compose
# now you can run normal commands like:
awslocal cloudformation list-stacks
# list buckets:
awslocal s3 ls
# to put files into docker S3, take from mounted directory /exchange, e.g.:
awslocal s3 cp /exchange/test_text.pdf s3://digitim-ragathome-internal-local/test_text.pdf
# list files in bucket:
awslocal s3 ls s3://digitim-ragathome-internal-local
# invoke lambda with test event
awslocal lambda invoke --function-name ragh-local-IndexerLambda --payload '{"target_file":"test_text.pdf"}' outfile.txt
```

## References

good intro to [creating TS/cdk module](https://catalog.us-east-1.prod.workshops.aws/workshops/10141411-0192-4021-afa8-2436f3c66bd8/en-US/2000-typescript-workshop/200-create-project)
