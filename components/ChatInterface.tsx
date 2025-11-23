import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage } from '../types';
import { Chat, GenerateContentResponse } from "@google/genai";
import LoadingSpinner from './LoadingSpinner';

interface ChatInterfaceProps {
    chatSession: Chat | null;
    initialContext: string;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ chatSession, initialContext }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isStreaming, setIsStreaming] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const hasInitialized = useRef(false);

    useEffect(() => {
        if (chatSession && initialContext && !hasInitialized.current) {
            hasInitialized.current = true;
            // Prime the chat with context without displaying it as a message
            chatSession.sendMessage({ message: `I am studying: ${initialContext}. Help me understand it better.` });
            setMessages([{ role: 'model', text: 'I am ready to discuss this scripture with you. What questions do you have?' }]);
        }
    }, [chatSession, initialContext]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim() || !chatSession) return;

        const userMsg: ChatMessage = { role: 'user', text: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsStreaming(true);

        // Add placeholder for model response
        setMessages(prev => [...prev, { role: 'model', text: '', isStreaming: true }]);

        try {
            const result = await chatSession.sendMessageStream({ message: userMsg.text });
            
            let fullText = '';
            for await (const chunk of result) {
                 const c = chunk as GenerateContentResponse;
                 const text = c.text || '';
                 fullText += text;
                 
                 setMessages(prev => {
                     const newMsgs = [...prev];
                     const lastMsg = newMsgs[newMsgs.length - 1];
                     if (lastMsg.role === 'model') {
                         lastMsg.text = fullText;
                     }
                     return newMsgs;
                 });
            }
             setMessages(prev => {
                const newMsgs = [...prev];
                newMsgs[newMsgs.length - 1].isStreaming = false;
                return newMsgs;
             });

        } catch (e) {
            console.error(e);
            setMessages(prev => [...prev, { role: 'model', text: "I'm having trouble connecting right now." }]);
        } finally {
            setIsStreaming(false);
        }
    };

    return (
        <div className="flex flex-col h-[500px] bg-slate-900/50 rounded-xl border border-slate-700 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                            msg.role === 'user' 
                            ? 'bg-indigo-600 text-white rounded-br-none' 
                            : 'bg-slate-800 text-slate-200 rounded-bl-none'
                        }`}>
                            <p className="text-sm leading-relaxed">{msg.text}</p>
                            {msg.isStreaming && <span className="inline-block w-1.5 h-1.5 bg-white rounded-full animate-bounce ml-1"/>}
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>
            <div className="p-4 bg-slate-800/80 border-t border-slate-700 flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Ask a theological question..."
                    disabled={isStreaming}
                    className="flex-1 bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
                <button 
                    onClick={handleSend}
                    disabled={isStreaming || !input.trim()}
                    className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white p-2 rounded-lg transition-colors"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                    </svg>
                </button>
            </div>
        </div>
    );
};

export default ChatInterface;