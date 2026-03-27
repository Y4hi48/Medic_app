'use client';

import React from 'react';
import MedicalTerm from '@/components/ui/medical-term';

// Test function to simulate the exact processing logic from chatbot
function processTestContent(content: string): React.ReactNode {
  // Remove the sources section from display (will be shown separately)
  const workingContent: string = content.replace(/📚\s*Sources?\s*&?\s*References?:\s*([\s\S]*?)(?:\n\n|$)/i, '').trim();
  
  console.log('Processing test content:', workingContent);
  
  // Split by lines and process each line
  const lines = workingContent.split('\n').map((line, lineIndex) => {
    if (line.trim() === '') {
      return <div key={lineIndex} className="h-2" />;
    }
    
    console.log('Processing line:', line);
    
    // Process **term** (definition) patterns first - this has priority
    const medicalTermPattern = /\*\*(.*?)\*\*\s*\(([^)]+)\)/g;
    const medicalMatches: Array<{ start: number; end: number; term: string; definition: string; }> = [];
    let match;
    
    // Reset regex state and find all medical term matches
    medicalTermPattern.lastIndex = 0;
    while ((match = medicalTermPattern.exec(line)) !== null) {
      medicalMatches.push({
        start: match.index,
        end: match.index + match[0].length,
        term: match[1],
        definition: match[2]
      });
    }
    
    console.log('Medical matches found:', medicalMatches);
    
    if (medicalMatches.length > 0) {
      // Build line with medical terms
      const lineElements: React.ReactNode[] = [];
      let lastIndex: number = 0;
      
      medicalMatches.forEach((termMatch, matchIndex) => {
        // Add text before the medical term
        if (termMatch.start > lastIndex) {
          const beforeText = line.slice(lastIndex, termMatch.start);
          if (beforeText) {
            lineElements.push(
              <span key={`before-${lineIndex}-${matchIndex}`}>
                {beforeText}
              </span>
            );
          }
        }
        
        // Add the medical term with tooltip
        console.log('Creating MedicalTerm for:', termMatch.term);
        lineElements.push(
          <MedicalTerm
            key={`term-${lineIndex}-${matchIndex}`}
            definition={termMatch.definition}
          >
            {termMatch.term}
          </MedicalTerm>
        );
        
        lastIndex = termMatch.end;
      });
      
      // Add remaining text after last medical term
      if (lastIndex < line.length) {
        const remainingText = line.slice(lastIndex);
        if (remainingText) {
          lineElements.push(
            <span key={`remaining-${lineIndex}`}>
              {remainingText}
            </span>
          );
        }
      }
      
      return (
        <div key={lineIndex} className="mb-2">
          {lineElements}
        </div>
      );
    } else {
      // No medical terms found, check for regular bold text **text**
      const boldPattern = /\*\*(.*?)\*\*/g;
      const boldMatches: Array<{ start: number; end: number; text: string; }> = [];
      
      // Reset regex state and find all bold matches
      boldPattern.lastIndex = 0;
      while ((match = boldPattern.exec(line)) !== null) {
        boldMatches.push({
          start: match.index,
          end: match.index + match[0].length,
          text: match[1]
        });
      }
      
      if (boldMatches.length > 0) {
        const lineElements: React.ReactNode[] = [];
        let lastIndex: number = 0;
        
        boldMatches.forEach((boldMatch, matchIndex) => {
          // Add text before the bold term
          if (boldMatch.start > lastIndex) {
            const beforeText = line.slice(lastIndex, boldMatch.start);
            if (beforeText) {
              lineElements.push(
                <span key={`before-${lineIndex}-${matchIndex}`}>
                  {beforeText}
                </span>
              );
            }
          }
          
          // Add the bold text (subtitles/headings) with theme-aware colors
          lineElements.push(
            <strong key={`bold-${lineIndex}-${matchIndex}`} className="font-bold text-foreground">
              {boldMatch.text}
            </strong>
          );
          
          lastIndex = boldMatch.end;
        });
        
        // Add remaining text
        if (lastIndex < line.length) {
          const remainingText = line.slice(lastIndex);
          if (remainingText) {
            lineElements.push(
              <span key={`remaining-${lineIndex}`}>
                {remainingText}
              </span>
            );
          }
        }
        
        return (
          <div key={lineIndex} className="mb-2">
            {lineElements}
          </div>
        );
      } else {
        // No bold text or medical terms
        return (
          <div key={lineIndex} className="mb-2">
            {line}
          </div>
        );
      }
    }
  });

  return <div>{lines}</div>;
}

