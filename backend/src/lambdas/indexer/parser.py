import boto3
import logging
import os
import tempfile

from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter

logger = logging.getLogger()
logger.setLevel(logging.INFO)

class DocumentParser:
    def __init__(self):
        self.bucket_name = os.environ.get("FILE_BUCKET")
        logger.info(f"Using bucket: {self.bucket_name}")

        if not os.environ.get("S3_ENDPOINT_URL"):
            self.s3 = boto3.client("s3")
        else:
            # in local need a number of overrides from default values
            self.s3 = boto3.client(
                "s3",
                region_name=os.environ.get("AWS_REGION", "us-east-1"),
                aws_access_key_id=os.environ.get("AWS_ACCESS_KEY_ID"),
                aws_secret_access_key=os.environ.get("AWS_SECRET_ACCESS_KEY"),
                endpoint_url=os.environ.get("S3_ENDPOINT_URL"),
                # https://boto3.amazonaws.com/v1/documentation/api/1.9.42/guide/s3.html
                # https://github.com/localstack/localstack/issues/1180
                config=boto3.session.Config(s3={"addressing_style": "virtual"})
            )

    def parse(self, file_name):
        with tempfile.NamedTemporaryFile() as tmp_file:
            self.s3.download_fileobj(self.bucket_name, file_name, tmp_file)
            return self.chunk_pdf(tmp_file.name)
            # for publicly accessible file we could use CloudBlobLoader / GenericLoader instead of temp file

    def chunk_pdf(self, file):
        pages = PyPDFLoader(file).load()
        logger.info(f"Loaded {len(pages)} pages")

        splitter = RecursiveCharacterTextSplitter(
            chunk_size=1200, chunk_overlap=200, add_start_index=True
        )
        chunks = splitter.split_documents(pages)
        logger.info(f"parsed into {len(chunks)} chunks")

        return chunks