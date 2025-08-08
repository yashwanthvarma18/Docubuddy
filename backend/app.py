from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import List, Dict, Any
import os
import shutil
import tempfile
from pathlib import Path
import asyncio
from concurrent.futures import ThreadPoolExecutor
import gc
import time
import logging

from document_processor import DocumentProcessor
from qa_system import QASystem

app = FastAPI(title="DocuBuddy RAG System")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('logs/app.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create necessary directories
def create_directories():
    """Create all necessary directories for the application"""
    directories = [
        "uploads",          # Permanent file uploads
        "chroma_db",        # Vector database storage
        "logs"              # Application logs
    ]
    
    for directory in directories:
        Path(directory).mkdir(exist_ok=True)
        logger.info(f"Directory ensured: {directory}")

# Initialize directories
create_directories()

# Upload directory
UPLOAD_DIR = Path("uploads")

# Global instances
document_processor = DocumentProcessor()
qa_system = QASystem()

class ProgressTracker:
    def __init__(self):
        self.current_file = 0
        self.total_files = 0
        self.current_status = "Ready"
        self.processed_files = []
        self.failed_files = []

progress_tracker = ProgressTracker()

@app.get("/")
async def root():
    return {
        "message": "DocuBuddy RAG System", 
        "storage_info": {
            "uploads_dir": str(UPLOAD_DIR.absolute()),
            "vector_db": str(Path("chroma_db").absolute()),
            "logs_dir": str(Path("logs").absolute())
        }
    }

@app.get("/progress")
async def get_progress():
    return {
        "current_file": progress_tracker.current_file,
        "total_files": progress_tracker.total_files,
        "status": progress_tracker.current_status,
        "progress_percentage": (progress_tracker.current_file / max(progress_tracker.total_files, 1)) * 100,
        "processed_files": progress_tracker.processed_files,
        "failed_files": progress_tracker.failed_files
    }

async def process_single_file(file_path: str, filename: str, original_filename: str) -> Dict[str, Any]:
    """Process a single file and return result"""
    try:
        progress_tracker.current_status = f"Processing {original_filename}"
        logger.info(f"Processing file: {original_filename}")
        
        # Process document
        chunks = document_processor.process_document(file_path)
        
        if chunks:
            # Add to QA system
            qa_system.add_documents(chunks, original_filename)
            
            progress_tracker.processed_files.append({
                "filename": original_filename,
                "chunks": len(chunks),
                "status": "success",
                "saved_path": file_path
            })
            logger.info(f"Successfully processed {original_filename} - {len(chunks)} chunks")
            return {"status": "success", "chunks": len(chunks)}
        else:
            progress_tracker.failed_files.append({
                "filename": original_filename,
                "error": "No content extracted"
            })
            logger.warning(f"No content extracted from {original_filename}")
            return {"status": "failed", "error": "No content extracted"}
            
    except Exception as e:
        error_msg = str(e)
        progress_tracker.failed_files.append({
            "filename": original_filename,
            "error": error_msg
        })
        logger.error(f"Error processing {original_filename}: {error_msg}")
        return {"status": "failed", "error": error_msg}
    finally:
        progress_tracker.current_file += 1
        gc.collect()

@app.post("/upload")
async def upload_files(files: List[UploadFile] = File(...)):
    """Upload and process multiple files - FIXED VERSION"""
    
    # Reset progress
    progress_tracker.current_file = 0
    progress_tracker.total_files = len(files)
    progress_tracker.current_status = "Starting upload"
    progress_tracker.processed_files = []
    progress_tracker.failed_files = []
    
    logger.info(f"Starting upload of {len(files)} files")
    
    # Validate file types
    allowed_extensions = {'.pdf', '.docx', '.xlsx', '.xls', '.txt', '.md'}
    
    saved_files = []
    
    try:
        # Save uploaded files PERMANENTLY to uploads directory
        for file in files:
            if not any(file.filename.lower().endswith(ext) for ext in allowed_extensions):
                raise HTTPException(
                    status_code=400,
                    detail=f"File type not supported: {file.filename}"
                )
            
            # Create unique filename to avoid conflicts
            timestamp = int(time.time() * 1000)
            file_extension = Path(file.filename).suffix
            # Keep original name but add timestamp if file exists
            base_name = Path(file.filename).stem
            permanent_filename = f"{base_name}_{timestamp}{file_extension}"
            permanent_path = UPLOAD_DIR / permanent_filename
            
            # Save file permanently
            with open(permanent_path, "wb") as permanent_file:
                shutil.copyfileobj(file.file, permanent_file)
            
            saved_files.append((str(permanent_path), permanent_filename, file.filename))
            logger.info(f"Saved file: {file.filename} -> {permanent_filename}")
        
        # Process files in batches to manage memory
        batch_size = 10
        executor = ThreadPoolExecutor(max_workers=4)
        
        for i in range(0, len(saved_files), batch_size):
            batch = saved_files[i:i + batch_size]
            
            # Process batch
            tasks = []
            for permanent_path, saved_filename, original_filename in batch:
                task = asyncio.get_event_loop().run_in_executor(
                    executor, 
                    lambda pp=permanent_path, sf=saved_filename, of=original_filename: 
                        asyncio.run(process_single_file(pp, sf, of))
                )
                tasks.append(task)
            
            # Wait for batch to complete
            await asyncio.gather(*tasks)
            
            # Force garbage collection after each batch
            gc.collect()
        
        progress_tracker.current_status = "Completed"
        logger.info(f"Upload completed - Processed: {len(progress_tracker.processed_files)}, Failed: {len(progress_tracker.failed_files)}")
        
        return JSONResponse({
            "message": "Files processed successfully",
            "total_files": len(files),
            "processed": len(progress_tracker.processed_files),
            "failed": len(progress_tracker.failed_files),
            "processed_files": progress_tracker.processed_files,
            "failed_files": progress_tracker.failed_files,
            "upload_directory": str(UPLOAD_DIR.absolute())
        })
        
    except Exception as e:
        progress_tracker.current_status = f"Error: {str(e)}"
        logger.error(f"Upload error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/chat")
async def chat(request: Dict[str, str]):
    """Handle chat requests"""
    try:
        question = request.get("question", "").strip()
        if not question:
            raise HTTPException(status_code=400, detail="Question is required")
        
        logger.info(f"Chat question received: {question[:100]}...")
        
        # Get answer from QA system
        response = await qa_system.get_answer(question)
        
        logger.info(f"Chat response generated with {len(response.get('sources', []))} sources")
        
        return JSONResponse({
            "answer": response["answer"],
            "sources": response["sources"]
        })
        
    except Exception as e:
        logger.error(f"Chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health_check():
    return {
        "status": "healthy", 
        "documents_loaded": len(qa_system.documents),
        "storage": {
            "uploads_dir_exists": UPLOAD_DIR.exists(),
            "chroma_db_exists": Path("chroma_db").exists(),
            "logs_dir_exists": Path("logs").exists()
        }
    }

@app.get("/files")
async def list_uploaded_files():
    """List all files in the uploads directory"""
    try:
        if not UPLOAD_DIR.exists():
            return {"files": [], "message": "Upload directory does not exist"}
        
        files = []
        for file_path in UPLOAD_DIR.iterdir():
            if file_path.is_file():
                stat = file_path.stat()
                files.append({
                    "filename": file_path.name,
                    "size_mb": round(stat.st_size / (1024 * 1024), 2),
                    "created_at": time.ctime(stat.st_ctime),
                    "modified_at": time.ctime(stat.st_mtime)
                })
        
        return {
            "files": files,
            "total_files": len(files),
            "upload_directory": str(UPLOAD_DIR.absolute())
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/files/{filename}")
async def delete_uploaded_file(filename: str):
    """Delete a specific file from uploads directory"""
    try:
        file_path = UPLOAD_DIR / filename
        
        if not file_path.exists():
            raise HTTPException(status_code=404, detail="File not found")
        
        file_path.unlink()
        logger.info(f"Deleted file: {filename}")
        
        return {"message": f"File {filename} deleted successfully"}
        
    except Exception as e:
        logger.error(f"Error deleting file {filename}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/storage-info")
async def storage_info():
    """Get information about storage directories"""
    def get_dir_size(path):
        try:
            total = 0
            for entry in os.scandir(path):
                if entry.is_file():
                    total += entry.stat().st_size
                elif entry.is_dir():
                    total += get_dir_size(entry.path)
            return total
        except:
            return 0
    
    storage_dirs = {
        "uploads": {
            "path": str(UPLOAD_DIR.absolute()),
            "exists": UPLOAD_DIR.exists(),
            "size_mb": get_dir_size(UPLOAD_DIR) / (1024*1024) if UPLOAD_DIR.exists() else 0,
            "file_count": len(list(UPLOAD_DIR.iterdir())) if UPLOAD_DIR.exists() else 0
        },
        "chroma_db": {
            "path": str(Path("chroma_db").absolute()),
            "exists": Path("chroma_db").exists(),
            "size_mb": get_dir_size("chroma_db") / (1024*1024) if Path("chroma_db").exists() else 0
        },
        "logs": {
            "path": str(Path("logs").absolute()),
            "exists": Path("logs").exists(),
            "size_mb": get_dir_size("logs") / (1024*1024) if Path("logs").exists() else 0
        }
    }
    
    return storage_dirs

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
