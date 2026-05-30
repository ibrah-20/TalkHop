'use client';

import dynamic from 'next/dynamic';
import { useState, useEffect } from 'react';

const ChatRoom = dynamic(() => import('@/components/ChatRoom'), { ssr: false });

export default function Home() {
  const [onlineCount, setOnlineCount] = useState<number | null>(null);

  useEffect(() => {
    setOnlineCount(Math.floor(Math.random() * 5000) + 1000);
  }, []);

  return (
    <main className="min-h-[100dvh] flex flex-col bg-gray-950 text-white selection:bg-blue-500/30 font-sans">
      <nav className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
             <div className="w-8 h-8 bg-blue-600 rounded-xl flex items-center justify-center rotate-12 shadow-lg shadow-blue-500/20">
               <div className="w-4 h-4 bg-white rounded-full -rotate-12"></div>
             </div>
             <h1 className="text-xl font-bold tracking-tight">Talk<span className="text-blue-500">Hop</span></h1>
          </div>
          <div className="flex items-center gap-4 text-sm font-medium text-gray-400">
             <span className="flex items-center gap-2 bg-gray-900 px-3 py-1 rounded-full border border-gray-800">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
                {onlineCount !== null ? onlineCount : '...'} online
             </span>
          </div>
        </div>
      </nav>

      <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-8 flex flex-col">
         <ChatRoom />
      </div>
      
      <footer className="w-full py-4 text-center text-gray-500 text-xs border-t border-gray-900 bg-gray-950 mt-auto">
        Remember to be kind to strangers.
      </footer>
    </main>
  );
}
