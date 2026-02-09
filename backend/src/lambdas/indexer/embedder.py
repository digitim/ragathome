import hashlib
import json
import logging
import os

from openai import OpenAI
from os.path import isfile

logger = logging.getLogger()
logger.setLevel(logging.INFO)


class OpenAiEmbedder:
    def __init__(self):
        if not os.environ.get("OPENAI_API_KEY"):
            raise ValueError("OPENAI_API_KEY environment variable must be set")

        self._client = OpenAI()
        # since I am testing the same snippets locally multiple times, I use a very simple cache to save a bit on api calls
        # going to remove this later, this isn't a good practice for production
        self._cache = {}
        logger.info(f"available resources: {os.listdir('./resources')}")
        if isfile('./resources/cached_embeddings.json'):
            logger.info("Loading cached embeddings")
            with open('./resources/cached_embeddings.json', 'r') as f:
                for line in f:
                    tuple_data = json.loads(line.strip())
                    chunk_hash = tuple_data[0]
                    embedding = tuple_data[1]
                    self._cache[chunk_hash] = embedding
                logger.info(f"Loaded {len(self._cache)} cached embeddings")

    def _embed(self, snippet):
        return self._client.embeddings.create(
            input=snippet,
            model="text-embedding-3-small",
        ).data[0].embedding
        
    def process_chunks(self, chunks):
        processed_chunks = []

        non_cached_embeddings = []
        for chunk in chunks:
            # each chunk contains page_content and metadata
            chunk_hash = hashlib.sha256(chunk.page_content.encode()).hexdigest(4)
            if chunk_hash in self._cache:
                logger.info(f"Using cached embedding for chunk {chunk_hash}")
                chunk.embedding = self._cache[chunk_hash]
            else:
                logger.info(f"Embedding chunk {chunk_hash}")
                chunk.embedding = self._embed(chunk.page_content)

                if chunk.embedding is not None:
                        logger.info(f"Caching embedding for chunk {chunk_hash}: {chunk.embedding}")
                        self._cache[chunk_hash] = chunk.embedding
                        non_cached_embeddings.append((chunk_hash, chunk.embedding))
                else:
                    logger.warning(f"Failed to embed chunk {chunk}")
                    # going to ignore non-processed ones, not critical for our use-case
            
            if chunk.embedding is not None:
                processed_chunks.append(chunk)

        if len(non_cached_embeddings) > 0:
            with open('./resources/cached_embeddings.json', 'a') as f:
                f.write(json.dumps((chunk_hash, chunk.embedding)) + '\n')
        return chunks
