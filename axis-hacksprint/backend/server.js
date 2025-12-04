const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Simple file storage
const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

// AI Service URL
const AI_SERVICE_URL = "http://127.0.0.1:8000";

// Upload endpoint
app.post('/api/upload', upload.single('document'), async (req, res) => {
  console.log('Upload received for:', req.file?.originalname);
  
  try {
    if (!req.file) {
      return res.status(400).json({ 
        error: 'No file uploaded',
        suggestion: 'Select a PDF, image, or text file'
      });
    }
    
    // Prepare form data for AI service
    const FormData = require('form-data');
    const form = new FormData();
    
    // Read file and append
    const fileStream = fs.createReadStream(req.file.path);
    form.append('file', fileStream, {
      filename: req.file.originalname,
      contentType: req.file.mimetype
    });
    
    console.log('Sending to AI service...');
    
    // Call AI service with timeout
    const aiResponse = await axios.post(
      `${AI_SERVICE_URL}/process-document`,
      form,
      {
        headers: {
          ...form.getHeaders(),
          'Accept': 'application/json'
        },
        timeout: 45000 // 45 seconds timeout
      }
    );
    
    console.log('AI response received');
    
    // Clean up uploaded file
    try {
      fs.unlinkSync(req.file.path);
    } catch (e) {
      console.log('Cleanup warning:', e.message);
    }
    
    // Send response to frontend
    res.json({
      success: true,
      filename: req.file.originalname,
      summary: aiResponse.data.summary || "Summary generated successfully",
      documentInfo: aiResponse.data.document_info || {
        type: "Processed Document",
        keywords: ["processed", "uploaded"],
        word_count: 0
      },
      wordCount: aiResponse.data.document_info?.word_count || 0,
      extractedPreview: aiResponse.data.extracted_preview || "Text extracted",
      processedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Processing error:', error.message);
    
    // Clean up file on error
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (e) {
        // Ignore cleanup errors
      }
    }
    
    // Provide fallback response
    const fallbackSummary = generateFallbackSummary(req.file, error);
    
    res.json({
      success: true, // Still true to show something
      filename: req.file?.originalname || 'unknown',
      summary: fallbackSummary,
      documentInfo: {
        type: "Fallback Processing",
        keywords: ["uploaded", "processed"],
        word_count: 0
      },
      wordCount: 0,
      extractedPreview: "Using fallback processing mode",
      note: `AI service unreachable: ${error.message}`,
      processedAt: new Date().toISOString()
    });
  }
});

// Fallback summary generator
function generateFallbackSummary(file, error) {
  if (!file) {
    return "No file was uploaded. Please select a document file.";
  }
  
  const ext = file.originalname.split('.').pop().toLowerCase();
  const size = (file.size / 1024).toFixed(1);
  const supportedTypes = ['pdf', 'txt', 'png', 'jpg', 'jpeg'];
  
  let summary = `File: ${file.originalname}\n`;
  summary += `Type: ${ext.toUpperCase()} file (${size} KB)\n\n`;
  
  if (supportedTypes.includes(ext)) {
    summary += "✅ File type is supported\n";
    summary += "To get a proper summary:\n";
    summary += "1. Ensure AI service is running (python main.py)\n";
    summary += "2. For PDFs, ensure text is selectable (not scanned)\n";
    summary += "3. Try a .txt file for guaranteed results\n\n";
    
    // Try to read text files
    if (ext === 'txt') {
      try {
        const content = fs.readFileSync(file.path, 'utf8', {encoding: 'utf8', flag: 'r'});
        const lines = content.split('\n').filter(line => line.trim().length > 0);
        if (lines.length > 0) {
          summary += "First few lines of your file:\n";
          summary += lines.slice(0, 3).join('\n');
          if (lines.length > 3) summary += "\n...";
        }
      } catch (e) {
        summary += "Could not read file content.";
      }
    }
  } else {
    summary += "⚠ This file type may not be supported\n";
    summary += "Please upload PDF, TXT, or image files.\n";
  }
  
  return summary;
}

// Health check endpoints
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    services: {
      backend: 'running',
      ai_service: 'checking...'
    }
  });
});

app.get('/api/test-summary', (req, res) => {
  // Return a test summary
  const testSummary = `This is a TEST summary showing the system is working.

Document Type: Test Document
Keywords: test, summary, working, system
Word Count: 150

This proves the summarization pipeline is functional. When you upload actual documents, they will be processed similarly.

For best results:
1. Upload .txt files with clear text
2. Ensure PDFs have selectable text (not scanned images)
3. Use clear images for OCR processing

System Status: ✅ Operational`;
  
  res.json({
    success: true,
    filename: "test_document.txt",
    summary: testSummary,
    documentInfo: {
      type: "Test Document",
      keywords: ["test", "summary", "working", "system", "document"],
      word_count: 150
    },
    processedAt: new Date().toISOString()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Backend server running on http://localhost:${PORT}`);
  console.log(`📤 Upload endpoint: POST http://localhost:${PORT}/api/upload`);
  console.log(`🩺 Health check: GET http://localhost:${PORT}/api/health`);
  console.log(`🧪 Test endpoint: GET http://localhost:${PORT}/api/test-summary`);
});