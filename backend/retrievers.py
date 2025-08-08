from typing import List, Dict, Any, Optional
import numpy as np
from abc import ABC, abstractmethod
import gc
import hashlib

# BM25 and embedding libraries
import rank_bm25
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

# LangChain
from langchain.schema import Document

class Node:
    def __init__(self, text: str, metadata: Dict[str, Any], score: float = 0.0):
        self.text = text
        self.metadata = metadata
        self.score = score

class QueryBundle:
    def __init__(self, query_str: str):
        self.query_str = query_str

class BaseRetriever(ABC):
    @abstractmethod
    def retrieve(self, query: str, top_k: int = 5, **kwargs) -> List[Node]:
        pass

class BM25Retriever(BaseRetriever):
    def __init__(self, documents: List[str], document_metadata: List[Dict[str, Any]]):
        self.documents = documents
        self.document_metadata = document_metadata
        # Tokenize documents for BM25 - exact implementation as specified
        tokenized_docs = [doc.lower().split() for doc in documents]
        self.bm25 = rank_bm25.BM25Okapi(tokenized_docs)
    
    def retrieve(self, query: str, top_k: int = 5, **kwargs) -> List[Node]:
        return self._retrieve(query, top_k, **kwargs)
    
    def _retrieve(self, query: str, top_k: int = 5, **kwargs) -> List[Node]:
        # Exact implementation as specified
        query_tokens = query.lower().split()
        scores = self.bm25.get_scores(query_tokens)
        top_indices = np.argsort(scores)[::-1][:top_k]
        nodes = []
        for i in top_indices:
            if scores[i] > 0:
                nodes.append(Node(
                    text=self.documents[i],
                    metadata=self.document_metadata[i],
                    score=float(scores[i])
                ))
        return nodes

class VectorRetriever(BaseRetriever):
    def __init__(self, documents: List[str], document_metadata: List[Dict[str, Any]], 
                 model_name: str = 'all-MiniLM-L6-v2'):
        self.documents = documents
        self.document_metadata = document_metadata
        self.model = SentenceTransformer(model_name)
        
        # Create embeddings in batches - exact implementation
        self.document_embeddings = self._create_embeddings(documents)
    
    def _create_embeddings(self, documents: List[str], batch_size: int = 32) -> np.ndarray:
        """Exact implementation as specified"""
        embeddings = []
        for i in range(0, len(documents), batch_size):
            batch = documents[i:i+batch_size]
            # Filter empty documents
            non_empty_batch = [doc for doc in batch if doc.strip()]
            
            if non_empty_batch:
                batch_embeddings = self.model.encode(non_empty_batch)
                
                # Handle mixed batch (with empty docs)
                batch_idx = 0
                for doc in batch:
                    if doc.strip():
                        embeddings.append(batch_embeddings[batch_idx])
                        batch_idx += 1
                    else:
                        # Zero embedding for empty docs
                        embeddings.append(np.zeros(batch_embeddings.shape[1]))
            
            # Force garbage collection
            gc.collect()
        
        return np.array(embeddings)
    
    def retrieve(self, query: str, top_k: int = 5, **kwargs) -> List[Node]:
        return self._retrieve(query, top_k, **kwargs)
    
    def _retrieve(self, query: str, top_k: int = 5, **kwargs) -> List[Node]:
        # Exact implementation as specified
        query_embedding = self.model.encode(query)
        similarity_scores = self._calculate_similarity(query_embedding)
        top_indices = np.argsort(similarity_scores)[::-1][:top_k]
        nodes = []
        for i in top_indices:
            nodes.append(Node(
                text=self.documents[i],
                metadata=self.document_metadata[i],
                score=float(similarity_scores[i])
            ))
        return nodes
    
    def _calculate_similarity(self, query_embedding: np.ndarray) -> np.ndarray:
        """Exact normalized dot product similarity as specified"""
        # Normalize query embedding
        query_embedding = query_embedding / np.linalg.norm(query_embedding)
        
        # Normalize document embeddings
        normalized_doc_embeddings = self.document_embeddings / np.linalg.norm(
            self.document_embeddings, axis=1, keepdims=True
        )
        
        # Return normalized dot product (cosine similarity)
        return np.dot(normalized_doc_embeddings, query_embedding)

class HybridRetriever(BaseRetriever):
    def __init__(self, vector_retriever: VectorRetriever, bm25_retriever: BM25Retriever):
        self.vector_retriever = vector_retriever
        self.bm25_retriever = bm25_retriever
        super().__init__()
    
    def retrieve(self, query: str, top_k: int = 5, **kwargs) -> List[Node]:
        return self._retrieve(query, top_k, **kwargs)
    
    def _retrieve(self, query: str, top_k: int = 5, **kwargs) -> List[Node]:
        # Exact implementation as specified
        bm25_nodes = self.bm25_retriever.retrieve(query, top_k=top_k, **kwargs)
        vector_nodes = self.vector_retriever.retrieve(query, top_k=top_k, **kwargs)
        all_nodes = bm25_nodes + vector_nodes
        query_str = str(query)
        all_nodes = self._postprocess_nodes(
            nodes=all_nodes, 
            query_bundle=QueryBundle(query_str=query_str.lower())
        )
        return all_nodes[:top_k]
    
    def _postprocess_nodes(self, nodes: List[Node], query_bundle: QueryBundle) -> List[Node]:
        """Exact deduplication and score merging as specified"""
        # First pass: remove exact duplicates using text hash
        seen_texts = set()
        unique_nodes = []
        for node in nodes:
            text_hash = hash(node.text[:100])  # Use first 100 chars for hash
            if text_hash not in seen_texts:
                seen_texts.add(text_hash)
                unique_nodes.append(node)
        
        # Second pass: merge scores for same content
        node_dict = {}
        for node in unique_nodes:
            text_hash = hash(node.text[:100])
            if text_hash in node_dict:
                # Merge scores by addition
                node_dict[text_hash].score += node.score
            else:
                node_dict[text_hash] = node
        
        # Convert back to list and sort by score
        result_nodes = list(node_dict.values())
        result_nodes.sort(
            key=lambda x: x.score if x.score is not None else 0, 
            reverse=True
        )
        
        return result_nodes
