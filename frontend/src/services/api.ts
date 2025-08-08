import axios from 'axios';
import { UploadProgress, ChatResponse } from './types';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

export const uploadFiles = async (files: File[]): Promise<any> => {
  const formData = new FormData();
  files.forEach(file => {
    formData.append('files', file);
  });

  return api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};

export const getUploadProgress = async (): Promise<UploadProgress> => {
  const response = await api.get('/progress');
  return response.data;
};

export const sendChatMessage = async (question: string): Promise<ChatResponse> => {
  const response = await api.post('/chat', { question });
  return response.data;
};

export const getHealthStatus = async (): Promise<any> => {
  const response = await api.get('/health');
  return response.data;
};

export const clearChat = async (): Promise<any> => {
  return Promise.resolve();
};
