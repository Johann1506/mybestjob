import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage, Screen, ScreenData } from '../types';
import { sendMessageToBot, startChat, getAnalysisFromBot } from '../services/geminiService';
import { SendIcon, AnalysisIcon } from './icons/NavigationIcons';

const MessageParser: React.FC<{ content: string }> = ({ content }) => {
  const elements: React.ReactNode[] = [];
  let currentListItems: React.ReactNode[] = [];

  const flushList = (key: string) => {
    if (currentListItems.length > 0) {
      elements.push(
        <ul key={key} className="list-none space-y-2 my-2">
          {currentListItems}
        </ul>
      );
      currentListItems = [];
    }
  };

  content.split('\n').forEach((line, index) => {
    if (line.trim() === '') return;

    // Heading
    if (line.startsWith('### ')) {
      flushList(`ul-${index}`);
      elements.push(<h3 key={`h3-${index}`} className="text-lg font-semibold mt-4 mb-2 text-stone-200">{line.substring(4)}</h3>);
      return;
    }

    // Check if it's a list item of any kind
    if (line.trim().startsWith('- ')) {
      // Checkbox list item (e.g., "- Warm-up: ... [ ] erledigt" or "- KPI: ... [ ] geprüft")
      const checkboxMatch = line.match(/-\s(.*?)\s\[\s\]\s(erledigt|geprüft)/);
      if (checkboxMatch) {
        currentListItems.push(
          <li key={`li-cb-${index}`} className="flex items-center bg-teal-800/50 p-2 rounded-md">
            <input type="checkbox" className="h-4 w-4 rounded border-stone-400 bg-teal-900 text-teal-500 focus:ring-teal-600 cursor-pointer" />
            <span className="ml-3 flex-grow">{checkboxMatch[1]}</span>
          </li>
        );
        return;
      }

      // Simple key-value list item (e.g., "- Fokus: Ein Satz")
      const simpleListMatch = line.match(/-\s([^:]+):\s(.*)/);
      if (simpleListMatch) {
        currentListItems.push(
          <li key={`li-simple-${index}`} className="ml-2">
            <span className="font-semibold">{simpleListMatch[1]}:</span> {simpleListMatch[2]}
          </li>
        );
        return;
      }
      
      // Fallback for generic list item
      currentListItems.push(<li key={`li-gen-${index}`} className="ml-2">{line.substring(2)}</li>);
      return;
    }

    // Not a list item, so it's a paragraph. Flush any pending list.
    flushList(`ul-${index}`);
    elements.push(<p key={`p-${index}`} className="my-1">{line}</p>);
  });


  flushList('ul-final');

  return <div className="prose prose-invert max-w-none">{elements}</div>;
};

interface ChatWindowProps {
  dashboardData: Record<Screen, ScreenData>;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ dashboardData }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  useEffect(() => {
    const initChat = async () => {
      setIsLoading(true);
      // Reset messages for a clean chat session when the context (dashboardData) changes.
      setMessages([]);
      startChat(dashboardData);
      const botResponse = await sendMessageToBot('Start');
      setMessages([{
        sender: 'bot',
        content: botResponse,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
      setIsLoading(false);
    };
    initChat();
  }, [dashboardData]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || isLoading) return;

    const newMessages: ChatMessage[] = [
      ...messages,
      { sender: 'user', content: userInput, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
    ];
    setMessages(newMessages);
    setUserInput('');
    setIsLoading(true);

    const botResponse = await sendMessageToBot(userInput);

    setMessages([
      ...newMessages,
      { sender: 'bot', content: botResponse, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
    ]);
    setIsLoading(false);
  };
  
  const handleGetAnalysis = async () => {
    setIsAnalyzing(true);
    const analysisContent = await getAnalysisFromBot(dashboardData);
    setMessages(prev => [
      ...prev,
      { 
        sender: 'bot', 
        content: analysisContent, 
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
      }
    ]);
    setIsAnalyzing(false);
  };

  return (
    <div className="flex flex-col h-full p-4">
      <div className="flex justify-between items-center pb-4 border-b border-teal-800 mb-4">
        <h2 className="text-xl font-bold text-stone-200">Dein Micro-Coach</h2>
        <button 
          onClick={handleGetAnalysis}
          disabled={isAnalyzing || isLoading}
          className="flex items-center space-x-2 bg-teal-700 text-white font-semibold px-4 py-2 rounded-lg hover:bg-teal-600 transition-colors disabled:bg-teal-800 disabled:cursor-not-allowed"
        >
          {isAnalyzing ? (
             <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <AnalysisIcon className="w-5 h-5" />
          )}
          <span>{isAnalyzing ? 'Analysiere...' : 'Insights'}</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 space-y-4">
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-xl lg:max-w-2xl px-5 py-3 rounded-2xl ${msg.sender === 'user' ? 'bg-teal-700 text-white rounded-br-none' : 'bg-teal-800 text-stone-200 rounded-bl-none'}`}>
              <MessageParser content={msg.content} />
              <div className="text-xs text-stone-400 mt-2 text-right">{msg.timestamp}</div>
            </div>
          </div>
        ))}
        {isLoading && !isAnalyzing && (
          <div className="flex justify-start">
            <div className="max-w-xl px-5 py-3 rounded-2xl bg-teal-800 text-stone-200 rounded-bl-none">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-stone-400 rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-stone-400 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                <div className="w-2 h-2 bg-stone-400 rounded-full animate-pulse [animation-delay:0.4s]"></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="mt-4 border-t border-teal-800 pt-4">
        <form onSubmit={handleSendMessage} className="flex items-center space-x-3">
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="Deine Antwort..."
            className="flex-1 bg-teal-900 border border-teal-700 rounded-full py-3 px-5 text-stone-200 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
            disabled={isLoading || isAnalyzing}
          />
          <button type="submit" disabled={isLoading || isAnalyzing || !userInput.trim()} className="bg-teal-600 text-white rounded-full p-3 hover:bg-teal-500 disabled:bg-teal-800 disabled:cursor-not-allowed transition-colors">
            <SendIcon className="w-6 h-6" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatWindow;
