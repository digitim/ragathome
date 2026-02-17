import React, { useState, useRef, DragEvent, ChangeEvent } from 'react';
import './FileModal.css';

interface FileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFileSelect: (file: File) => void;
  acceptedFileTypes?: string;
  maxFileSize?: number; // in bytes
}

const FileModal: React.FC<FileModalProps> = ({
  isOpen,
  onClose,
  onFileSelect,
  acceptedFileTypes = '*/*',
  maxFileSize,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const validateFile = (file: File): string | null => {
    if (maxFileSize && file.size > maxFileSize) {
      return `File size exceeds maximum allowed size of ${formatFileSize(maxFileSize)}`;
    }
    return null;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    setError(null);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) {
      setError('No files were dropped');
      return;
    }

    if (files.length > 1) {
      setError('Please drop only one file at a time');
      return;
    }

    const file = files[0];
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    onFileSelect(file);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) {
      return;
    }

    const file = files[0];
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    onFileSelect(file);
    
    // Reset the input so the same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="file-modal-backdrop" onClick={handleBackdropClick}>
      <div className="file-modal-container">
        <div className="file-modal-header">
          <h2>Upload File</h2>
          <button className="file-modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="file-modal-content">
          <div
            className={`file-drop-zone ${isDragging ? 'dragging' : ''} ${error ? 'error' : ''}`}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            <div className="file-drop-zone-content">
              <div className="file-drop-icon">📄</div>
              <p className="file-drop-text">
                {isDragging ? 'Drop your file here' : 'Drag and drop your file here'}
              </p>
              <p className="file-drop-hint">or</p>
              <button className="file-browse-button" onClick={handleBrowseClick}>
                Browse Files
              </button>
              <input
                ref={fileInputRef}
                type="file"
                className="file-input-hidden"
                accept={acceptedFileTypes}
                onChange={handleFileInputChange}
                aria-label="File input"
              />
              {maxFileSize && (
                <p className="file-size-hint">
                  Maximum file size: {formatFileSize(maxFileSize)}
                </p>
              )}
            </div>
          </div>

          {error && (
            <div className="file-modal-error" role="alert">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FileModal;
