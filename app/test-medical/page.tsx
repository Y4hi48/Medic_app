import MedicalTermTest from '@/components/test/medical-term-test';
import ChatbotContentTest from '@/components/test/chatbot-content-test';

export default function TestPage() {
  return (
    <div className="space-y-8">
      <MedicalTermTest />
      <ChatbotContentTest />
    </div>
  );
}
