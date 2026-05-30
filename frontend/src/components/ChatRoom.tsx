import React, { useState, useEffect, useRef } from 'react';
import { Send, User, SkipForward, LogOut } from 'lucide-react';
import { useWebRTC } from '@/hooks/useWebRTC';
import { motion, AnimatePresence } from 'framer-motion';

export default function ChatRoom() {
  const {
    status,
    messages,
    localVideoRef,
    remoteVideoRef,
    findMatch,
    nextMatch,
    leaveChat,
    sendMessage,
    remoteStreamReady
  } = useWebRTC();

  const [text, setText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (status === 'idle') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h2 className="text-4xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-600">
            Meet and chat with people around the world instantly.
          </h2>
          <p className="text-gray-400 mb-8 text-lg">No login required. 100% anonymous.</p>
          <button
            onClick={findMatch}
            className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-full font-semibold text-lg transition-all shadow-lg hover:shadow-blue-500/50"
          >
            Start Chat
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row flex-1 h-full min-h-[400px] w-full max-w-6xl mx-auto gap-4 bg-gray-900 rounded-2xl overflow-hidden border border-gray-800 shadow-2xl">
      {/* Video Section */}
      <div className="flex-1 flex flex-col relative bg-black">
        {/* Remote Video */}
        <div className="flex-1 relative w-full h-full">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className={`w-full h-full object-cover transition-opacity duration-500 ${remoteStreamReady ? 'opacity-100' : 'opacity-0'}`}
          />
          {(!remoteStreamReady || status === 'waiting') && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 backdrop-blur-sm">
              <div className="flex flex-col items-center animate-pulse">
                <User className="w-16 h-16 text-gray-500 mb-4" />
                <p className="text-gray-300 font-medium">
                  {status === 'waiting' ? 'Looking for someone to chat with...' : 'Connecting...'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Local Video - Picture in Picture */}
        <div className="absolute bottom-4 left-4 w-32 h-48 md:w-48 md:h-64 bg-gray-800 rounded-xl overflow-hidden border-2 border-gray-700 shadow-xl z-10">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover scale-x-[-1]"
          />
        </div>

        {/* Controls Overlay */}
        <div className="absolute top-4 right-4 flex gap-2 z-20">
           <button
            onClick={nextMatch}
            className="flex items-center gap-2 px-4 py-2 bg-gray-800/80 hover:bg-gray-700 backdrop-blur-md text-white rounded-full transition-colors font-medium text-sm border border-gray-600 shadow-md"
          >
            <SkipForward className="w-4 h-4" /> Next
          </button>
          <button
            onClick={leaveChat}
            className="flex items-center gap-2 px-4 py-2 bg-red-600/80 hover:bg-red-500 backdrop-blur-md text-white rounded-full transition-colors font-medium text-sm shadow-md"
          >
            <LogOut className="w-4 h-4" /> Leave
          </button>
        </div>
      </div>

      {/* Chat Section */}
      <div className="w-full md:w-80 lg:w-96 flex flex-col bg-gray-950 border-t md:border-t-0 md:border-l border-gray-800 flex-1 md:flex-none min-h-[200px] md:min-h-0 md:h-auto">
        <div className="p-4 border-b border-gray-800 bg-gray-900 flex justify-between items-center">
           <h3 className="font-semibold text-gray-200">Live Chat</h3>
           <span className="flex h-3 w-3 relative">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${status === 'matched' ? 'bg-green-400' : 'bg-yellow-400'}`}></span>
              <span className={`relative inline-flex rounded-full h-3 w-3 ${status === 'matched' ? 'bg-green-500' : 'bg-yellow-500'}`}></span>
            </span>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 scrollbar-thin scrollbar-thumb-gray-700">
          <AnimatePresence>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`flex flex-col max-w-[85%] ${
                  msg.sender === 'me' ? 'self-end items-end' : 'self-start items-start'
                }`}
              >
                <span className={`text-[10px] text-gray-500 mb-1 px-1`}>
                  {msg.sender === 'me' ? 'You' : 'Stranger'}
                </span>
                <div
                  className={`px-4 py-2 rounded-2xl text-sm ${
                    msg.sender === 'me'
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-gray-800 text-gray-200 rounded-bl-sm'
                  }`}
                  style={{ wordBreak: 'break-word' }}
                >
                  {msg.text}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 bg-gray-900 border-t border-gray-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(text);
              setText('');
            }}
            className="flex gap-2 relative"
          >
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a message..."
              disabled={status !== 'matched'}
              className="flex-1 bg-gray-800 text-white rounded-full pl-4 pr-12 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={status !== 'matched' || !text.trim()}
              className="absolute right-1 top-1 bottom-1 aspect-square flex items-center justify-center bg-blue-600 hover:bg-blue-500 text-white rounded-full transition-colors disabled:opacity-50 disabled:hover:bg-blue-600"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
