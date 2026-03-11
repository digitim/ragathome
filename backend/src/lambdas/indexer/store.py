import hashlib
import logging
import os
from typing import List

import psycopg2
from langchain_community.vectorstores import PGVector
from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings

logger = logging.getLogger()
logger.setLevel(logging.INFO)


class PrecomputedEmbeddings(Embeddings):
    def __init__(self, chunks: List[Document]):
        self._chunk_embeddings = {}
        for chunk in chunks:
            # Embeddings are stored in metadata because we are currently doing it in another step
            # clearly would be better to move into embed_documents, not deal with metadata and mapping.
            # But keeping as is for now in case I decide to move away rom PGVector after testing
            if not chunk.metadata or not 'embedding' in chunk.metadata or not 'chunk_hash' in chunk.metadata:
                raise ValueError(f"Chunk {chunk.metadata['chunk_hash']} has no embedding or chunk_hash")
            
            chunk_hash = chunk.metadata['chunk_hash']
            embedding = chunk.metadata['embedding']
            del chunk.metadata['embedding']
            if embedding is None:
                raise ValueError(f"Chunk {chunk_hash} has no embedding")
            self._chunk_embeddings[chunk.page_content] = embedding
    
    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        embeddings = []
        for text in texts:
            if text in self._chunk_embeddings:
                embeddings.append(self._chunk_embeddings[text])
            else:
                logger.warning(f"No embedding found for text: {text[:50]}...")
                # Return zero vector as fallback (shouldn't happen in practice)
                # OpenAI text-embedding-3-small has 1536 dimensions
                embeddings.append([0.0] * 1536)
        return embeddings
    
    def embed_query(self, text: str) -> List[float]:
        if text in self._chunk_embeddings:
            return self._chunk_embeddings[text]
        logger.warning(f"No embedding found for query: {text[:50]}...")
        return [0.0] * 1536  # Fallback zero vector


class VectorStore:
    def __init__(self):
        # Get database connection parameters from environment variables
        # Default to local docker-compose values if not set
        self.db_host = os.environ.get("DB_HOST", "localhost")
        self.db_port = os.environ.get("DB_PORT", "5432")
        self.db_user = os.environ.get("DB_USER", os.environ.get("DB_USERNAME", "ragh"))
        self.db_password = os.environ.get("DB_PASSWORD", "docdocrag")
        self.db_name = os.environ.get("DB_NAME", os.environ.get("POSTGRES_DB", "ragh"))
        self.collection_name = os.environ.get("VECTOR_COLLECTION_NAME", "document_embeddings")

        # Construct connection string for PGVector
        self.connection_string = (
            f"postgresql://{self.db_user}:{self.db_password}@"
            f"{self.db_host}:{self.db_port}/{self.db_name}"
        )
        
        # logger.info(f"Initializing vector store with connection to {self.db_host}:{self.db_port}/{self.db_name}")
    
    def store_chunks(self, chunks: List[Document]):
        # Filter chunks that have embeddings in metadata
        chunks_with_embeddings = [
            chunk for chunk in chunks 
            if chunk.metadata and 'embedding' in chunk.metadata and chunk.metadata['embedding'] is not None
        ]

        logger.info(f"Storing {len(chunks_with_embeddings)} chunks with embeddings")
        
        # Create embedding function that uses precomputed embeddings
        embeddings = PrecomputedEmbeddings(chunks_with_embeddings)
        
        
        try:
            PGVector.from_documents(
                documents=chunks_with_embeddings,
                embedding=embeddings,
                collection_name=self.collection_name,
                connection_string=self.connection_string,
                pre_delete_collection=False,  # Don't delete existing data
            )
            logger.info(f"Successfully stored {len(chunks_with_embeddings)} chunks in collection '{self.collection_name}'")
            # Note: this currently does not replace existing chunks for the file(s) with the same name.
            # We would need to query by file_name in cmetadata to check
        except Exception as e:
            logger.error(f"Error storing chunks in database: {str(e)}")
            raise

    def check_present(self, chunk_hash: str) -> bool:
        try:
            with psycopg2.connect(self.connection_string) as conn:
                with conn.cursor() as cursor:
                    # Query the langchain_pg_embedding table for the hash in metadata
                    # PGVector stores metadata in a JSONB column called 'cmetadata'
                    query = """
                        SELECT 1 
                        FROM langchain_pg_embedding 
                        WHERE collection_id = (
                            SELECT uuid FROM langchain_pg_collection WHERE name = %s
                        )
                        AND cmetadata->>'chunk_hash' = %s 
                        LIMIT 1
                    """
                    
                    cursor.execute(query, (self.collection_name, chunk_hash))
                    result = cursor.fetchone()
                    
                    return result is not None
            
        except Exception as e:
            logger.error(f"Error checking for chunk hash in database: {str(e)}")
            # Return False on error to be safe (assume not present)
            return False
