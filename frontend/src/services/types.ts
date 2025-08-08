export interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
  sources?: Source[];
}

export interface Source {
  document: string;
  pages: string;
}

export interface UploadProgress {
  current_file: number;
  total_files: number;
  status: string;
  progress_percentage: number;
  processed_files: ProcessedFile[];
  failed_files: FailedFile[];
}

export interface ProcessedFile {
  filename: string;
  chunks: number;
  status: string;
}

export interface FailedFile {
  filename: string;
  error: string;
}

export interface ChatResponse {
  answer: string;
  sources: Source[];
}

export interface UploadSummary {
  totalFiles: number;
  passedFiles: ProcessedFile[];
  failedFiles: FailedFile[];
  uploadComplete: boolean;
}

export interface AppState {
  uploadedDocuments: File[];
  uploadSummary: UploadSummary | null;
  chatMessages: Message[];
  hasUploadedDocuments: boolean;
}
