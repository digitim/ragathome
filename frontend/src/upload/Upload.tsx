import React, { useState } from 'react';
import FileModal from './FileModal';
import { getApiUrl } from '../config';
import './Upload.css';

interface UploadResponse {
  url: string;
  fileName?: string;
}

const Upload: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleFileSelect = async (file: File) => {
    setIsUploading(true);
    setError(null);
    setSuccess(null);

    try {
      console.log('file name:', file.name);
      // Step 1: Get pre-signed URL from backend
      const presignedUrlResponse = await fetch(getApiUrl('/upload/presigned-url'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
        }),
      });

      if (!presignedUrlResponse.ok) {
        const errorData = await presignedUrlResponse.json().catch(() => ({}));
        throw new Error(
          errorData.message || `Failed to get pre-signed URL: ${presignedUrlResponse.statusText}`
        );
      }
      console.log('generatedUrlResponse:', presignedUrlResponse);

      const generatedUrl: UploadResponse = await presignedUrlResponse.json();
      const presignedUrl = generatedUrl.url;

      if (!presignedUrl) {
        throw new Error('No pre-signed URL received from server');
      }

      // Step 2: Upload file to S3 using pre-signed URL
      const uploadResponse = await fetch(presignedUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
        },
        body: file,
      });

      if (!uploadResponse.ok) {
        throw new Error(`Failed to upload file to S3: ${uploadResponse.statusText}`);
      }

      setSuccess(`File "${file.name}" uploaded successfully!`);
      setIsModalOpen(false);
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(errorMessage);
      setTimeout(() => {
        setError(null);
      }, 5000);
      console.error('Upload error:', err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleCloseModal = () => {
    if (!isUploading) {
      setIsModalOpen(false);
      setError(null);
    }
  };

  return (
    <>
      <button
        className="upload-button"
        onClick={() => setIsModalOpen(true)}
        disabled={isUploading}
        aria-label="Upload file"
      >
        Upload
      </button>

      {success && (
        <div className="upload-notification upload-success" role="alert">
          {success}
        </div>
      )}

      {error && (
        <div className="upload-notification upload-error" role="alert">
          {error}
        </div>
      )}

      <FileModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onFileSelect={handleFileSelect}
        acceptedFileTypes=".pdf,.txt,.doc,.docx,.csv"
        maxFileSize={50 * 1024 * 1024} // 50MB
      />
    </>
  );
};

export default Upload;
