import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  IoSend, 
  IoCopy, 
  IoCheckmark, 
  IoChevronDown, 
  IoDocument,
  IoPersonCircle 
} from 'react-icons/io5';
import { RiRobot2Fill } from 'react-icons/ri';
import { sendChatMessage } from '../services/api.ts';
import { Message, Source } from '../services/types.ts';

interface ChatProps {
  messages: Message[];
  onMessagesChange: (messages: Message[]) => void;
}

const Chat: React.FC<ChatProps> = ({ messages, onMessagesChange }) => {
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [copiedStates, setCopiedStates] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleScroll = () => {
    if (chatContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShowScrollButton(scrollTop > 300 && !isNearBottom);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollToBottom();
    }, 100);
    return () => clearTimeout(timer);
  }, [messages, isLoading]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content: inputValue,
      isUser: true,
      timestamp: new Date(),
    };

    const newMessages = [...messages, userMessage];
    onMessagesChange(newMessages);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await sendChatMessage(inputValue);
      
      setTimeout(() => {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          content: response.answer,
          isUser: false,
          timestamp: new Date(),
          sources: response.sources,
        };

        onMessagesChange([...newMessages, aiMessage]);
        setIsLoading(false);
      }, 1500);
    } catch (error) {
      setTimeout(() => {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          content: 'Sorry, I encountered an error. Please try again.',
          isUser: false,
          timestamp: new Date(),
        };
        onMessagesChange([...newMessages, errorMessage]);
        setIsLoading(false);
      }, 1500);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const copyToClipboard = async (text: string, messageId: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedStates(prev => ({ ...prev, [messageId]: true }));
    setTimeout(() => {
      setCopiedStates(prev => ({ ...prev, [messageId]: false }));
    }, 2000);
  };

  // Comprehensive markdown renderer - COMPLETELY FIXED
  const renderFormattedText = (text: string) => {
    const lines = text.split('\n');
    const elements: JSX.Element[] = [];
    let currentIndex = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Handle headers (# ## ### #### ##### ######)
      if (line.match(/^#{1,6}\s+/)) {
        const level = line.match(/^#{1,6}/)?.[0].length || 1;
        const headerText = line.replace(/^#{1,6}\s+/, '');
        const fontSize = {
          1: '24px', 2: '22px', 3: '20px', 
          4: '18px', 5: '16px', 6: '15px'
        }[level] || '20px';
        
        elements.push(
          <div key={currentIndex++} style={{ 
            fontSize, 
            fontWeight: '700', 
            color: '#FFC107', 
            margin: '20px 0 12px 0',
            lineHeight: '1.3'
          }}>
            {renderInlineFormatting(headerText)}
          </div>
        );
        continue;
      }
      
      // Handle horizontal rules (---)
      if (line.trim() === '---') {
        elements.push(
          <div key={currentIndex++} style={{
            width: '100%',
            height: '1px',
            background: 'linear-gradient(90deg, transparent, rgba(255, 193, 7, 0.5), transparent)',
            margin: '20px 0'
          }} />
        );
        continue;
      }
      
      // Handle bullet points (- item)
      if (line.match(/^\s*-\s+/)) {
        const bulletText = line.replace(/^\s*-\s+/, '');
        const indent = (line.match(/^\s*/)?.[0].length || 0) * 20;
        
        elements.push(
          <div key={currentIndex++} style={{ 
            display: 'flex',
            alignItems: 'flex-start',
            margin: '8px 0',
            paddingLeft: `${indent}px`,
            gap: '12px'
          }}>
            <span style={{ 
              color: '#FFC107', 
              fontSize: '16px',
              fontWeight: 'bold',
              marginTop: '2px',
              minWidth: '8px'
            }}>
              •
            </span>
            <span style={{ flex: 1, lineHeight: '1.6' }}>
              {renderInlineFormatting(bulletText)}
            </span>
          </div>
        );
        continue;
      }
      
      // Handle numbered lists (1. item)
      if (line.match(/^\s*\d+\.\s+/)) {
        const numberMatch = line.match(/^\s*(\d+)\.\s+/);
        const number = numberMatch?.[1] || '1';
        const listText = line.replace(/^\s*\d+\.\s+/, '');
        const indent = (line.match(/^\s*/)?.[0].length || 0) * 20;
        
        elements.push(
          <div key={currentIndex++} style={{ 
            display: 'flex',
            alignItems: 'flex-start',
            margin: '8px 0',
            paddingLeft: `${indent}px`,
            gap: '12px'
          }}>
            <span style={{ 
              color: '#FFC107', 
              fontSize: '15px',
              fontWeight: '600',
              marginTop: '2px',
              minWidth: '20px'
            }}>
              {number}.
            </span>
            <span style={{ flex: 1, lineHeight: '1.6' }}>
              {renderInlineFormatting(listText)}
            </span>
          </div>
        );
        continue;
      }
      
      // Handle regular paragraphs
      if (line.trim()) {
        elements.push(
          <div key={currentIndex++} style={{ 
            margin: '12px 0',
            lineHeight: '1.7'
          }}>
            {renderInlineFormatting(line)}
          </div>
        );
      } else {
        // Empty line - add spacing
        elements.push(
          <div key={currentIndex++} style={{ height: '8px' }} />
        );
      }
    }

    return <div>{elements}</div>;
  };

  // Handle inline formatting (bold, italic)
  const renderInlineFormatting = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        const boldText = part.slice(2, -2);
        return (
          <strong key={index} style={{ color: '#FFC107', fontWeight: '700' }}>
            {boldText}
          </strong>
        );
      }
      else if (part.startsWith('*') && part.endsWith('*') && part.length > 2 && !part.startsWith('**')) {
        const italicText = part.slice(1, -1);
        return (
          <em key={index} style={{ color: 'rgba(255, 255, 255, 0.9)', fontStyle: 'italic' }}>
            {italicText}
          </em>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  // Fixed three dot wave animation
  const ThreeDotWave = () => (
    <div style={{ 
      display: 'flex', 
      gap: '8px', 
      alignItems: 'center', 
      padding: '20px 0'
    }}>
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          style={{
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            backgroundColor: '#FFC107',
          }}
          animate={{
            y: [0, -18, 0],
            opacity: [0.4, 1, 0.4]
          }}
          transition={{
            duration: 1.2,
            repeat: Infinity,
            delay: i * 0.15,
            ease: "easeInOut"
          }}
        />
      ))}
      <motion.span
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={{ 
          marginLeft: '16px', 
          color: 'rgba(255, 193, 7, 0.9)', 
          fontSize: '15px',
          fontWeight: '500'
        }}
      >
        Thinking...
      </motion.span>
    </div>
  );

  return (
    <div style={{ 
      height: 'calc(100vh - 80px)', 
      display: 'flex', 
      flexDirection: 'column',
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 25%, #2d2d2d 50%, #1a1a1a 75%, #000000 100%)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background Elements */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        <div style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `
            linear-gradient(rgba(255, 193, 7, 0.02) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 193, 7, 0.02) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px',
          opacity: 0.3
        }} />
      </div>

      {/* Messages Container */}
      <div 
        ref={chatContainerRef}
        onScroll={handleScroll}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '40px 20px',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          position: 'relative',
          zIndex: 1
        }}
      >
        <style>
          {`
            div::-webkit-scrollbar {
              display: none;
            }
          `}
        </style>
        
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          {/* Empty State */}
          {messages.length === 0 && !isLoading && (
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              style={{
                textAlign: 'center',
                marginTop: '120px',
                color: 'rgba(255, 255, 255, 0.7)'
              }}
            >
              <motion.div 
                animate={{ 
                  rotate: [0, 5, 0, -5, 0],
                  filter: [
                    'drop-shadow(0 0 20px rgba(255, 193, 7, 0.3))',
                    'drop-shadow(0 0 30px rgba(255, 193, 7, 0.5))',
                    'drop-shadow(0 0 20px rgba(255, 193, 7, 0.3))'
                  ]
                }}
                transition={{ duration: 4, repeat: Infinity }}
                style={{ fontSize: '80px', marginBottom: '30px' }}
              >
                <RiRobot2Fill color="#FFC107" />
              </motion.div>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '28px', color: 'white', fontWeight: '600' }}>
                Ready to help!
              </h3>
              <p style={{ margin: 0, fontSize: '18px', fontWeight: '300' }}>
                Ask me anything about your uploaded documents.
              </p>
            </motion.div>
          )}

          {/* Messages */}
          {messages.map((message, index) => (
            <motion.div 
              key={message.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ 
                duration: 0.3,
                delay: message.isUser ? 0 : 0.1
              }}
              style={{ marginBottom: '40px' }}
            >
              <div style={{
                display: 'flex',
                justifyContent: message.isUser ? 'flex-end' : 'flex-start',
                alignItems: 'flex-start',
                gap: '16px',
                paddingLeft: message.isUser ? '25%' : '20px',
                paddingRight: message.isUser ? '20px' : '25%'
              }}>
                {!message.isUser && (
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #FFC107, #FFEB3B)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#000000',
                    fontSize: '20px',
                    flexShrink: 0,
                    boxShadow: '0 4px 16px rgba(255, 193, 7, 0.3)'
                  }}>
                    <RiRobot2Fill />
                  </div>
                )}
                
                <div style={{
                  maxWidth: '600px',
                  background: message.isUser 
                    ? 'rgba(255, 193, 7, 0.1)' 
                    : 'rgba(255, 255, 255, 0.05)',
                  color: 'white',
                  padding: '24px 28px',
                  borderRadius: message.isUser ? '24px 24px 8px 24px' : '24px 24px 24px 8px',
                  border: message.isUser 
                    ? '1px solid rgba(255, 193, 7, 0.3)' 
                    : '1px solid rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: message.isUser 
                    ? '0 8px 32px rgba(255, 193, 7, 0.2)' 
                    : '0 8px 32px rgba(0, 0, 0, 0.3)',
                  wordWrap: 'break-word',
                  lineHeight: '1.7',
                  fontSize: '16px',
                  fontWeight: '400'
                }}>
                  {message.isUser ? (
                    <div style={{ whiteSpace: 'pre-wrap' }}>{message.content}</div>
                  ) : (
                    renderFormattedText(message.content)
                  )}
                </div>

                {message.isUser && (
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '24px',
                    flexShrink: 0,
                    backdropFilter: 'blur(10px)'
                  }}>
                    <IoPersonCircle />
                  </div>
                )}
              </div>

              {/* Copy Button */}
              {!message.isUser && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-start',
                    marginTop: '12px',
                    paddingLeft: '84px'
                  }}
                >
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => copyToClipboard(message.content, message.id)}
                    style={{
                      padding: '8px 16px',
                      backgroundColor: copiedStates[message.id] 
                        ? 'rgba(16, 185, 129, 0.8)' 
                        : 'rgba(255, 255, 255, 0.1)',
                      color: copiedStates[message.id] ? 'white' : 'rgba(255, 255, 255, 0.8)',
                      border: '1px solid ' + (copiedStates[message.id] 
                        ? 'rgba(16, 185, 129, 0.5)' 
                        : 'rgba(255, 255, 255, 0.2)'),
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: '500',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      transition: 'all 0.3s ease',
                      backdropFilter: 'blur(10px)'
                    }}
                  >
                    {copiedStates[message.id] ? <IoCheckmark size={14} /> : <IoCopy size={14} />}
                    {copiedStates[message.id] ? 'Copied!' : 'Copy'}
                  </motion.button>
                </motion.div>
              )}

              {/* Sources */}
              {message.sources && message.sources.length > 0 && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  style={{
                    marginTop: '16px',
                    paddingLeft: '84px',
                    paddingRight: '25%'
                  }}
                >
                  <div style={{
                    maxWidth: '600px',
                    padding: '16px',
                    background: 'rgba(255, 193, 7, 0.05)',
                    border: '1px solid rgba(255, 193, 7, 0.2)',
                    borderRadius: '12px',
                    fontSize: '14px',
                    backdropFilter: 'blur(10px)'
                  }}>
                    <div style={{ 
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontWeight: '600', 
                      color: '#FFC107', 
                      marginBottom: '12px',
                      fontSize: '13px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      <IoDocument size={16} />
                      Sources
                    </div>
                    {message.sources.map((source, index) => (
                      <div key={index} style={{ 
                        color: 'rgba(255, 255, 255, 0.8)',
                        marginBottom: '8px',
                        fontSize: '13px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}>
                        <div style={{ 
                          width: '4px', 
                          height: '4px', 
                          borderRadius: '50%', 
                          backgroundColor: '#FFC107',
                          flexShrink: 0
                        }} />
                        <div>
                          <strong style={{ color: 'white' }}>{source.document}</strong>
                          {source.pages && <span> - Page(s): {source.pages}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </motion.div>
          ))}

          {/* Loading Animation - FIXED */}
          <AnimatePresence>
            {isLoading && (
              <motion.div 
                key="loading-message"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                style={{
                  display: 'flex',
                  justifyContent: 'flex-start',
                  alignItems: 'flex-start',
                  gap: '16px',
                  marginBottom: '40px',
                  paddingLeft: '20px',
                  paddingRight: '25%'
                }}
              >
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #FFC107, #FFEB3B)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#000000',
                  fontSize: '20px',
                  boxShadow: '0 4px 16px rgba(255, 193, 7, 0.3)',
                  position: 'relative'
                }}>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    style={{
                      position: 'absolute',
                      inset: '-3px',
                      borderRadius: '50%',
                      background: 'conic-gradient(from 0deg, transparent, rgba(255, 193, 7, 0.4), transparent)',
                      zIndex: -1
                    }}
                  />
                  <RiRobot2Fill />
                </div>
                <div style={{
                  maxWidth: '600px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  padding: '20px 28px',
                  borderRadius: '24px 24px 24px 8px',
                  border: '1px solid rgba(255, 193, 7, 0.2)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 8px 32px rgba(255, 193, 7, 0.1)'
                }}>
                  <ThreeDotWave />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div ref={messagesEndRef} />
      </div>

      {/* Floating Scroll Button */}
      <AnimatePresence>
        {showScrollButton && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            style={{
              position: 'absolute',
              bottom: '140px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 10
            }}
          >
            <motion.button
              whileHover={{ scale: 1.05, y: -3 }}
              whileTap={{ scale: 0.95 }}
              onClick={scrollToBottom}
              style={{
                width: '50px',
                height: '50px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #FFC107, #FFEB3B)',
                color: '#000000',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 8px 24px rgba(255, 193, 7, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '18px',
                backdropFilter: 'blur(10px)'
              }}
            >
              <IoChevronDown />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input Area */}
      <motion.div 
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        style={{
          padding: '24px 32px',
          background: 'rgba(0, 0, 0, 0.9)',
          backdropFilter: 'blur(20px)',
          borderTop: '1px solid rgba(255, 193, 7, 0.2)',
          boxShadow: '0 -8px 32px rgba(0, 0, 0, 0.5)',
          position: 'relative',
          zIndex: 2
        }}
      >
        <div style={{
          display: 'flex',
          gap: '20px',
          alignItems: 'center',
          maxWidth: '1000px',
          margin: '0 auto'
        }}>
          <div style={{ 
            flex: 1,
            display: 'flex',
            position: 'relative'
          }}>
            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me anything about your documents..."
              disabled={isLoading}
              style={{
                width: '100%',
                minHeight: '60px',
                maxHeight: '120px',
                padding: '18px 24px',
                border: '2px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '20px',
                fontSize: '16px',
                resize: 'none',
                outline: 'none',
                transition: 'all 0.3s ease',
                fontFamily: 'inherit',
                lineHeight: '1.5',
                background: 'rgba(255, 255, 255, 0.05)',
                color: 'white',
                backdropFilter: 'blur(10px)',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
                boxSizing: 'border-box',
                opacity: isLoading ? 0.7 : 1
              }}
              onFocus={(e) => {
                e.target.style.borderColor = 'rgba(255, 193, 7, 0.5)';
                e.target.style.boxShadow = '0 4px 20px rgba(255, 193, 7, 0.2)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                e.target.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.3)';
              }}
            />
          </div>

          <motion.button
            whileHover={{ 
              scale: 1.05, 
              y: -2,
              boxShadow: '0 8px 25px rgba(255, 193, 7, 0.4)'
            }}
            whileTap={{ scale: 0.95 }}
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isLoading}
            style={{
              width: '60px',
              height: '60px',
              borderRadius: '20px',
              background: inputValue.trim() && !isLoading 
                ? 'linear-gradient(135deg, #FFC107, #FFEB3B)' 
                : 'rgba(255, 255, 255, 0.1)',
              color: inputValue.trim() && !isLoading ? '#000000' : 'rgba(255, 255, 255, 0.4)',
              border: inputValue.trim() && !isLoading 
                ? '2px solid rgba(255, 193, 7, 0.3)' 
                : '2px solid rgba(255, 255, 255, 0.1)',
              cursor: inputValue.trim() && !isLoading ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '20px',
              boxShadow: inputValue.trim() && !isLoading 
                ? '0 4px 20px rgba(255, 193, 7, 0.3)' 
                : '0 4px 20px rgba(0, 0, 0, 0.2)',
              flexShrink: 0,
              transition: 'all 0.3s ease',
              backdropFilter: 'blur(10px)'
            }}
          >
            <IoSend />
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
};

export default Chat;
