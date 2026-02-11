import json
import logging

from embedder import OpenAiEmbedder
from parser import DocumentParser
from store import VectorStore

logger = logging.getLogger()
logger.setLevel(logging.INFO)

def lambda_handler(event, _context):
    try:
        logger.info(f"Received event: {json.dumps(event)}")

        logger.info(f"Retrieving: {event.get('target_file')}")
        file_name = event.get('target_file')
        chunks = DocumentParser().parse(file_name)

        chunks = OpenAiEmbedder().process_chunks(chunks, file_name)
        
        # Store chunks with embeddings to PostgreSQL
        logger.info(f"Storing {len(chunks)} chunks to PostgreSQL")
        VectorStore().store_chunks(chunks, file_name)

        response = {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'message': 'Success',
                'data': event
            })
        }
        
        return response
        
    except Exception as e:
        logger.error(f"Error processing request: {str(e)}")
        
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'error': 'Internal server error',
                'message': str(e)
            })
        }