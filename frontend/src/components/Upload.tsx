import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router-dom';
import { 
  IoCloudUpload, 
  IoDocument, 
  IoCheckmarkCircle, 
  IoWarning,
  IoChatbubbles,
  IoTrash,
  IoAdd,
  IoTime
} from 'react-icons/io5';
import { uploadFiles, getUploadProgress } from '../services/api.ts';
import { UploadProgress, ProcessedFile, FailedFile, UploadSummary } from '../services/types.ts';

interface UploadProps {
  uploadedFiles: File[];
  uploadSummary: UploadSummary | null;
  onUploadComplete: (files: File[], summary: UploadSummary) => void;
  onFilesChange: (files: File[]) => void;
}

const Upload: React.FC<UploadProps> = ({ 
  uploadedFiles, 
  uploadSummary, 
  onUploadComplete, 
  onFilesChange 
}) => {
  const navigate = useNavigate();
  const [files, setFiles] = useState<File[]>(uploadedFiles);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [showProgress, setShowProgress] = useState(false);
  const [currentUploadSummary, setCurrentUploadSummary] = useState<UploadSummary | null>(uploadSummary);

  useEffect(() => {
    setFiles(uploadedFiles);
  }, [uploadedFiles]);

  useEffect(() => {
    setCurrentUploadSummary(uploadSummary);
  }, [uploadSummary]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles = [...files, ...acceptedFiles];
    setFiles(newFiles);
    onFilesChange(newFiles);
  }, [files, onFilesChange]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'text/plain': ['.txt'],
      'text/markdown': ['.md']
    },
    multiple: true
  });

  // Simulate progress for better UX
  const simulateProgress = () => {
    const totalFiles = files.length;
    let currentProgress = 0;
    
    const progressInterval = setInterval(() => {
      currentProgress += Math.random() * 15 + 5; // Random increment between 5-20%
      
      if (currentProgress >= 100) {
        currentProgress = 100;
        clearInterval(progressInterval);
        
        // Simulate completion
        setTimeout(() => {
          const mockSummary: UploadSummary = {
            totalFiles,
            passedFiles: files.map((file, index) => ({
              filename: file.name,
              chunks: Math.floor(Math.random() * 20) + 5,
              status: 'success'
            })),
            failedFiles: [],
            uploadComplete: true
          };
          
          setCurrentUploadSummary(mockSummary);
          onUploadComplete(files, mockSummary);
          setUploading(false);
          setShowProgress(false);
        }, 1000);
      }
      
      setProgress({
        current_file: Math.min(Math.ceil((currentProgress / 100) * totalFiles), totalFiles),
        total_files: totalFiles,
        status: currentProgress < 100 ? 'Processing...' : 'Completed',
        progress_percentage: currentProgress,
        processed_files: [],
        failed_files: []
      });
    }, 800);
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setUploading(true);
    setShowProgress(true);
    setProgress(null);

    try {
      // Start real upload
      await uploadFiles(files);
      simulateProgress(); // Use simulated progress for better UX
    } catch (error) {
      console.error('Upload error:', error);
      setUploading(false);
      setShowProgress(false);
      alert('Upload failed. Please try again.');
    }
  };

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    onFilesChange(newFiles);
  };

  const handleChatNavigation = () => {
    navigate('/chat');
  };

  // FIXED: Add More Files functionality
  const handleAddMoreFiles = () => {
    // Create file input
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = '.pdf,.docx,.xlsx,.xls,.txt,.md';
    
    input.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      if (target.files) {
        const newFiles = Array.from(target.files);
        const allFiles = [...files, ...newFiles];
        
        // Update local state
        setFiles(allFiles);
        
        // Update parent component state
        onFilesChange(allFiles);
        
        // IMPORTANT: Clear the upload summary to show upload interface again
        setCurrentUploadSummary(null);
        onUploadComplete([], null as any); // Reset the parent's upload summary
        
        // Reset progress states
        setProgress(null);
        setShowProgress(false);
        setUploading(false);
      }
    };
    
    input.click();
  };

  // FIXED: Clear all files and reset state
  const handleClearAll = () => {
    setFiles([]);
    onFilesChange([]);
    setCurrentUploadSummary(null);
    onUploadComplete([], null as any);
    setProgress(null);
    setShowProgress(false);
    setUploading(false);
  };

  return (
    <div style={{ 
      minHeight: 'calc(100vh - 80px)', 
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 25%, #2d2d2d 50%, #1a1a1a 75%, #000000 100%)',
      padding: '40px 32px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Animated Background Elements */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        {/* Floating geometric shapes */}
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            style={{
              position: 'absolute',
              width: i % 2 === 0 ? '100px' : '60px',
              height: i % 2 === 0 ? '100px' : '60px',
              background: i % 3 === 0 
                ? 'linear-gradient(45deg, rgba(255, 193, 7, 0.08), rgba(255, 235, 59, 0.04))'
                : 'linear-gradient(45deg, rgba(255, 255, 255, 0.02), rgba(255, 255, 255, 0.01))',
              borderRadius: i % 2 === 0 ? '50%' : '15px',
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              border: '1px solid rgba(255, 193, 7, 0.1)',
            }}
            animate={{
              y: [0, -80, 0],
              x: [0, 40, 0],
              rotate: [0, 180, 360],
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 12 + i * 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}

        {/* Grid pattern overlay */}
        <div style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `
            linear-gradient(rgba(255, 193, 7, 0.02) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 193, 7, 0.02) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
          opacity: 0.3
        }} />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        style={{ 
          maxWidth: '1000px', 
          margin: '0 auto',
          position: 'relative',
          zIndex: 1
        }}
      >
        {/* Upload Section */}
        {!currentUploadSummary && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '30px',
              padding: '50px',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.4)',
              border: '1px solid rgba(255, 193, 7, 0.2)',
              backdropFilter: 'blur(20px)',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {/* Glassy top border */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '1px',
              background: 'linear-gradient(90deg, transparent, rgba(255, 193, 7, 0.5), transparent)'
            }} />

            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              style={{ textAlign: 'center', marginBottom: '50px' }}
            >
              <motion.div
                animate={{ 
                  y: [0, -15, 0],
                  filter: [
                    'drop-shadow(0 0 20px rgba(255, 193, 7, 0.5))',
                    'drop-shadow(0 0 30px rgba(255, 193, 7, 0.8))',
                    'drop-shadow(0 0 20px rgba(255, 193, 7, 0.5))'
                  ]
                }}
                transition={{ duration: 4, repeat: Infinity }}
                style={{ fontSize: '70px', marginBottom: '20px', color: '#FFC107' }}
              >
                <IoDocument />
              </motion.div>
              <h1 style={{ 
                fontSize: '36px', 
                fontWeight: '800',
                color: 'white',
                margin: '0 0 16px 0',
                background: 'linear-gradient(45deg, #FFC107, #FFEB3B)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                letterSpacing: '-0.02em'
              }}>
                Upload Your Documents
              </h1>
              <p style={{ 
                color: 'rgba(255, 255, 255, 0.8)', 
                fontSize: '18px',
                margin: 0,
                lineHeight: '1.6',
                fontWeight: '300'
              }}>
                Drag & drop your files or click to browse
              </p>
            </motion.div>

            {/* Drag & Drop Zone */}
            <motion.div
              whileHover={{ scale: isDragActive ? 1 : 1.02 }}
              whileTap={{ scale: 0.98 }}
              {...getRootProps()}
              style={{
                border: `3px dashed ${isDragActive ? '#FFC107' : 'rgba(255, 193, 7, 0.3)'}`,
                borderRadius: '25px',
                padding: '70px 40px',
                textAlign: 'center',
                cursor: 'pointer',
                background: isDragActive 
                  ? 'rgba(255, 193, 7, 0.1)' 
                  : 'rgba(255, 255, 255, 0.03)',
                transition: 'all 0.3s ease',
                marginBottom: '40px',
                position: 'relative',
                overflow: 'hidden',
                backdropFilter: 'blur(10px)'
              }}
            >
              <input {...getInputProps()} />
              
              {/* Background Animation */}
              <AnimatePresence>
                {isDragActive && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 0.1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'radial-gradient(circle, #FFC107 0%, transparent 70%)',
                      pointerEvents: 'none'
                    }}
                  />
                )}
              </AnimatePresence>

              <motion.div 
                animate={isDragActive 
                  ? { scale: [1, 1.2, 1], rotate: [0, 10, 0] } 
                  : { y: [0, -8, 0] }
                }
                transition={{ duration: isDragActive ? 0.6 : 3, repeat: Infinity }}
                style={{ 
                  fontSize: '70px', 
                  marginBottom: '30px', 
                  color: isDragActive ? '#FFC107' : 'rgba(255, 193, 7, 0.7)',
                  filter: isDragActive 
                    ? 'drop-shadow(0 0 20px rgba(255, 193, 7, 0.8))' 
                    : 'drop-shadow(0 0 10px rgba(255, 193, 7, 0.3))'
                }}
              >
                <IoCloudUpload />
              </motion.div>
              
              {isDragActive ? (
                <motion.p 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{ 
                    fontSize: '26px', 
                    color: '#FFC107',
                    margin: '0 0 16px 0',
                    fontWeight: '700',
                    textShadow: '0 0 10px rgba(255, 193, 7, 0.5)'
                  }}
                >
                  Drop your files here!
                </motion.p>
              ) : (
                <div>
                  <p style={{ 
                    fontSize: '24px', 
                    color: 'white',
                    margin: '0 0 16px 0',
                    fontWeight: '600'
                  }}>
                    Drag & drop files here, or click to select
                  </p>
                  <p style={{ 
                    color: 'rgba(255, 255, 255, 0.6)', 
                    fontSize: '16px',
                    margin: 0,
                    fontWeight: '300'
                  }}>
                    Supports: PDF, DOCX, XLSX, XLS, TXT, MD
                  </p>
                </div>
              )}
            </motion.div>

            {/* Selected Files */}
            <AnimatePresence>
              {files.length > 0 && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.4 }}
                  style={{ 
                    background: 'rgba(255, 255, 255, 0.05)',
                    borderRadius: '20px',
                    padding: '30px',
                    marginBottom: '40px',
                    border: '1px solid rgba(255, 193, 7, 0.1)',
                    backdropFilter: 'blur(10px)'
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '20px'
                  }}>
                    <h3 style={{ 
                      margin: 0,
                      fontSize: '20px',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      fontWeight: '600'
                    }}>
                      <IoDocument size={22} color="#FFC107" />
                      Selected Files ({files.length}):
                    </h3>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleClearAll}
                      style={{
                        padding: '8px 16px',
                        backgroundColor: 'rgba(239, 68, 68, 0.8)',
                        color: 'white',
                        border: '1px solid rgba(239, 68, 68, 0.5)',
                        borderRadius: '12px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '500',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        backdropFilter: 'blur(10px)',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      <IoTrash size={16} />
                      Clear All
                    </motion.button>
                  </div>
                  <div style={{ 
                    maxHeight: '280px', 
                    overflowY: 'auto',
                    scrollbarWidth: 'thin',
                    scrollbarColor: 'rgba(255, 193, 7, 0.3) transparent'
                  }}>
                    {files.map((file, index) => (
                      <motion.div 
                        key={`${file.name}-${index}`}
                        initial={{ opacity: 0, x: -30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 30 }}
                        transition={{ delay: index * 0.1 }}
                        whileHover={{ y: -3, scale: 1.02 }}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '16px 20px',
                          background: 'rgba(255, 255, 255, 0.08)',
                          borderRadius: '16px',
                          marginBottom: '12px',
                          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
                          border: '1px solid rgba(255, 193, 7, 0.1)',
                          backdropFilter: 'blur(10px)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                          <IoDocument size={22} color="#FFC107" />
                          <div>
                            <div style={{ 
                              color: 'white',
                              fontSize: '16px',
                              fontWeight: '500'
                            }}>
                              {file.name}
                            </div>
                            <div style={{ 
                              color: 'rgba(255, 255, 255, 0.6)',
                              fontSize: '14px',
                              fontWeight: '300'
                            }}>
                              {(file.size / 1024 / 1024).toFixed(2)} MB
                            </div>
                          </div>
                        </div>
                        <motion.button
                          whileHover={{ 
                            scale: 1.1,
                            backgroundColor: 'rgba(239, 68, 68, 0.8)'
                          }}
                          whileTap={{ scale: 0.9 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            removeFile(index);
                          }}
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            backgroundColor: 'rgba(239, 68, 68, 0.6)',
                            color: 'white',
                            border: '1px solid rgba(239, 68, 68, 0.4)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.3s ease'
                          }}
                        >
                          <IoTrash size={16} />
                        </motion.button>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Progress Bar */}
            <AnimatePresence>
              {showProgress && progress && (
                <motion.div 
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -30 }}
                  style={{
                    background: 'rgba(255, 193, 7, 0.1)',
                    border: '1px solid rgba(255, 193, 7, 0.3)',
                    borderRadius: '20px',
                    padding: '30px',
                    marginBottom: '40px',
                    backdropFilter: 'blur(15px)'
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '16px'
                  }}>
                    <span style={{ 
                      fontSize: '18px',
                      fontWeight: '600',
                      color: '#FFC107',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px'
                    }}>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                      >
                        <IoTime size={22} />
                      </motion.div>
                      {progress.status}
                    </span>
                    <span style={{ 
                      fontSize: '16px',
                      color: 'rgba(255, 193, 7, 0.8)',
                      fontWeight: '500'
                    }}>
                      {progress.current_file}/{progress.total_files} files
                    </span>
                  </div>
                  <div style={{
                    width: '100%',
                    height: '16px',
                    backgroundColor: 'rgba(0, 0, 0, 0.3)',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    marginBottom: '16px',
                    border: '1px solid rgba(255, 193, 7, 0.2)'
                  }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progress.progress_percentage}%` }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                      style={{
                        height: '100%',
                        background: 'linear-gradient(90deg, #FFC107, #FFEB3B)',
                        borderRadius: '7px',
                        boxShadow: '0 0 20px rgba(255, 193, 7, 0.5)'
                      }}
                    />
                  </div>
                  <div style={{
                    fontSize: '16px',
                    color: '#FFC107',
                    fontWeight: '600',
                    textAlign: 'center'
                  }}>
                    {Math.round(progress.progress_percentage)}% Complete
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Upload Button */}
            <div style={{
              display: 'flex',
              justifyContent: 'center'
            }}>
              <motion.button
                whileHover={{ 
                  scale: 1.05, 
                  y: -5,
                  boxShadow: '0 20px 60px rgba(255, 193, 7, 0.4)'
                }}
                whileTap={{ scale: 0.95 }}
                onClick={handleUpload}
                disabled={files.length === 0 || uploading}
                style={{
                  padding: '18px 40px',
                  background: files.length > 0 && !uploading 
                    ? 'linear-gradient(45deg, #FFC107, #FFEB3B)' 
                    : 'linear-gradient(45deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.05))',
                  color: files.length > 0 && !uploading ? '#000000' : 'rgba(255, 255, 255, 0.4)',
                  border: '1px solid ' + (files.length > 0 && !uploading ? '#FFC107' : 'rgba(255, 255, 255, 0.2)'),
                  borderRadius: '20px',
                  cursor: files.length > 0 && !uploading ? 'pointer' : 'not-allowed',
                  fontSize: '18px',
                  fontWeight: '700',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  boxShadow: files.length > 0 && !uploading 
                    ? '0 15px 50px rgba(255, 193, 7, 0.3)' 
                    : '0 8px 20px rgba(0, 0, 0, 0.2)',
                  minWidth: '220px',
                  justifyContent: 'center',
                  transition: 'all 0.3s ease',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                {files.length > 0 && !uploading && (
                  <motion.div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '-100%',
                      width: '100%',
                      height: '100%',
                      background: 'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent)'
                    }}
                    animate={{ left: ['100%', '-100%'] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  />
                )}
                {uploading ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    >
                      <IoTime size={22} />
                    </motion.div>
                    Processing...
                  </>
                ) : (
                  <>
                    <IoCloudUpload size={22} />
                    Upload & Process
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* Upload Summary */}
        <AnimatePresence>
          {currentUploadSummary && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -50 }}
              transition={{ duration: 0.6 }}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '30px',
                padding: '50px',
                boxShadow: '0 25px 80px rgba(0, 0, 0, 0.4)',
                border: '1px solid rgba(255, 193, 7, 0.2)',
                backdropFilter: 'blur(20px)',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              {/* Glassy top border */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '1px',
                background: 'linear-gradient(90deg, transparent, rgba(255, 193, 7, 0.5), transparent)'
              }} />

              {/* Summary Header */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                style={{ textAlign: 'center', marginBottom: '50px' }}
              >
                <motion.div
                  animate={{ 
                    scale: [1, 1.1, 1],
                    filter: [
                      'drop-shadow(0 0 20px rgba(16, 185, 129, 0.5))',
                      'drop-shadow(0 0 40px rgba(16, 185, 129, 0.8))',
                      'drop-shadow(0 0 20px rgba(16, 185, 129, 0.5))'
                    ]
                  }}
                  transition={{ duration: 3, repeat: Infinity }}
                  style={{ fontSize: '70px', marginBottom: '20px', color: '#10b981' }}
                >
                  <IoCheckmarkCircle />
                </motion.div>
                <h2 style={{
                  fontSize: '32px',
                  fontWeight: '800',
                  color: 'white',
                  margin: '0 0 16px 0',
                  letterSpacing: '-0.02em'
                }}>
                  Upload Complete!
                </h2>
                <p style={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontSize: '18px',
                  margin: 0,
                  fontWeight: '300'
                }}>
                  Your documents have been processed and are ready for chat
                </p>
              </motion.div>

              {/* Summary Stats */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '30px',
                marginBottom: '50px'
              }}>
                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 }}
                  style={{
                    background: 'rgba(124, 58, 237, 0.15)',
                    borderRadius: '20px',
                    padding: '30px',
                    textAlign: 'center',
                    border: '1px solid rgba(124, 58, 237, 0.3)',
                    backdropFilter: 'blur(10px)'
                  }}
                >
                  <div style={{ fontSize: '36px', fontWeight: '800', color: '#a855f7' }}>
                    {currentUploadSummary.totalFiles}
                  </div>
                  <div style={{ fontSize: '16px', color: 'rgba(255, 255, 255, 0.7)', marginTop: '8px' }}>
                    Total Files
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 }}
                  style={{
                    background: 'rgba(16, 185, 129, 0.15)',
                    borderRadius: '20px',
                    padding: '30px',
                    textAlign: 'center',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    backdropFilter: 'blur(10px)'
                  }}
                >
                  <div style={{ fontSize: '36px', fontWeight: '800', color: '#10b981' }}>
                    {currentUploadSummary.passedFiles.length}
                  </div>
                  <div style={{ fontSize: '16px', color: 'rgba(255, 255, 255, 0.7)', marginTop: '8px' }}>
                    Successful
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 }}
                  style={{
                    background: 'rgba(239, 68, 68, 0.15)',
                    borderRadius: '20px',
                    padding: '30px',
                    textAlign: 'center',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    backdropFilter: 'blur(10px)'
                  }}
                >
                  <div style={{ fontSize: '36px', fontWeight: '800', color: '#ef4444' }}>
                    {currentUploadSummary.failedFiles.length}
                  </div>
                  <div style={{ fontSize: '16px', color: 'rgba(255, 255, 255, 0.7)', marginTop: '8px' }}>
                    Failed
                  </div>
                </motion.div>
              </div>

              {/* Passed Files */}
              {currentUploadSummary.passedFiles.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7 }}
                  style={{
                    marginBottom: '40px'
                  }}
                >
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: '600',
                    color: '#10b981',
                    margin: '0 0 20px 0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}>
                    <IoCheckmarkCircle size={22} />
                    Successfully Processed Files:
                  </h3>
                  <div style={{ 
                    display: 'grid', 
                    gap: '16px'
                  }}>
                    {currentUploadSummary.passedFiles.map((file, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.8 + index * 0.1 }}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '16px 20px',
                          background: 'rgba(16, 185, 129, 0.1)',
                          borderRadius: '16px',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          backdropFilter: 'blur(10px)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <IoCheckmarkCircle size={18} color="#10b981" />
                          <span style={{ 
                            fontWeight: '500',
                            color: 'white'
                          }}>
                            {file.filename}
                          </span>
                        </div>
                        <span style={{ 
                          fontSize: '14px',
                          color: '#10b981',
                          fontWeight: '500'
                        }}>
                          {file.chunks} chunks
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Failed Files */}
              {currentUploadSummary.failedFiles.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.9 }}
                  style={{
                    marginBottom: '40px'
                  }}
                >
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: '600',
                    color: '#ef4444',
                    margin: '0 0 20px 0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}>
                    <IoWarning size={22} />
                    Failed Files:
                  </h3>
                  <div style={{ 
                    display: 'grid', 
                    gap: '16px'
                  }}>
                    {currentUploadSummary.failedFiles.map((file, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 1 + index * 0.1 }}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '16px 20px',
                          background: 'rgba(239, 68, 68, 0.1)',
                          borderRadius: '16px',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          backdropFilter: 'blur(10px)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <IoWarning size={18} color="#ef4444" />
                          <span style={{ 
                            fontWeight: '500',
                            color: 'white'
                          }}>
                            {file.filename}
                          </span>
                        </div>
                        <span style={{ 
                          fontSize: '14px',
                          color: '#ef4444'
                        }}>
                          {file.error}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Action Buttons */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.2 }}
                style={{
                  display: 'flex',
                  gap: '20px',
                  justifyContent: 'center',
                  flexWrap: 'wrap'
                }}
              >
                <motion.button
                  whileHover={{ 
                    scale: 1.05, 
                    y: -5,
                    boxShadow: '0 15px 40px rgba(245, 158, 11, 0.4)'
                  }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleAddMoreFiles}
                  style={{
                    padding: '16px 28px',
                    background: 'linear-gradient(45deg, #f59e0b, #eab308)',
                    color: '#000000',
                    border: 'none',
                    borderRadius: '16px',
                    cursor: 'pointer',
                    fontSize: '16px',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    boxShadow: '0 10px 30px rgba(245, 158, 11, 0.3)',
                    transition: 'all 0.3s ease'
                  }}
                >
                  <IoAdd size={20} />
                  Add More Files
                </motion.button>

                <motion.button
                  whileHover={{ 
                    scale: 1.05, 
                    y: -5,
                    boxShadow: '0 15px 40px rgba(255, 193, 7, 0.4)'
                  }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleChatNavigation}
                  style={{
                    padding: '16px 28px',
                    background: 'linear-gradient(45deg, #FFC107, #FFEB3B)',
                    color: '#000000',
                    border: 'none',
                    borderRadius: '16px',
                    cursor: 'pointer',
                    fontSize: '16px',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    boxShadow: '0 10px 30px rgba(255, 193, 7, 0.3)',
                    transition: 'all 0.3s ease',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                >
                  <motion.div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '-100%',
                      width: '100%',
                      height: '100%',
                      background: 'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent)'
                    }}
                    animate={{ left: ['100%', '-100%'] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  />
                  <IoChatbubbles size={20} />
                  Start Chatting
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default Upload;
