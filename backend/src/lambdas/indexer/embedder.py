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
        self._cache = {}
        logger.info(f"available resources: {os.listdir('./resources')}")
        if isfile('./resources/cached_embeddings.json'):
            logger.info("Loading cached embeddings")
            with open('./resources/cached_embeddings.json', 'r') as f:
                self._cache = json.load(f)
                logger.info(f"Loaded {len(self._cache)} cached embeddings")

    def _embed(self, snippet):
        return self._client.embeddings.create(
            input=snippet,
            model="text-embedding-3-small",
        ).data[0].embedding
        
    def process_chunks(self, chunks):
        for chunk in chunks:
            # each chunk contains page_content and metadata
            chunk.embedding = self._embed(chunk.page_content)
            break  # todo - testing
        
        embeddings = [chunk.embedding for chunk in chunks if chunk.embedding is not None]

        with open('./resources/embeddings.json', 'w') as f:
            json.dump(embeddings, f, indent=2)
        logger.info(f"Saved {len(embeddings)} embeddings")

        return chunks
