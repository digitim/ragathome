This is a fairly simple project that demos finding and using additional supporting context from provided documents to answer user questions in a certain domain.
Inspired by my SOs' problem with finding required info in a pile of various pdfs on a new job.

The approach is known as [RAG](https://arxiv.org/abs/2005.11401) - Retrieval-Augmented Generation.
It boils down to finding snippets of text that seem relevant to the user query, and including them as LLM context.
So this is a RAG we have at home.

This project is organized as a monorepo, with several modules, deployed separately:
* /backend - infra and backend serving



