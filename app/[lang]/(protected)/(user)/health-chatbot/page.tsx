import { Typography } from "@/components/ui/typography";
import { ChatbotPopup } from "@/components/chatbot/chatbot-popup";

export default function HealthChatbotPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Typography variant="h2">Health Chatbot</Typography>
        <Typography>
          Ask questions and get health information from our AI assistant.
          The chatbot is available through the floating chat button in the bottom right corner.
        </Typography>
      </div>

      {/* Full-screen chatbot interface for this dedicated page */}
      <div className="border rounded-lg p-6 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20">
        <div className="max-w-4xl mx-auto">
          <Typography variant="h3" className="mb-4">AI Health Assistant</Typography>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
                             <Typography variant="large">Features</Typography>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                  Personalized health advice based on your profile
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                  Multiple AI models (Claude, GPT-4o)
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                  Adjustable response temperature
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                  Secure and private conversations
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                  Available site-wide via floating chat button
                </li>
              </ul>
            </div>
            
            <div className="space-y-4">
                             <Typography variant="large">How to Use</Typography>
              <ol className="space-y-2 text-sm">
                <li className="flex gap-2">
                  <span className="font-semibold text-blue-600">1.</span>
                  Click the chat button in the bottom right corner
                </li>
                <li className="flex gap-2">
                  <span className="font-semibold text-blue-600">2.</span>
                  Type your health-related question
                </li>
                <li className="flex gap-2">
                  <span className="font-semibold text-blue-600">3.</span>
                  Configure AI model and settings if needed
                </li>
                <li className="flex gap-2">
                  <span className="font-semibold text-blue-600">4.</span>
                  Get personalized responses based on your profile
                </li>
              </ol>
            </div>
          </div>
          
          <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <Typography variant="small" className="text-yellow-800 dark:text-yellow-200">
              <strong>Important:</strong> This AI assistant provides general health information and should not replace professional medical advice. 
              Always consult with healthcare professionals for serious health concerns or medical decisions.
            </Typography>
          </div>
        </div>
      </div>

      {/* Chatbot popup component - will render in bottom right */}
      <ChatbotPopup />
    </div>
  );
}
