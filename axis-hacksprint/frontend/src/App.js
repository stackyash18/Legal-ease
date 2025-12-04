import React, { useState } from 'react';
import axios from 'axios';

function App() {
  const [file, setFile] = useState(null);
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [documentInfo, setDocumentInfo] = useState(null);
  const [keywords, setKeywords] = useState([]);
  const [wordCount, setWordCount] = useState(0);
  const [extractedPreview, setExtractedPreview] = useState('');

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setError('');
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file first');
      return;
    }

    const formData = new FormData();
    formData.append('document', file);
    
    setLoading(true);
    setSummary('');
    setError('');
    setDocumentInfo(null);
    setKeywords([]);
    setWordCount(0);
    setExtractedPreview('');

    try {
      console.log('Uploading file:', file.name);
      
      const response = await axios.post('http://localhost:5000/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        timeout: 60000 
      });
      
      console.log('Response received:', response.data);
      
      setSummary(response.data.summary || "Summary generated successfully");
      
      if (response.data.documentInfo) {
        setDocumentInfo(response.data.documentInfo);
        setKeywords(response.data.documentInfo.keywords || []);
        setWordCount(response.data.documentInfo.word_count || response.data.wordCount || 0);
      }
      
      if (response.data.extractedPreview) {
        setExtractedPreview(response.data.extractedPreview);
      }
      
      if (response.data.note) {
        setError(response.data.note); 
      }
      
    } catch (err) {
      console.error('Upload error details:', err);
      
      const fallbackSummary = `File Uploaded: ${file.name}
Type: ${file.type || file.name.split('.').pop().toUpperCase()}
Size: ${(file.size / 1024).toFixed(1)} KB
Upload Time: ${new Date().toLocaleTimeString()}

Next Steps:
1. Ensure backend is running: node server.js
2. Ensure AI service is running: python main.py
3. Try a simple .txt file first
4. Check console for detailed errors

Error: ${err.message || 'Unknown error'}`;
      
      setSummary(fallbackSummary);
      setKeywords(['uploaded', 'file', 'processing']);
      setDocumentInfo({ type: 'Uploaded File', keywords: ['uploaded', 'file'] });
      
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else if (err.code === 'ECONNREFUSED') {
        setError('Backend server not running. Run: node server.js');
      } else if (err.message.includes('timeout')) {
        setError('Request timed out. File might be too large.');
      } else {
        setError(`Upload failed: ${err.message}`);
      }
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-10 text-slate-600" style={{ fontFamily: 'Arial, Calibri, sans-serif' }}>
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <header className="text-center mb-12 pt-6">
          <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 uppercase tracking-widest">
            Legal Document Summarizer
          </h1>
          <p className="text-slate-500 text-lg">
            Upload legal documents (PDF/Images) and get AI-powered summaries
          </p>
        </header>

        {/* Main Card */}
        <div className="bg-white border border-slate-200 p-8 md:p-12 mb-12">
          
          {/* Upload Section */}
          <div className="mb-12">
            <h2 className="text-xl font-semibold text-slate-800 mb-6 border-l-4 border-blue-600 pl-4">
              1. Upload Document
            </h2>
            
            <div className="bg-slate-50 border-2 border-dashed border-slate-300 p-12 text-center hover:bg-slate-100 hover:border-blue-400 transition-all cursor-pointer relative">
              <div className="mb-6">
                <svg className="w-16 h-16 mx-auto text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
                </svg>
              </div>
              
              <input 
                type="file" 
                onChange={handleFileChange}
                accept=".pdf,.png,.jpg,.jpeg,.PDF,.PNG,.JPG,.JPEG"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              
              <div className="pointer-events-none">
                <span className="block text-slate-700 font-medium text-lg mb-2">Drop file here or click to upload</span>
                <span className="block text-slate-500 text-sm">PDF, PNG, JPG up to 10MB</span>
              </div>
            </div>
            
            {file && (
              <div className="mt-6 p-4 bg-blue-50 border-l-4 border-blue-500">
                <p className="text-blue-800 font-medium">
                  ✓ Selected: <span className="font-bold">{file.name}</span>
                </p>
              </div>
            )}
          </div>

          {/* Process Button */}
          <div className="mb-12 text-center">
            <button 
              onClick={handleUpload}
              disabled={loading || !file}
              className={`px-10 py-4 font-bold text-lg uppercase tracking-wide transition-all w-full md:w-auto shadow-sm ${loading || !file ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-blue-700 hover:bg-blue-800 text-white'}`}
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </span>
              ) : 'Generate Summary'}
            </button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mb-8 p-6 bg-red-50 border-l-4 border-red-500">
              <p className="text-red-700 font-medium">{error}</p>
            </div>
          )}

          {/* Results Section */}
          {summary && (
            <div className="mt-12 space-y-12">
              {/* Summary Display */}
              <div className="bg-slate-50 p-10 border border-slate-200">
                <h2 className="text-2xl font-semibold text-slate-900 mb-6 border-b border-slate-200 pb-4">
                   Document Summary
                </h2>
                <div className="prose max-w-none">
                  <p className="text-slate-800 whitespace-pre-line leading-relaxed text-lg">
                    {summary}
                  </p>
                </div>
              </div>
              
              {/* Document Analysis Section */}
              <div className="bg-white p-10 border border-slate-200">
                <h3 className="text-xl font-semibold text-slate-900 mb-8">
                    Document Analysis
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  {/* Document Info */}
                  <div className="space-y-6">
                    <div className="flex items-start">
                      <div className="w-3 h-3 bg-green-500 mt-1.5 mr-4 flex-shrink-0"></div>
                      <div>
                        <p className="font-bold text-slate-900 mb-1">Document Type</p>
                        <p className="text-slate-600">{documentInfo?.type || 'General Document'}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start">
                      <div className="w-3 h-3 bg-blue-500 mt-1.5 mr-4 flex-shrink-0"></div>
                      <div>
                        <p className="font-bold text-slate-900 mb-1">Word Count</p>
                        <p className="text-slate-600">{wordCount || 'Calculating...'} words</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start">
                      <div className="w-3 h-3 bg-purple-500 mt-1.5 mr-4 flex-shrink-0"></div>
                      <div>
                        <p className="font-bold text-slate-900 mb-1">Processing Method</p>
                        <p className="text-slate-600">
                          {documentInfo?.type === 'Legal Document' ? 'Legal-aware summarization' : 
                           documentInfo?.type === 'Research Paper' ? 'Academic summarization' : 
                           'General text summarization'}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Keywords */}
                  <div>
                    <h4 className="font-bold text-slate-900 mb-4">Key Terms Identified</h4>
                    <div className="flex flex-wrap gap-3">
                      {keywords?.slice(0, 10).map((keyword, index) => (
                        <span 
                          key={index}
                          className="px-4 py-2 bg-slate-100 text-slate-700 border border-slate-200 text-sm font-medium"
                        >
                          {keyword}
                        </span>
                      )) || (
                        <p className="text-slate-500">Keywords will appear here after processing</p>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Extracted Text Preview */}
                {extractedPreview && (
                  <div className="mt-12 pt-8 border-t border-slate-100">
                    <h4 className="font-bold text-slate-900 mb-4">Extracted Text Preview</h4>
                    <div className="bg-slate-50 p-8 max-h-60 overflow-y-auto border border-slate-200">
                      <p className="text-sm text-slate-600 whitespace-pre-wrap font-mono leading-relaxed">
                        {extractedPreview}
                      </p>
                    </div>
                    <p className="text-xs text-slate-400 mt-3 uppercase tracking-wide">First 300 characters of extracted text</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Note */}
        <div className="text-center text-slate-400 text-xs uppercase tracking-widest mb-8">
          <p>Built for Axis Hacksprint | Kanpur | December 4</p>
        </div>
      </div>
    </div>
  );
}

export default App;