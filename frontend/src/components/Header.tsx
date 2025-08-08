import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { IoHome, IoCloudUpload, IoChatbubbles, IoArrowBack, IoTrash } from 'react-icons/io5';
import { RiRobot2Fill } from 'react-icons/ri';

interface HeaderProps {
  hasUploadedDocuments: boolean;
  showBackButton?: boolean;
  onBackClick?: () => void;
  onClearChat?: () => void;
  showClearButton?: boolean;
}

const Header: React.FC<HeaderProps> = ({ 
  hasUploadedDocuments, 
  showBackButton = false,
  onBackClick,
  onClearChat,
  showClearButton = false
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { 
      name: 'Home', 
      path: '/', 
      icon: <IoHome size={20} />, 
      enabled: true 
    },
    { 
      name: 'Upload', 
      path: '/upload', 
      icon: <IoCloudUpload size={20} />, 
      enabled: true 
    },
    { 
      name: 'Chat', 
      path: '/chat', 
      icon: <IoChatbubbles size={20} />, 
      enabled: hasUploadedDocuments 
    },
  ];

  const handleNavigation = (path: string, enabled: boolean) => {
    if (enabled) {
      navigate(path);
    }
  };

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, type: "spring", stiffness: 100 }}
      style={{
        background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 50%, #1a1a1a 100%)',
        padding: '16px 32px',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 193, 7, 0.1)',
        backdropFilter: 'blur(20px)',
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        borderBottom: '1px solid rgba(255, 193, 7, 0.2)'
      }}
    >
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        maxWidth: '1200px',
        margin: '0 auto'
      }}>
        {/* Logo Section */}
        <motion.div 
          whileHover={{ scale: 1.05 }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            color: 'white'
          }}
        >
          {showBackButton ? (
            <motion.button
              whileHover={{ 
                scale: 1.1,
                backgroundColor: 'rgba(255, 193, 7, 0.2)'
              }}
              whileTap={{ scale: 0.9 }}
              onClick={onBackClick}
              style={{
                background: 'rgba(255, 193, 7, 0.1)',
                border: '1px solid rgba(255, 193, 7, 0.3)',
                borderRadius: '12px',
                padding: '10px',
                color: '#FFC107',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backdropFilter: 'blur(10px)',
                transition: 'all 0.3s ease'
              }}
            >
              <IoArrowBack size={20} />
            </motion.button>
          ) : (
            <motion.div
              animate={{ 
                rotate: [0, 15, 0, -15, 0],
                filter: [
                  'drop-shadow(0 0 10px rgba(255, 193, 7, 0.5))',
                  'drop-shadow(0 0 20px rgba(255, 193, 7, 0.8))',
                  'drop-shadow(0 0 10px rgba(255, 193, 7, 0.5))'
                ]
              }}
              transition={{ duration: 4, repeat: Infinity }}
            >
              <RiRobot2Fill size={32} color="#FFC107" />
            </motion.div>
          )}
          <div>
            <motion.h1 
              style={{ 
                margin: 0, 
                fontSize: '24px', 
                fontWeight: '700',
                background: 'linear-gradient(45deg, #FFC107, #FFEB3B)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 0 10px rgba(255, 193, 7, 0.3))'
              }}
            >
              DocuBuddy
            </motion.h1>
            <p style={{ 
              margin: 0, 
              fontSize: '12px', 
              color: 'rgba(255, 255, 255, 0.7)',
              fontWeight: '400'
            }}>
              Your AI Document Assistant
            </p>
          </div>
        </motion.div>

        {/* Right Side - Navigation or Clear Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Clear Chat Button for Chat Page */}
          {showClearButton && onClearChat && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onClearChat}
              style={{
                padding: '10px 20px',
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
              Clear Chat
            </motion.button>
          )}

          {/* Navigation for other pages */}
          {!showBackButton && (
            <nav style={{ display: 'flex', gap: '10px' }}>
              {navItems.map((item, index) => {
                const isActive = location.pathname === item.path;
                const isEnabled = item.enabled;
                
                return (
                  <motion.button
                    key={item.name}
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={isEnabled ? { 
                      scale: 1.05, 
                      y: -3,
                      backgroundColor: isActive 
                        ? 'rgba(255, 193, 7, 0.3)' 
                        : 'rgba(255, 193, 7, 0.15)'
                    } : {}}
                    whileTap={isEnabled ? { scale: 0.95 } : {}}
                    onClick={() => handleNavigation(item.path, isEnabled)}
                    disabled={!isEnabled}
                    style={{
                      background: isActive 
                        ? 'rgba(255, 193, 7, 0.2)' 
                        : isEnabled 
                          ? 'rgba(255, 255, 255, 0.05)' 
                          : 'rgba(255, 255, 255, 0.02)',
                      border: isActive 
                        ? '2px solid rgba(255, 193, 7, 0.5)' 
                        : '2px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '16px',
                      padding: '12px 20px',
                      color: isActive 
                        ? '#FFC107' 
                        : isEnabled 
                          ? 'white' 
                          : 'rgba(255, 255, 255, 0.4)',
                      cursor: isEnabled ? 'pointer' : 'not-allowed',
                      fontSize: '14px',
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      backdropFilter: 'blur(10px)',
                      transition: 'all 0.3s ease',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeTab"
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          background: 'rgba(255, 193, 7, 0.1)',
                          borderRadius: '14px',
                          zIndex: -1
                        }}
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      />
                    )}
                    {item.icon}
                    {item.name}
                    {!isEnabled && item.name === 'Chat' && (
                      <motion.div
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        style={{
                          fontSize: '10px',
                          background: 'rgba(239, 68, 68, 0.8)',
                          borderRadius: '8px',
                          padding: '2px 6px',
                          marginLeft: '4px'
                        }}
                      >
                        Upload First
                      </motion.div>
                    )}
                  </motion.button>
                );
              })}
            </nav>
          )}
        </div>
      </div>
    </motion.header>
  );
};

export default Header;