export function ChatbotContentTest() {
  // Sample content that simulates what the AI might send
  const testContent1 = `**Understanding Hypertension**

**Hypertension** (high blood pressure condition that damages arteries over time) is a common condition that affects millions of people.

**Common Causes:**
• Eating too much **salt** (sodium mineral that makes your body retain extra water)
• Lack of **exercise** (physical activity that strengthens heart and improves circulation)

**Treatment Options:**
• Lifestyle changes
• **Medications** (prescribed drugs designed to lower and control blood pressure)

📚 Sources & References:
• Mayo Clinic: Understanding High Blood Pressure
• NIH: Hypertension Guidelines`;

  const testContent2 = `**Managing Diabetes Effectively**

**Diabetes** (chronic condition where blood sugar levels remain dangerously high) can be managed with proper care.

**Treatment Approaches:**
• **Metformin** (medication that helps control blood sugar and improves insulin sensitivity)
• Regular monitoring with **glucose tests** (blood tests that measure current sugar levels accurately)

**Lifestyle Factors:**
• Diet management
• Regular exercise
• Blood sugar monitoring

📚 Sources & References:
• American Diabetes Association: Diabetes Management
• WebMD: Understanding Diabetes`;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <h1 className="text-3xl font-bold mb-6">Chatbot Content Processing Test</h1>
      
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
        <h2 className="text-lg font-semibold text-blue-800 dark:text-blue-200 mb-2">Theme-Aware Styling</h2>
        <p className="text-sm text-blue-700 dark:text-blue-300">
          💡 <strong>Note:</strong> Subtitles and headings (bold text) now use <code className="bg-blue-100 dark:bg-blue-900 px-1 rounded">text-foreground</code> class, 
          which automatically adapts to your theme (light/dark). Medical terms keep their emerald styling.
        </p>
      </div>
      
      <div className="space-y-8">
        <div className="border rounded-lg p-6 bg-white shadow-sm">
          <h2 className="text-xl font-semibold mb-4">Test Content 1 - Hypertension</h2>
          <div className="bg-gray-50 p-4 rounded mb-4">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Raw Content:</h3>
            <pre className="text-xs text-gray-700 whitespace-pre-wrap">{testContent1}</pre>
          </div>
          <div className="bg-blue-50 p-4 rounded">
            <h3 className="text-sm font-medium text-blue-600 mb-2">Processed Content:</h3>
            <div className="text-gray-800">
              {processTestContent(testContent1)}
            </div>
          </div>
        </div>

        <div className="border rounded-lg p-6 bg-white shadow-sm">
          <h2 className="text-xl font-semibold mb-4">Test Content 2 - Diabetes</h2>
          <div className="bg-gray-50 p-4 rounded mb-4">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Raw Content:</h3>
            <pre className="text-xs text-gray-700 whitespace-pre-wrap">{testContent2}</pre>
          </div>
          <div className="bg-blue-50 p-4 rounded">
            <h3 className="text-sm font-medium text-blue-600 mb-2">Processed Content:</h3>
            <div className="text-gray-800">
              {processTestContent(testContent2)}
            </div>
          </div>
        </div>

        <div className="border rounded-lg p-6 bg-white shadow-sm">
          <h2 className="text-xl font-semibold mb-4">Chatbot Window Simulation</h2>
          <div className="chatbot-window relative border-2 border-blue-300 rounded-lg p-4 bg-blue-50 max-w-sm mx-auto h-64 overflow-hidden">
            <h3 className="text-sm font-medium text-blue-600 mb-2">Simulated Chatbot Window (400px width)</h3>
            <div className="text-sm space-y-2">
              <p>
                Test{' '}
                <MedicalTerm definition="high blood pressure condition that damages arteries over time">
                  hypertension
                </MedicalTerm>{' '}
                near left edge.
              </p>
              <p className="text-right">
                Test{' '}
                <MedicalTerm definition="medications that help relax and widen blood vessels effectively">
                  ACE inhibitors
                </MedicalTerm>{' '}
                near right edge.
              </p>
              <p className="text-center">
                Center{' '}
                <MedicalTerm definition="ultrasound heart test using sound waves to create images">
                  echocardiogram
                </MedicalTerm>{' '}
                position test.
              </p>
              <p>
                Multiple terms:{' '}
                <MedicalTerm definition="chronic condition where blood sugar levels remain dangerously high">
                  diabetes
                </MedicalTerm>,{' '}
                <MedicalTerm definition="hormone that helps cells absorb sugar from blood">
                  insulin
                </MedicalTerm>,{' '}
                <MedicalTerm definition="medication that helps control blood sugar levels effectively">
                  metformin
                </MedicalTerm>.
              </p>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2 text-center">
            This simulates the chatbot window constraints for tooltip positioning
          </p>
        </div>
      </div>
    </div>
  );
}

export default ChatbotContentTest;
