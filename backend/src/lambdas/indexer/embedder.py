import hashlib
import json
import logging
import os

from openai import OpenAI

from store import VectorStore

logger = logging.getLogger()
logger.setLevel(logging.INFO)

class OpenAiEmbedder:
    def __init__(self):
        if not os.environ.get("OPENAI_API_KEY"):
            raise ValueError("OPENAI_API_KEY environment variable must be set")

        self._client = OpenAI()

        self.vector_store = VectorStore()

    def _embed(self, snippet):
        return self._client.embeddings.create(
            input=snippet,
            model="text-embedding-3-small",
        ).data[0].embedding
        
    def process_chunks(self, chunks, file_name):
        # note for future improvement: this makes single queries to both embedder and DB.
        # should be batched for efficiency.
        processed_chunks = []

        for chunk in chunks:
            # each chunk contains page_content and metadata
            chunk_hash = hashlib.sha256(chunk.page_content.encode()).hexdigest()[:10]
            if self.vector_store.check_present(chunk_hash):
                logger.info(f"Chunk {chunk_hash} already present in database")
                continue

            logger.info(f"Embedding chunk {chunk_hash}")
            embedding = self._embed(chunk.page_content)

            if embedding is not None:
                # Store embedding in metadata since Document doesn't support arbitrary attributes
                if chunk.metadata is None:
                    chunk.metadata = {}
                chunk.metadata['embedding'] = embedding
                chunk.metadata['file_name'] = file_name
                chunk.metadata['chunk_hash'] = chunk_hash
                processed_chunks.append(chunk)
            else:
                logger.warning(f"Failed to embed chunk {chunk}")
                # going to ignore non-processed ones, not critical for our use-case
            
        return processed_chunks
