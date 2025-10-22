import React, { useState } from 'react';
import { authorizedAxios } from '../../axios';

export const UploadDocuments = () => {
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            if (file.type === 'application/pdf' || 
                file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
                file.name.toLowerCase().endsWith('.pdf') ||
                file.name.toLowerCase().endsWith('.docx')) {
                setSelectedFile(file);
                setUploadStatus('idle');
                setMessage('');
            } else {
                setMessage('Please select a PDF or DOCX file only.');
                setUploadStatus('error');
            }
        }
    };

    const handleUpload = async () => {
        if (!selectedFile) return;

        try {
            setIsUploading(true);
            setUploadStatus('idle');
            setMessage('');

            const formData = new FormData();
            formData.append('file', selectedFile);

            const response = await authorizedAxios.post(`${import.meta.env.VITE_API_URL}/rag/upload`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });

            setUploadStatus('success');
            setMessage('Document uploaded successfully!');
            setSelectedFile(null);
            
            // Reset file input
            const fileInput = document.getElementById('pdf-upload') as HTMLInputElement;
            if (fileInput) fileInput.value = '';

        } catch (error: any) {
            console.error('Upload error:', error);
            setUploadStatus('error');
            setMessage(error.response?.data?.message || 'Failed to upload document. Please try again.');
        } finally {
            setIsUploading(false);
        }
    };

    const handleRemoveFile = () => {
        setSelectedFile(null);
        setUploadStatus('idle');
        setMessage('');
        const fileInput = document.getElementById('pdf-upload') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
    };

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-2xl mx-auto px-4">
                <div className="bg-white rounded-lg shadow-md p-6">
                    <div className="mb-6">
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">Upload Documents</h1>
                        <p className="text-gray-600">
                            Upload PDF or DOCX documents to enhance the AI assistant's knowledge base. 
                            These documents will be processed and made searchable through RAG.
                        </p>
                    </div>

                    <div className="space-y-6">
                        {/* File Upload Area */}
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                            <div className="space-y-4">
                                <div className="flex justify-center">
                                    <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                    </svg>
                                </div>
                                
                                <div>
                                    <label htmlFor="pdf-upload" className="cursor-pointer">
                                        <span className="text-lg font-medium text-gray-700">
                                            {selectedFile ? selectedFile.name : 'Choose PDF or DOCX file to upload'}
                                        </span>
                                        <input
                                            id="pdf-upload"
                                            type="file"
                                            accept=".pdf,.docx"
                                            onChange={handleFileSelect}
                                            className="hidden"
                                        />
                                    </label>
                                    <p className="text-sm text-gray-500 mt-2">
                                        PDF and DOCX files are supported
                                    </p>
                                </div>

                                {selectedFile && (
                                    <div className="flex items-center justify-center space-x-4">
                                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                            <span>{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</span>
                                        </div>
                                        <button
                                            onClick={handleRemoveFile}
                                            className="text-red-500 hover:text-red-700 transition-colors"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Upload Button */}
                        <div className="flex justify-center">
                            <button
                                onClick={handleUpload}
                                disabled={!selectedFile || isUploading}
                                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                            >
                                {isUploading ? (
                                    <>
                                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                                        <span>Uploading...</span>
                                    </>
                                ) : (
                                    <>
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                        </svg>
                                        <span>Upload Document</span>
                                    </>
                                )}
                            </button>
                        </div>

                        {/* Status Message */}
                        {message && (
                            <div className={`p-4 rounded-lg ${
                                uploadStatus === 'success' 
                                    ? 'bg-green-50 border border-green-200 text-green-800' 
                                    : uploadStatus === 'error'
                                    ? 'bg-red-50 border border-red-200 text-red-800'
                                    : 'bg-blue-50 border border-blue-200 text-blue-800'
                            }`}>
                                <div className="flex items-center space-x-2">
                                    {uploadStatus === 'success' ? (
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                    ) : uploadStatus === 'error' ? (
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    ) : (
                                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                                    )}
                                    <span>{message}</span>
                                </div>
                            </div>
                        )}

                        {/* Instructions */}
                        <div className="bg-gray-50 rounded-lg p-4">
                            <h3 className="font-medium text-gray-900 mb-2">How it works:</h3>
                            <ul className="text-sm text-gray-600 space-y-1">
                                <li>• Upload PDF or DOCX documents to add them to the knowledge base</li>
                                <li>• Documents are processed and made searchable through AI</li>
                                <li>• You can query these documents using the AI voice assistant</li>
                                <li>• PDF and DOCX files are currently supported</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
