import json
import logging

from embedder import OpenAiEmbedder
from parser import DocumentParser

logger = logging.getLogger()
logger.setLevel(logging.INFO)

def lambda_handler(event, _context):
    try:
        logger.info(f"Received event: {json.dumps(event)}")

        logger.info(f"Retrieving: {event.get('target_file')}")
        chunks = DocumentParser().parse(event.get('target_file'))

        OpenAiEmbedder().process_chunks(chunks)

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