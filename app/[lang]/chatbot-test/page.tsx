'use client';

import { ChatbotPopup } from '@/components/chatbot/chatbot-popup';


export default function ChatbotTestPage() {

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          Chatbot Integration Test
        </h1>
        
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Test Chatbot Popup</h2>
          <p className="text-gray-600 mb-4">
            Click the button below to test the chatbot popup functionality.
            This is a test page that doesn&apos;t require authentication.
          </p>
          
          <button
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
          >
            Chatbot is always available (click the chat icon in bottom-right)
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-3">Integration Notes:</h3>
          <ul className="list-disc list-inside text-gray-600 space-y-2">
            <li>Chatbot uses GPT-4o as the default model</li>
            <li>Python bridge provides fallback mock responses</li>
            <li>Authentication is handled by the API route</li>
            <li>SendGrid email is optional in development mode</li>
          </ul>
        </div>
      </div>

      <ChatbotPopup />
    </div>
  );
}
