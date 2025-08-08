import os
from pathlib import Path
from typing import List, Dict, Any, Optional, Tuple
import gc
from io import BytesIO
import logging

# Advanced document loaders
import fitz  # PyMuPDF
try:
    import pytesseract
    from PIL import Image
    OCR_AVAILABLE = True
except ImportError:
    OCR_AVAILABLE = False
    print("OCR not available. Install pytesseract and Pillow for scanned PDF support")

from docx import Document as DocxDocument
import pandas as pd
import markdown

# Updated LangChain imports (fixed)
from langchain.text_splitter import CharacterTextSplitter
from langchain.schema import Document

logger = logging.getLogger(__name__)

class DocumentProcessor:
    def __init__(self, chunk_size: int = 1000, chunk_overlap: int = 200, 
                 max_pages_per_batch: int = 50):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self.max_pages_per_batch = max_pages_per_batch
        
        # Initialize text splitter
        self.text_splitter = CharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            separator="\n\n"
        )
        
        logger.info(f"DocumentProcessor initialized - OCR Available: {OCR_AVAILABLE}")
    
    def process_document(self, file_path: str, max_pages_per_batch: int = None) -> List[Document]:
        """Process a document with batch processing for large files"""
        if max_pages_per_batch is None:
            max_pages_per_batch = self.max_pages_per_batch
            
        try:
            file_extension = Path(file_path).suffix.lower()
            filename = Path(file_path).name
            
            logger.info(f"Processing {filename} ({file_extension})")
            
            if file_extension == '.pdf':
                documents = self._process_pdf_with_batching(file_path, max_pages_per_batch)
            elif file_extension == '.docx':
                documents = self._process_docx(file_path)
            elif file_extension in ['.xlsx', '.xls']:
                documents = self._process_excel(file_path)
            elif file_extension == '.csv':
                documents = self._process_csv(file_path)
            elif file_extension == '.txt':
                documents = self._process_text(file_path)
            elif file_extension == '.md':
                documents = self._process_markdown(file_path)
            else:
                raise ValueError(f"Unsupported file type: {file_extension}")
            
            logger.info(f"Successfully processed {filename} - {len(documents)} chunks created")
            return documents
            
        except Exception as e:
            logger.error(f"Error processing {file_path}: {str(e)}")
            return []
        finally:
            gc.collect()
    
    def _process_pdf_with_batching(self, file_path: str, max_pages_per_batch: int) -> List[Document]:
        """Process PDF with batch processing and OCR support"""
        documents = []
        filename = Path(file_path).name
        
        try:
            pdf_document = fitz.open(file_path)
            total_pages = len(pdf_document)
            
            logger.info(f"Processing PDF with {total_pages} pages in batches of {max_pages_per_batch}")
            
            # Process in batches
            for batch_start in range(0, total_pages, max_pages_per_batch):
                batch_end = min(batch_start + max_pages_per_batch, total_pages)
                
                logger.debug(f"Processing batch: pages {batch_start+1}-{batch_end}")
                
                for page_num in range(batch_start, batch_end):
                    try:
                        page = pdf_document[page_num]
                        
                        # Try to extract text normally
                        text = page.get_text()
                        
                        # If no text found, try OCR (for scanned PDFs)
                        if not text.strip() and OCR_AVAILABLE:
                            logger.debug(f"No text found on page {page_num+1}, trying OCR")
                            text = self._extract_text_with_ocr(page)
                        
                        if text.strip():
                            # Split into semantic chunks
                            chunks = self._split_text_into_chunks(text)
                            
                            # Create documents for each chunk
                            for i, chunk in enumerate(chunks):
                                if chunk.strip():
                                    metadata = {
                                        'source': filename,
                                        'file_type': 'pdf',
                                        'page': page_num + 1,
                                        'total_pages': total_pages,
                                        'section': i + 1,
                                        'total_sections': len(chunks),
                                        'batch_start': batch_start + 1,
                                        'batch_end': batch_end
                                    }
                                    
                                    documents.append(Document(
                                        page_content=f"--- Page {page_num + 1} ---\n\n{chunk}",
                                        metadata=metadata
                                    ))
                    
                    except Exception as e:
                        logger.warning(f"Error processing page {page_num+1}: {e}")
                        continue
                
                # Force garbage collection after each batch
                gc.collect()
            
            pdf_document.close()
            return documents
            
        except Exception as e:
            logger.error(f"Error processing PDF {file_path}: {e}")
            return []
    
    def _extract_text_with_ocr(self, page) -> str:
        """Extract text using OCR for scanned pages"""
        if not OCR_AVAILABLE:
            return ""
        
        try:
            # Get page as image
            pix = page.get_pixmap()
            img_data = pix.tobytes("png")
            image = Image.open(BytesIO(img_data))
            
            # Perform OCR
            text = pytesseract.image_to_string(image)
            logger.debug(f"OCR extracted {len(text)} characters")
            
            return text
        except Exception as e:
            logger.warning(f"OCR failed: {e}")
            return ""
    
    def _process_docx(self, file_path: str) -> List[Document]:
        """Process DOCX files with paragraph and table extraction"""
        documents = []
        filename = Path(file_path).name
        
        try:
            doc = DocxDocument(file_path)
            
            # Extract paragraphs
            paragraphs = []
            for i, paragraph in enumerate(doc.paragraphs):
                if paragraph.text.strip():
                    paragraphs.append({
                        'text': paragraph.text,
                        'type': 'paragraph',
                        'index': i
                    })
            
            # Extract tables
            for table_idx, table in enumerate(doc.tables):
                table_text = []
                for row in table.rows:
                    row_text = []
                    for cell in row.cells:
                        row_text.append(cell.text.strip())
                    table_text.append(" | ".join(row_text))
                
                if table_text:
                    paragraphs.append({
                        'text': "\n".join(table_text),
                        'type': 'table',
                        'index': table_idx
                    })
            
            # Process each paragraph/table
            for item in paragraphs:
                chunks = self._split_text_into_chunks(item['text'])
                
                for i, chunk in enumerate(chunks):
                    if chunk.strip():
                        metadata = {
                            'source': filename,
                            'file_type': 'docx',
                            'content_type': item['type'],
                            'content_index': item['index'],
                            'chunk_index': i,
                            'total_chunks': len(chunks)
                        }
                        
                        documents.append(Document(
                            page_content=chunk,
                            metadata=metadata
                        ))
            
            return documents
            
        except Exception as e:
            logger.error(f"Error processing DOCX {file_path}: {e}")
            return []
    
    def _process_excel(self, file_path: str) -> List[Document]:
        """Process Excel files with sheet-wise processing"""
        documents = []
        filename = Path(file_path).name
        
        try:
            xl_file = pd.ExcelFile(file_path)
            
            for sheet_name in xl_file.sheet_names:
                try:
                    df = pd.read_excel(file_path, sheet_name=sheet_name)
                    
                    # Convert DataFrame to structured text
                    sheet_text = f"Sheet: {sheet_name}\n"
                    sheet_text += f"Columns: {', '.join(df.columns.astype(str))}\n\n"
                    
                    # Add rows as text
                    for index, row in df.iterrows():
                        row_text = " | ".join([f"{col}: {val}" for col, val in row.items() if pd.notna(val)])
                        if row_text.strip():
                            sheet_text += f"Row {index + 1}: {row_text}\n"
                    
                    # Split into chunks
                    chunks = self._split_text_into_chunks(sheet_text)
                    
                    for i, chunk in enumerate(chunks):
                        if chunk.strip():
                            metadata = {
                                'source': filename,
                                'file_type': 'excel',
                                'sheet_name': sheet_name,
                                'sheet_index': xl_file.sheet_names.index(sheet_name),
                                'chunk_index': i,
                                'total_chunks': len(chunks),
                                'rows': len(df),
                                'columns': len(df.columns)
                            }
                            
                            documents.append(Document(
                                page_content=chunk,
                                metadata=metadata
                            ))
                
                except Exception as e:
                    logger.warning(f"Error processing sheet {sheet_name}: {e}")
                    continue
            
            return documents
            
        except Exception as e:
            logger.error(f"Error processing Excel {file_path}: {e}")
            return []
    
    def _process_csv(self, file_path: str) -> List[Document]:
        """Process CSV files"""
        documents = []
        filename = Path(file_path).name
        
        try:
            df = pd.read_csv(file_path)
            
            # Convert to structured text
            csv_text = f"CSV File: {filename}\n"
            csv_text += f"Columns: {', '.join(df.columns.astype(str))}\n\n"
            
            # Add rows
            for index, row in df.iterrows():
                row_text = " | ".join([f"{col}: {val}" for col, val in row.items() if pd.notna(val)])
                if row_text.strip():
                    csv_text += f"Row {index + 1}: {row_text}\n"
            
            # Split into chunks
            chunks = self._split_text_into_chunks(csv_text)
            
            for i, chunk in enumerate(chunks):
                if chunk.strip():
                    metadata = {
                        'source': filename,
                        'file_type': 'csv',
                        'chunk_index': i,
                        'total_chunks': len(chunks),
                        'rows': len(df),
                        'columns': len(df.columns)
                    }
                    
                    documents.append(Document(
                        page_content=chunk,
                        metadata=metadata
                    ))
            
            return documents
            
        except Exception as e:
            logger.error(f"Error processing CSV {file_path}: {e}")
            return []
    
    def _process_text(self, file_path: str) -> List[Document]:
        """Process plain text files"""
        documents = []
        filename = Path(file_path).name
        
        try:
            # Try UTF-8 first, then fallback
            try:
                with open(file_path, 'r', encoding='utf-8') as file:
                    text = file.read()
            except UnicodeDecodeError:
                with open(file_path, 'r', encoding='latin-1') as file:
                    text = file.read()
            
            # Split into chunks
            chunks = self._split_text_into_chunks(text)
            
            for i, chunk in enumerate(chunks):
                if chunk.strip():
                    metadata = {
                        'source': filename,
                        'file_type': 'text',
                        'chunk_index': i,
                        'total_chunks': len(chunks),
                        'length': len(text)
                    }
                    
                    documents.append(Document(
                        page_content=chunk,
                        metadata=metadata
                    ))
            
            return documents
            
        except Exception as e:
            logger.error(f"Error processing text file {file_path}: {e}")
            return []
    
    def _process_markdown(self, file_path: str) -> List[Document]:
        """Process Markdown files"""
        documents = []
        filename = Path(file_path).name
        
        try:
            with open(file_path, 'r', encoding='utf-8') as file:
                md_content = file.read()
            
            # Convert markdown to HTML then back to text for better parsing
            html = markdown.markdown(md_content)
            
            # Split into sections based on headers
            sections = self._split_markdown_into_sections(md_content)
            
            for i, section in enumerate(sections):
                if section['content'].strip():
                    # Further chunk each section
                    chunks = self._split_text_into_chunks(section['content'])
                    
                    for j, chunk in enumerate(chunks):
                        if chunk.strip():
                            metadata = {
                                'source': filename,
                                'file_type': 'markdown',
                                'section_title': section['title'],
                                'section_level': section['level'],
                                'section_index': i,
                                'chunk_index': j,
                                'total_chunks': len(chunks)
                            }
                            
                            content = chunk
                            if section['title']:
                                content = f"# {section['title']}\n\n{chunk}"
                            
                            documents.append(Document(
                                page_content=content,
                                metadata=metadata
                            ))
            
            return documents
            
        except Exception as e:
            logger.error(f"Error processing Markdown {file_path}: {e}")
            return []
    
    def _split_markdown_into_sections(self, md_content: str) -> List[Dict[str, Any]]:
        """Split markdown content into sections by headers"""
        sections = []
        lines = md_content.split('\n')
        
        current_section = {
            'title': '',
            'level': 0,
            'content': ''
        }
        
        for line in lines:
            if line.strip().startswith('#'):
                # Save previous section
                if current_section['content'].strip():
                    sections.append(current_section.copy())
                
                # Start new section
                level = len(line) - len(line.lstrip('#'))
                title = line.lstrip('# ').strip()
                current_section = {
                    'title': title,
                    'level': level,
                    'content': ''
                }
            else:
                current_section['content'] += line + '\n'
        
        # Add last section
        if current_section['content'].strip():
            sections.append(current_section)
        
        return sections
    
    def _split_text_into_chunks(self, text: str, max_chunk_size: int = None, 
                               overlap: int = None) -> List[str]:
        """Split text into semantic chunks with overlap - exact implementation"""
        if max_chunk_size is None:
            max_chunk_size = self.chunk_size
        if overlap is None:
            overlap = self.chunk_overlap
        
        # Split by paragraphs first for better semantic boundaries
        paragraphs = [p.strip() for p in text.split('\n\n') if p.strip()]
        
        if not paragraphs:
            return []
        
        chunks = []
        current_chunk = ""
        
        for paragraph in paragraphs:
            # If adding this paragraph exceeds chunk size
            if len(current_chunk) + len(paragraph) + 2 > max_chunk_size:
                if current_chunk.strip():
                    chunks.append(current_chunk.strip())
                
                # Start new chunk with overlap from previous chunk
                if chunks and overlap > 0:
                    # Take last part of previous chunk for overlap
                    overlap_text = current_chunk[-overlap:] if len(current_chunk) > overlap else current_chunk
                    current_chunk = overlap_text + "\n\n" + paragraph
                else:
                    current_chunk = paragraph
            else:
                # Add paragraph to current chunk
                if current_chunk:
                    current_chunk += "\n\n" + paragraph
                else:
                    current_chunk = paragraph
        
        # Add the last chunk
        if current_chunk.strip():
            chunks.append(current_chunk.strip())
        
        # If chunks are still too large, split further
        final_chunks = []
        for chunk in chunks:
            if len(chunk) <= max_chunk_size:
                final_chunks.append(chunk)
            else:
                # Split large chunks by sentences
                sentences = chunk.split('. ')
                sub_chunk = ""
                
                for sentence in sentences:
                    if len(sub_chunk) + len(sentence) + 2 > max_chunk_size:
                        if sub_chunk.strip():
                            final_chunks.append(sub_chunk.strip())
                        sub_chunk = sentence
                    else:
                        if sub_chunk:
                            sub_chunk += ". " + sentence
                        else:
                            sub_chunk = sentence
                
                if sub_chunk.strip():
                    final_chunks.append(sub_chunk.strip())
        
        return final_chunks
