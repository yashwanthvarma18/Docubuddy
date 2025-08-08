# DocuBuddy RAG System 

A powerful **Retrieval-Augmented Generation (RAG)** system that enables intelligent document analysis and question-answering using advanced AI techniques. DocuBuddy can process multiple document formats, handle large files (2000+ pages), and provide accurate responses with source citations.

## 🚀 Features

### 📄 **Multi-Format Document Support**

- **PDF** - Including OCR for scanned documents
- **Microsoft Word** (.docx) - Paragraphs and tables
- **Excel** (.xlsx, .xls) - Multi-sheet processing
- **CSV** - Structured data processing
- **Text Files** (.txt)
- **Markdown** (.md) - Section-based parsing


### 🔧 **Advanced Processing**

- **Batch Processing** - Handle large files (2000+ pages) efficiently
- **Smart Chunking** - Semantic text splitting with configurable overlap
- **Memory Management** - Garbage collection between batches
- **Progress Tracking** - Real-time upload and processing status
- **Error Handling** - Robust file validation and error reporting


### 🧠 **AI-Powered Features**

- **Hybrid Retrieval** - Combines BM25 and Vector search
- **Semantic Embeddings** - HuggingFace all-MiniLM-L6-v2 model
- **Vector Database** - ChromaDB with persistence
- **LLM Integration** - OpenRouter API with Qwen model
- **Source Citations** - Accurate page and document references


### 💻 **Modern Frontend**

- **React + TypeScript** - Type-safe frontend
- **Drag \& Drop Upload** - Intuitive file management
- **Real-time Chat** - Smooth messaging interface
- **Markdown Rendering** - Properly formatted AI responses
- **Progress Indicators** - Visual feedback during processing
- **Responsive Design** - Works on all devices


## 🏗️ System Architecture

### Backend Pipeline Flow

```
📁 File Upload
    ↓
🔍 File Validation
    ↓
💾 Permanent Storage (/uploads)
    ↓
📊 Batch Processing
    ↓
┌─────────────────────────────────────────────────────────┐
│                Document Processing                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐ │
│  │   PDF    │  │   DOCX   │  │  EXCEL   │  │   TXT   │ │
│  │ +OCR     │  │ Tables   │  │ Sheets   │  │   MD    │ │
│  └──────────┘  └──────────┘  └──────────┘  └─────────┘ │
└─────────────────────────────────────────────────────────┘
    ↓
✂️  Text Chunking (1000 chars, 200 overlap)
    ↓
🔢 Vector Embeddings (HuggingFace all-MiniLM-L6-v2)
    ↓
🗄️  ChromaDB Storage
    ↓
🔍 Hybrid Retriever Initialization
    ├── BM25 (Keyword Search)
    └── Vector (Semantic Search)
    ↓
💬 Chat Interface Ready
    ↓
❓ User Question
    ↓
🔍 Hybrid Search (BM25 + Vector)
    ↓
📋 Context Preparation
    ↓
🤖 LLM Response (OpenRouter + Qwen)
    ↓
📚 Source Citation
    ↓
✅ Formatted Answer
```
<img width="1631" height="823" alt="Screenshot 2025-08-01 123933" src="https://github.com/user-attachments/assets/cfc4e1d3-2163-4c6b-8dc8-b67d88508513" />


### Models \& Technologies Used

| Component | Technology | Model/Version |
| :-- | :-- | :-- |
| **Embeddings** | HuggingFace | `all-MiniLM-L6-v2` |
| **Vector DB** | ChromaDB | Latest |
| **BM25 Search** | rank-bm25 | Okapi BM25 |
| **LLM** | OpenRouter API | `qwen/qwen2.5-vl-32b-instruct:free` |
| **OCR** | Tesseract | PyTesseract  |
| **PDF Processing** | PyMuPDF | Latest |
| **Backend** | FastAPI | Python 3.8+ |
| **Frontend** | React | TypeScript |

## 📦 Installation \& Setup

