import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  IoDocument, 
  IoCloudUpload, 
  IoChatbubbles, 
  IoSparkles,
  IoFlash,
  IoArrowForward
} from 'react-icons/io5';
import { RiRobot2Fill } from 'react-icons/ri';

const Landing: React.FC = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: <IoDocument size={32} />,
      title: "Multiple File Types",
      description: "Support for PDF, DOCX, Excel, TXT, and Markdown files"
    },
    {
      icon: <IoSparkles size={32} />,
      title: "AI-Powered Analysis",
      description: "Advanced AI understands your documents and provides accurate answers"
    },
    {
      icon: <IoFlash size={32} />,
      title: "Lightning Fast",
      description: "Get instant answers from thousands of pages in seconds"
    }
  ];

  const handleGetStarted = () => {
    navigate('/upload');
  };

  return (
    <div style={{
      minHeight: 'calc(100vh - 80px)',
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 25%, #2d2d2d 50%, #1a1a1a 75%, #000000 100%)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Animated Background Elements */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        {/* Floating geometric shapes */}
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            style={{
              position: 'absolute',
              width: i % 2 === 0 ? '120px' : '80px',
              height: i % 2 === 0 ? '120px' : '80px',
              background: i % 3 === 0 
                ? 'linear-gradient(45deg, rgba(255, 193, 7, 0.1), rgba(255, 235, 59, 0.05))'
                : 'linear-gradient(45deg, rgba(255, 255, 255, 0.03), rgba(255, 255, 255, 0.01))',
              borderRadius: i % 2 === 0 ? '50%' : '20px',
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              border: '1px solid rgba(255, 193, 7, 0.1)',
            }}
            animate={{
              y: [0, -100, 0],
              x: [0, 50, 0],
              rotate: [0, 180, 360],
              scale: [1, 1.2, 1],
            }}
            transition={{
              duration: 15 + i * 3,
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
            linear-gradient(rgba(255, 193, 7, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 193, 7, 0.03) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px',
          opacity: 0.3
        }} />

        {/* Radial gradient overlay */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at 30% 20%, rgba(255, 193, 7, 0.1) 0%, transparent 50%), radial-gradient(circle at 70% 80%, rgba(255, 235, 59, 0.05) 0%, transparent 50%)',
        }} />
      </div>

      <div style={{ 
        position: 'relative', 
        zIndex: 1,
        padding: '80px 32px'
      }}>
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          style={{
            textAlign: 'center',
            maxWidth: '900px',
            margin: '0 auto 100px auto'
          }}
        >
          <motion.div
            animate={{ 
              rotate: [0, 15, 0, -15, 0],
              scale: [1, 1.1, 1],
              y: [0, -10, 0]
            }}
            transition={{ duration: 6, repeat: Infinity }}
            style={{ 
              fontSize: '90px', 
              marginBottom: '40px',
              display: 'inline-block',
              filter: 'drop-shadow(0 0 20px rgba(255, 193, 7, 0.5))'
            }}
          >
            <RiRobot2Fill color="#FFC107" />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            style={{
              fontSize: 'clamp(2.8rem, 6vw, 4.5rem)',
              fontWeight: '900',
              color: 'white',
              margin: '0 0 30px 0',
              lineHeight: '1.1',
              textShadow: '0 4px 30px rgba(0, 0, 0, 0.8)',
              letterSpacing: '-0.02em'
            }}
          >
            Transform Your Documents into
            <br />
            <motion.span 
              animate={{ 
                textShadow: [
                  '0 0 20px rgba(255, 193, 7, 0.8)',
                  '0 0 40px rgba(255, 193, 7, 0.6)',
                  '0 0 20px rgba(255, 193, 7, 0.8)'
                ]
              }}
              transition={{ duration: 3, repeat: Infinity }}
              style={{
                background: 'linear-gradient(45deg, #FFC107, #FFEB3B, #FFF176)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              Intelligent Conversations
            </motion.span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            style={{
              fontSize: '22px',
              color: 'rgba(255, 255, 255, 0.85)',
              margin: '0 0 50px 0',
              lineHeight: '1.6',
              maxWidth: '700px',
              margin: '0 auto 50px auto',
              fontWeight: '300'
            }}
          >
            Upload your documents and let our AI-powered assistant provide instant, 
            accurate answers. Support for PDFs, Word docs, spreadsheets, and more.
          </motion.p>

          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.7 }}
            whileHover={{ 
              scale: 1.05, 
              y: -8,
              boxShadow: '0 20px 60px rgba(255, 193, 7, 0.4)'
            }}
            whileTap={{ scale: 0.95 }}
            onClick={handleGetStarted}
            style={{
              background: 'linear-gradient(45deg, #FFC107, #FFEB3B)',
              color: '#000000',
              border: 'none',
              borderRadius: '25px',
              padding: '20px 40px',
              fontSize: '20px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '15px',
              margin: '0 auto',
              boxShadow: '0 15px 50px rgba(255, 193, 7, 0.3)',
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
                background: 'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent)'
              }}
              animate={{ left: ['100%', '-100%'] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />
            <IoCloudUpload size={24} />
            Get Started
            <motion.div
              animate={{ x: [0, 8, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <IoArrowForward size={20} />
            </motion.div>
          </motion.button>
        </motion.div>

        {/* Features Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '40px',
            maxWidth: '1200px',
            margin: '0 auto'
          }}
        >
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 80 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2 + index * 0.3 }}
              whileHover={{ 
                y: -15, 
                scale: 1.03,
                boxShadow: '0 25px 60px rgba(255, 193, 7, 0.2)'
              }}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '30px',
                padding: '50px 40px',
                textAlign: 'center',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 193, 7, 0.2)',
                boxShadow: '0 15px 50px rgba(0, 0, 0, 0.3)',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              {/* Glassy overlay */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '1px',
                background: 'linear-gradient(90deg, transparent, rgba(255, 193, 7, 0.5), transparent)'
              }} />

              <motion.div
                whileHover={{ 
                  scale: 1.3, 
                  rotate: 15,
                  filter: 'drop-shadow(0 0 20px rgba(255, 193, 7, 0.7))'
                }}
                transition={{ type: "spring", stiffness: 300 }}
                style={{
                  color: '#FFC107',
                  marginBottom: '25px',
                  display: 'flex',
                  justifyContent: 'center'
                }}
              >
                {feature.icon}
              </motion.div>
              <h3 style={{
                color: 'white',
                fontSize: '22px',
                fontWeight: '700',
                margin: '0 0 15px 0',
                letterSpacing: '-0.01em'
              }}>
                {feature.title}
              </h3>
              <p style={{
                color: 'rgba(255, 255, 255, 0.7)',
                fontSize: '16px',
                lineHeight: '1.6',
                margin: 0,
                fontWeight: '300'
              }}>
                {feature.description}
              </p>
            </motion.div>
          ))}
        </motion.div>

        {/* Call to Action */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.5 }}
          style={{
            textAlign: 'center',
            marginTop: '100px',
            padding: '50px 40px',
            background: 'rgba(255, 255, 255, 0.05)',
            borderRadius: '30px',
            backdropFilter: 'blur(30px)',
            border: '1px solid rgba(255, 193, 7, 0.2)',
            maxWidth: '700px',
            margin: '100px auto 0 auto',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Animated border */}
          <motion.div
            style={{
              position: 'absolute',
              top: 0,
              left: '-100%',
              width: '100%',
              height: '2px',
              background: 'linear-gradient(90deg, transparent, #FFC107, transparent)'
            }}
            animate={{ left: ['100%', '-100%'] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          />

          <motion.div
            animate={{ 
              scale: [1, 1.1, 1],
              rotate: [0, 5, 0],
              filter: [
                'drop-shadow(0 0 20px rgba(255, 193, 7, 0.5))',
                'drop-shadow(0 0 40px rgba(255, 193, 7, 0.8))',
                'drop-shadow(0 0 20px rgba(255, 193, 7, 0.5))'
              ]
            }}
            transition={{ duration: 3, repeat: Infinity }}
            style={{ fontSize: '60px', marginBottom: '25px' }}
          >
            <IoChatbubbles color="#FFC107" />
          </motion.div>
          <h2 style={{
            color: 'white',
            fontSize: '28px',
            fontWeight: '700',
            margin: '0 0 20px 0',
            letterSpacing: '-0.01em'
          }}>
            Ready to chat with your documents?
          </h2>
          <p style={{
            color: 'rgba(255, 255, 255, 0.8)',
            fontSize: '18px',
            margin: '0 0 30px 0',
            fontWeight: '300',
            lineHeight: '1.6'
          }}>
            Upload your first document and experience the power of AI-driven document analysis.
          </p>
          <motion.button
            whileHover={{ 
              scale: 1.05,
              boxShadow: '0 15px 40px rgba(255, 193, 7, 0.4)'
            }}
            whileTap={{ scale: 0.95 }}
            onClick={handleGetStarted}
            style={{
              background: 'linear-gradient(45deg, #FFC107, #FFEB3B)',
              color: '#000000',
              border: 'none',
              borderRadius: '20px',
              padding: '16px 32px',
              fontSize: '18px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              margin: '0 auto',
              boxShadow: '0 10px 30px rgba(255, 193, 7, 0.3)',
              transition: 'all 0.3s ease'
            }}
          >
            <IoCloudUpload size={20} />
            Start Uploading
          </motion.button>
        </motion.div>
      </div>
    </div>
  );
};

export default Landing;
