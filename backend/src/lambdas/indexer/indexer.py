import json
import logging

from embedder import OpenAiEmbedder
from parser import DocumentParser
from store import VectorStore

logger = logging.getLogger()
logger.setLevel(logging.INFO)

def lambda_handler(event, _context):
    if not "Records" in event:
        logger.error(f"Invalid event: {json.dumps(event)}")
        return {
            'statusCode': 400,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
        }

    try:
        for record in event["Records"]:
            bucket_name = record["s3"]["bucket"]["name"]
            file_name = record["s3"]["object"]["key"]
            logger.info(f"Indexing {bucket_name}::{file_name}")
            chunks = DocumentParser(bucket_name).parse(file_name)
            chunks = OpenAiEmbedder().process_chunks(chunks, file_name)
            VectorStore().store_chunks(chunks)
        
            logger.info(f"Storing {len(chunks)} chunks to PostgreSQL")
            VectorStore().store_chunks(chunks)

        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'message': 'Success',
            })
        }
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