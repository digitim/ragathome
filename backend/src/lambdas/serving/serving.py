import boto3
import logging
import os
from fastapi import FastAPI, HTTPException
from mangum import Mangum
from pydantic import BaseModel

logger = logging.getLogger()
logger.setLevel(logging.INFO)

app = FastAPI(title="RAG Serving API")


class PresignedUrlRequest(BaseModel):
    fileName: str


class PresignedUrlResponse(BaseModel):
    url: str
    fileName: str


def get_s3_client():
    """Get S3 client configured with S3_ENDPOINT_URL if provided"""
    if not os.environ.get("S3_ENDPOINT_URL"):
        return boto3.client("s3")
    else:
        # in local need a number of overrides from default values
        return boto3.client(
            "s3",
            region_name=os.environ.get("AWS_REGION", "us-east-1"),
            aws_access_key_id=os.environ.get("AWS_ACCESS_KEY_ID"),
            aws_secret_access_key=os.environ.get("AWS_SECRET_ACCESS_KEY"),
            endpoint_url=os.environ.get("S3_ENDPOINT_URL"),
            # https://boto3.amazonaws.com/v1/documentation/api/1.9.42/guide/s3.html
            # https://github.com/localstack/localstack/issues/1180
            config=boto3.session.Config(s3={"addressing_style": "virtual"})
        )


@app.post("/upload/presigned-url", response_model=PresignedUrlResponse)
async def create_presigned_url(request: PresignedUrlRequest):
    """Generate a presigned S3 URL for file upload"""
    try:
        bucket_name = os.environ.get("FILE_BUCKET")
        if not bucket_name:
            logger.error("FILE_BUCKET environment variable is not set")
            raise HTTPException(
                status_code=500, detail="FILE_BUCKET environment variable is not configured"
            )

        s3_client = get_s3_client()
        
        presigned_url = s3_client.generate_presigned_url(
            "put_object",
            Params={"Bucket": bucket_name, "Key": request.fileName},
            ExpiresIn=3600, # URL expires in 1 hour (3600 seconds)
        )

        logger.info(f"Generated presigned URL for file: {request.fileName}")

        return PresignedUrlResponse(url=presigned_url, fileName=request.fileName)

    except Exception as e:
        logger.error(f"Error generating presigned URL: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate presigned URL: {str(e)}")


# Mangum adapter to run FastAPI on AWS Lambda
handler = Mangum(app)
