import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Header from './components/Header.tsx';
import Landing from './components/Landing.tsx';
import Upload from './components/Upload.tsx';
import Chat from './components/Chat.tsx';
import { Message, UploadSummary, AppState } from './services/types.ts';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>({
    uploadedDocuments: [],
    uploadSummary: null,
    chatMessages: [],
    hasUploadedDocuments: false
  });

  const handleUploadComplete = (files: File[], summary: UploadSummary) => {
    setAppState(prev => ({
      ...prev,
      uploadedDocuments: files,
      uploadSummary: summary,
      hasUploadedDocuments: true
    }));
  };

  const handleFilesChange = (files: File[]) => {
    setAppState(prev => ({
      ...prev,
      uploadedDocuments: files
    }));
  };

  const handleMessagesChange = (messages: Message[]) => {
    setAppState(prev => ({
      ...prev,
      chatMessages: messages
    }));
  };

  const handleClearChat = () => {
    setAppState(prev => ({
      ...prev,
      chatMessages: []
    }));
  };

  const ChatWithHeader: React.FC = () => {
    const navigate = useNavigate();
    
    const handleBackToUpload = () => {
      navigate('/upload');
    };

    return (
      <>
        <Header 
          hasUploadedDocuments={appState.hasUploadedDocuments}
          showBackButton={true}
          onBackClick={handleBackToUpload}
          showClearButton={true}
          onClearChat={handleClearChat}
        />
        <Chat 
          messages={appState.chatMessages}
          onMessagesChange={handleMessagesChange}
        />
      </>
    );
  };

  return (
    <Router>
      <div style={{ minHeight: '100vh' }}>
        <Routes>
          <Route 
            path="/" 
            element={
              <>
                <Header 
                  hasUploadedDocuments={appState.hasUploadedDocuments}
                  showBackButton={false}
                />
                <Landing />
              </>
            } 
          />
          <Route 
            path="/upload" 
            element={
              <>
                <Header 
                  hasUploadedDocuments={appState.hasUploadedDocuments}
                  showBackButton={false}
                />
                <Upload 
                  uploadedFiles={appState.uploadedDocuments}
                  uploadSummary={appState.uploadSummary}
                  onUploadComplete={handleUploadComplete}
                  onFilesChange={handleFilesChange}
                />
              </>
            } 
          />
          <Route 
            path="/chat" 
            element={
              appState.hasUploadedDocuments ? (
                <ChatWithHeader />
              ) : (
                <Navigate to="/upload" />
              )
            }
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </Router>
  );
};

export default App;
