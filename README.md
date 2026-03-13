This is a fairly simple project that demos finding and using additional supporting context from provided documents to answer user questions in a certain domain.
Inspired by my SOs' problem with finding required info in a pile of various pdfs on a new job.

Note: **work in progress** : this is not yet a stable version, not in the state I'm fine with the result

The approach is known as [RAG](https://arxiv.org/abs/2005.11401) - Retrieval-Augmented Generation.
It boils down to finding snippets of text that seem relevant to the user query, and including them as LLM context.
So this is a RAG we have at home.

This project is organized as a monorepo, with several modules, deployed separately:
* /backend - infra and backend serving. See Readme in the folder for more details
* /frontend - a very basic react app to access the backend

## Interaction
The frontend UI has a button to upload/add documents to the index, and a text input for querying

You can use a test pdf from indexer lambda test resources.

# Architecture
React front-end adds files to S3 bucket. From there those are chunked/indexed/embedded into postgres database with the pgvector extension.

Frontend can query backend against the index.


## Local testing
```
# to run frontend, cd to ./frontend folder and run
npm start

# backend requires running a docker container and deploying a cdk stack into it. See "Using docker" section in backend README

```

## Scaling to real use-cases
This is a very simplified demo. Real use-cases would likely work with multiple different data sources in numerous categories, and possibly stored in several databases. A big effort would go into result re-ranking strategy (e.g. using Reciprocal Rank Fusion).

Tuning chunking strategy would have a very big impact on the quality of results. Likely some overlap is needed between chunks

When working with PDFs specifically, those can include images that we'd also want to analyze.

An interesting experiment might be to set up and run an embedding model locally, to save on costs.

