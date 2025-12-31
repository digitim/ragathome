# Welcome to your CDK TypeScript project

This is a blank project for CDK development with TypeScript.

The `cdk.json` file tells the CDK Toolkit how to execute your app.

## Useful commands

* `npm run build`   compile typescript to js
* `npm run watch`   watch for changes and compile
* `npm run test`    perform the jest unit tests
* `npx cdk deploy`  deploy this stack to your default AWS account/region
* `npx cdk diff`    compare deployed stack with current state
* `npx cdk synth`   emits the synthesized CloudFormation template

# Backend module
## Overview
This module contains infrastructure and backend logic: vpc/network, database, lambdas, etc.
Using AWS CDK.

## CDK
Note: CDK needs node 20


`nvm install 20 && nvm alias default 20 && nvm use node`


To go back to older version: `nvm use ###`. 

**Properties**:

env.[stage name] files are used for setting environment properties.

* DB_USERNAME - (optional) defaults to 'cluster_admin'

* DB_PASSWORD - (optional) specifies password (non-prod only). Otherwise creates rds.DatabaseSecret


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

## Database
Choice of database was guided by several considerations.
1. support vector search.
A number of databases/plugins currently offer this feature:
* [Mosaic AI vector search](https://docs.databricks.com/en/generative-ai/vector-search.html) in databricks
* [Atlas vector search](https://www.mongodb.com/products/platform/atlas-vector-search) in MongoDb
* [AWS OpenSearch](https://aws.amazon.com/blogs/big-data/amazon-opensearch-services-vector-database-capabilities-explained/)
* Postgres [pgvector](https://github.com/pgvector/pgvector) extension (needs version 13+).
* (list isn't exhaustive, there are more options out there)

2. Support storing additional metadata. This isn't particularly restrictive, due to low volume, and lack of complex relations.

3. Cheap. Since it is a small-scale project, there is a strong preference to NOT pay for keeping any big db instances constantly running.

Hence, I have chosen the serverless version of postgres in AWS.


## Embedding model
There's a fairly long [list](https://huggingface.co/spaces/mteb/leaderboard) of available pre-trained embedding models. Some are accessible via API, some can be self-hosted.
For the actual production use-case, it would have been wise to test a number of different models and pick the best for my domain.
However, I do not really have enough examples for reliable scoring, so instead taking a "good enough" approach with [text-embedding-3-small](https://platform.openai.com/docs/guides/embeddings#do-v3-embedding-models-know-about-recent-events) (available via API).

# Local testing
Using docker

```
docker-compose build
docker-compose run
```

Db will run on 127.0.0.1:5433 (see docker-compose.yml)
Set DB_USERNAME and DB_PASSWORD in env.local file

To access awscli in localstack, go into container, run
```bash
awslocal configure
# use values of AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY from docker-compose
# now you can run normal commands like:
awslocal cloudformation list-stacks
awslocal s3 ls
```



