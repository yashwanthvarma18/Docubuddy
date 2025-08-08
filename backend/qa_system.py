from typing import List, Dict, Any, Optional
import os
import requests
import json
from pathlib import Path
import logging
from collections import defaultdict

# LangChain
from langchain.schema import Document
from langchain_community.vectorstores import Chroma
from langchain_community.embeddings import HuggingFaceEmbeddings

# Custom retrievers
from retrievers import BM25Retriever, VectorRetriever, HybridRetriever

# Setup logging
logger = logging.getLogger(__name__)

class QASystem:
    def __init__(self):
        # Ensure chroma_db directory exists
        self.chroma_dir = Path("chroma_db")
        self.chroma_dir.mkdir(exist_ok=True)

        # Initialize embeddings
        self.embeddings = HuggingFaceEmbeddings(
            model_name="all-MiniLM-L6-v2",
            model_kwargs={'device': 'cpu'}
        )

        # Initialize Chroma vector store with persistence
        self.vectorstore = Chroma(
            embedding_function=self.embeddings,
            persist_directory=str(self.chroma_dir)
        )

        # Document storage
        self.documents = []
        self.document_texts = []
        self.document_metadata = []

        # Try to load existing documents from vector store
        self._load_existing_documents()

        # Retrievers (will be initialized when documents are added)
        self.hybrid_retriever = None

        # OpenRouter configuration
        self.openrouter_api_key = os.getenv("OPENROUTER_API_KEY", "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")
        self.openrouter_url = "https://openrouter.ai/api/v1/chat/completions"
        self.model_name = "qwen/qwen2.5-vl-32b-instruct:free"

        # Log initialization status
        print(f"✅ QA System initialized with {len(self.documents)} existing documents")
        if not self.openrouter_api_key:
            print("⚠️ WARNING: OPENROUTER_API_KEY not set. LLM responses will fail.")

    def _load_existing_documents(self):
        """Load existing documents from the vector store"""
        try:
            # Try to get existing collection
            collection = self.vectorstore._collection
            if collection.count() > 0:
                # Get all documents from the collection
                results = collection.get(include=["documents", "metadatas"])
                if results and results['documents']:
                    for i, (doc, metadata) in enumerate(zip(results['documents'], results['metadatas'])):
                        # Reconstruct Document objects
                        document = Document(page_content=doc, metadata=metadata or {})
                        self.documents.append(document)
                        self.document_texts.append(doc)
                        self.document_metadata.append(metadata or {})

                    # Initialize retrievers with loaded documents
                    self._initialize_retrievers()
                    print(f"📚 Loaded {len(self.documents)} documents from existing vector store")
        except Exception as e:
            print(f"⚠️ Could not load existing documents: {e}")

    def add_documents(self, documents: List[Document], source_file: str):
        """Add documents to the system"""
        try:
            print(f"📝 Adding {len(documents)} documents from {source_file}")
            
            # Add documents to vector store
            self.vectorstore.add_documents(documents)
            
            # Store documents for retrieval
            for doc in documents:
                # Ensure proper source file naming
                doc.metadata['source_file'] = source_file
                doc.metadata['source'] = source_file  # Also set 'source' for compatibility
                self.documents.append(doc)
                self.document_texts.append(doc.page_content)
                self.document_metadata.append(doc.metadata)

            # Reinitialize retrievers with new documents
            self._initialize_retrievers()

            # Persist vector store
            self.vectorstore.persist()

            print(f"✅ Successfully added documents from {source_file}. Total documents: {len(self.documents)}")
        except Exception as e:
            print(f"❌ Error adding documents from {source_file}: {str(e)}")
            raise

    def _initialize_retrievers(self):
        """Initialize the hybrid retriever system"""
        if not self.document_texts:
            return

        try:
            print(f"🔄 Initializing hybrid retriever with {len(self.document_texts)} documents")
            
            # Initialize BM25 retriever
            bm25_retriever = BM25Retriever(
                documents=self.document_texts,
                document_metadata=self.document_metadata
            )

            # Initialize Vector retriever
            vector_retriever = VectorRetriever(
                documents=self.document_texts,
                document_metadata=self.document_metadata,
                model_name='all-MiniLM-L6-v2'
            )

            # Initialize Hybrid retriever
            self.hybrid_retriever = HybridRetriever(
                vector_retriever=vector_retriever,
                bm25_retriever=bm25_retriever
            )

            print("✅ Hybrid retriever system initialized successfully")
        except Exception as e:
            print(f"❌ Error initializing retrievers: {str(e)}")
            raise

    async def get_answer(self, question: str) -> Dict[str, Any]:
        """Get answer for a question using RAG"""
        try:
            print(f"❓ Processing question: {question[:100]}{'...' if len(question) > 100 else ''}")
            
            if not self.hybrid_retriever:
                return {
                    "answer": "No documents have been uploaded yet. Please upload some documents first.",
                    "sources": []
                }

            # Retrieve relevant documents
            relevant_nodes = self.hybrid_retriever.retrieve(question, top_k=8)
            
            if not relevant_nodes:
                print("⚠️ No relevant documents found for the question")
                return {
                    "answer": "I don't have enough information to answer this question.",
                    "sources": []
                }

            print(f"📖 Found {len(relevant_nodes)} relevant document chunks")

            # Prepare context from retrieved documents
            context_parts = []
            sources_data = []
            
            for i, node in enumerate(relevant_nodes):
                context_parts.append(f"Document {i+1}: {node.text}")
                
                # Extract source information - FIXED
                metadata = node.metadata
                # Get the actual filename, not temporary file name
                doc_name = self._get_actual_filename(metadata)
                page_num = self._extract_page_number(node.text, metadata)
                
                source_info = {
                    "document": doc_name,
                    "page": page_num,
                    "chunk_text": node.text[:100] + "..." if len(node.text) > 100 else node.text
                }
                sources_data.append(source_info)

            context = "\n\n".join(context_parts)

            # Generate answer using LLM
            print("🤖 Generating response using LLM...")
            answer = self._get_llm_response(question, context)
            
            # Format sources properly
            formatted_sources = self._format_sources(sources_data)

            print(f"✅ Generated response with {len(formatted_sources)} source documents")

            return {
                "answer": answer,
                "sources": formatted_sources
            }

        except Exception as e:
            print(f"❌ Error processing question: {str(e)}")
            return {
                "answer": f"Error processing question: {str(e)}",
                "sources": []
            }

    def _get_actual_filename(self, metadata: Dict[str, Any]) -> str:
        """Extract the actual filename from metadata - FIXED"""
        # Priority order for finding the actual filename
        filename_keys = ['source_file', 'source', 'filename']
        
        for key in filename_keys:
            if key in metadata and metadata[key]:
                filename = metadata[key]
                # Remove any path information, keep only filename
                if isinstance(filename, str):
                    filename = Path(filename).name
                    # Skip temporary file names that start with 'tmp'
                    if not filename.startswith('tmp'):
                        return filename
        
        # Fallback to any available name
        for key in filename_keys:
            if key in metadata and metadata[key]:
                return Path(str(metadata[key])).name
                
        return "Unknown Document"

    def _format_sources(self, sources_data: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Format sources to group by document and show pages properly"""
        doc_pages = defaultdict(set)
        
        # Group pages by document
        for source in sources_data:
            doc_name = source["document"]
            page = source["page"]
            if page and page > 0:  # Only add valid page numbers
                doc_pages[doc_name].add(page)
        
        # Format sources
        formatted_sources = []
        for doc_name, pages in doc_pages.items():
            if pages:
                sorted_pages = sorted(pages)
                if len(sorted_pages) == 1:
                    pages_str = str(sorted_pages[0])
                else:
                    pages_str = ", ".join(map(str, sorted_pages))
                formatted_sources.append({
                    "document": doc_name,
                    "pages": pages_str
                })
            else:
                # Only include documents without pages if we have content from them
                formatted_sources.append({
                    "document": doc_name,
                    "pages": "1"  # Default to page 1 if no page info
                })
        
        return formatted_sources

    def _extract_page_number(self, text: str, metadata: Dict[str, Any]) -> Optional[int]:
        """Extract page number from text or metadata"""
        # Try to extract from text (look for "--- Page X ---" pattern)
        if "--- Page " in text:
            try:
                start = text.find("--- Page ") + 9
                end = text.find(" ---", start)
                if end > start:
                    page_num = int(text[start:end])
                    return page_num if page_num > 0 else None
            except:
                pass

        # Try to extract from metadata
        if 'page' in metadata and metadata['page']:
            try:
                page_num = int(metadata['page'])
                return page_num if page_num > 0 else None
            except:
                pass
                
        if 'pages' in metadata and metadata['pages']:
            try:
                if isinstance(metadata['pages'], list) and len(metadata['pages']) > 0:
                    page_num = int(metadata['pages'][0])
                    return page_num if page_num > 0 else None
                else:
                    page_num = int(metadata['pages'])
                    return page_num if page_num > 0 else None
            except:
                pass
        
        # Try chunk_id as page approximation
        if 'chunk_id' in metadata:
            try:
                return max(1, int(metadata['chunk_id']) + 1)
            except:
                pass
                
        return 1  # Default to page 1

    def _get_llm_response(self, question: str, context: str) -> str:
        """Get response from OpenRouter API"""
        try:
            if not self.openrouter_api_key:
                return "Error: OpenRouter API key not configured. Please set OPENROUTER_API_KEY environment variable."

            system_prompt = "You are an AI assistant that answers questions based only on the provided context. If the information isn't in the context, say you don't have enough information."
            user_prompt = f"Context:\n{context}\n\nQuestion: {question}"

            headers = {
                "Authorization": f"Bearer {self.openrouter_api_key}",
                "Content-Type": "application/json",
                "HTTP-Referer": "DocuBuddy",
                "X-Title": "DocuBuddy RAG System",
            }

            data = {
                "model": self.model_name,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ]
            }

            response = requests.post(
                self.openrouter_url,
                headers=headers,
                data=json.dumps(data),
                timeout=30
            )

            if response.status_code == 200:
                result = response.json()
                return result['choices'][0]['message']['content']
            else:
                error_msg = f"LLM API error: {response.status_code} - {response.text}"
                print(f"❌ {error_msg}")
                return f"Error from LLM service: {response.status_code}"

        except requests.exceptions.Timeout:
            error_msg = "LLM request timed out after 30 seconds"
            print(f"⏰ {error_msg}")
            return error_msg
        except requests.exceptions.ConnectionError:
            error_msg = "Could not connect to LLM service. Check your internet connection."
            print(f"🌐 {error_msg}")
            return error_msg
        except Exception as e:
            error_msg = f"Error generating response: {str(e)}"
            print(f"❌ {error_msg}")
            return error_msg

    def clear_database(self):
        """Clear all documents from the system"""
        try:
            print("🗑️ Clearing all documents from the system...")
            
            # Clear vector store
            self.vectorstore.delete_collection()
            
            # Reinitialize vector store
            self.vectorstore = Chroma(
                embedding_function=self.embeddings,
                persist_directory=str(self.chroma_dir)
            )
            
            # Clear document storage
            self.documents = []
            self.document_texts = []
            self.document_metadata = []
            self.hybrid_retriever = None
            
            print("✅ Database cleared successfully")
        except Exception as e:
            print(f"❌ Error clearing database: {str(e)}")
            raise

    def get_system_stats(self) -> Dict[str, Any]:
        """Get system statistics"""
        return {
            "total_documents": len(self.documents),
            "total_chunks": len(self.document_texts),
            "vector_store_initialized": self.vectorstore is not None,
            "hybrid_retriever_ready": self.hybrid_retriever is not None,
            "api_key_configured": bool(self.openrouter_api_key),
            "model_name": self.model_name
        }