### Prerequisites
- **Python 3.8+**


### Backend Setup (Windows)

1. **Clone and Navigate**
```bash
git clone <your-repo>
cd docubuddy/backend
```

2. **Create Virtual Environment**
```bash
python -m venv venv
venv\Scripts\activate
```

3. **Install Dependencies**
```bash
pip install -r requirements.txt
```

4. **Create Environment File**
Create `.env` file in `/backend` directory:
```env
OPENROUTER_API_KEY=your-openrouter-api-key-here
```

5. **Run Backend Server**
```bash
python app.py
```

Backend will start at: `http://localhost:8000`

### Frontend Setup (Windows)

1. **Navigate to Frontend**
```bash
cd ../frontend
```

2. **Install Dependencies**
```bash
npm install
```

3. **Start Frontend**
```bash
npm start
```

Frontend will start at: `http://localhost:3000`


## 🔄 System Workflow Explained

### **Simple Pipeline Flow:**

1. **📤 Upload Phase**
    - User drags/selects documents
    - Files validated for supported formats
    - Files saved permanently to `/uploads` directory
2. **🔧 Processing Phase**
    - Documents processed in batches (memory efficient)
    - Text extracted using format-specific processors
    - Content split into semantic chunks with overlap
3. **🧠 Embedding Phase**
    - Each chunk converted to vector embeddings
    - Embeddings stored in ChromaDB
    - BM25 index created for keyword search
4. **💬 Chat Phase**
    - User asks question
    - Hybrid search finds relevant chunks
    - Context prepared with top results
    - LLM generates answer with sources
5. **📚 Response Phase**
    - Answer formatted with markdown
    - Source citations with page numbers
    - Results displayed in chat interface

### **Key Processing Features:**

- **Batch Processing**: Large files processed in chunks to prevent memory issues
- **Smart Chunking**: Text split at natural boundaries (paragraphs, sentences)
- **Hybrid Search**: Combines exact keyword matching with semantic similarity
- **Source Tracking**: Maintains document source and page information
- **Error Recovery**: Continues processing even if some files fail


## 📁 Project Structure

```
docubuddy/
├── backend/
│   ├── app.py                 # FastAPI main application
│   ├── document_processor.py  # Document processing logic
│   ├── qa_system.py          # QA and retrieval system
│   ├── retrievers.py         # BM25, Vector, Hybrid retrievers
│   ├── utils.py              # Utility functions
│   ├── requirements.txt      # Python dependencies
│   ├── .env                  # Environment variables
│   ├── uploads/              # Uploaded files storage
│   ├── chroma_db/            # Vector database
│   └── logs/                 # Application logs
├── frontend/
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── services/         # API services
│   │   └── types/            # TypeScript types
│   ├── package.json
│   └── ...
└── README.md
```


## 🚀 Usage

1. **Start both servers** (backend and frontend)
2. **Upload documents** using drag \& drop or file selector
3. **Wait for processing** - progress shown in real-time
4. **Start chatting** once processing is complete
5. **Ask questions** about your documents
6. **Get answers** with source citations


## 🔧 Configuration

### Chunk Size Settings

```python
# In document_processor.py
chunk_size = 1000        # Characters per chunk
chunk_overlap = 200      # Overlap between chunks
max_pages_per_batch = 50 # Pages processed per batch
```


### Retrieval Settings

```python
# In retrievers.py
top_k = 8               # Number of documents retrieved
batch_size = 32         # Embedding batch size
```


***
## 📄 License

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

### Copyright Notice
```
DocuBuddy RAG System
Copyright (c) 2025 Yashwanth Varma

```

**Attribution Required**: If you use this software in your projects, please include proper attribution to the original author.

### Third-Party Licenses
This project uses several open-source libraries. See their respective licenses:
- FastAPI - MIT License
- React - MIT License  
- ChromaDB - Apache 2.0 License
- HuggingFace Transformers - Apache 2.0 License


**DocuBuddy** - Making document analysis intelligent and accessible! 🚀📚
