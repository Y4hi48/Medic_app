'use client';

import React from 'react';
import MedicalTerm from '@/components/ui/medical-term';

export function MedicalTermTest() {
  return (
    <div className="p-8 max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold mb-4">Medical Term Component Test</h1>
      
      <div className="space-y-4">
        <p>
          This is a test of the{' '}
          <MedicalTerm definition="high blood pressure - when blood pushes against artery walls with too much force">
            hypertension
          </MedicalTerm>{' '}
          component to see if it renders correctly.
        </p>
        
        <p>
          Another test with{' '}
          <MedicalTerm definition="ultrasound test of the heart">
            echocardiogram
          </MedicalTerm>{' '}
          and{' '}
          <MedicalTerm definition="medications that help relax blood vessels">
            ACE inhibitors
          </MedicalTerm>.
        </p>
        
        <div className="bg-gray-100 p-4 rounded">
          <h3 className="font-semibold mb-2">Test Content with Medical Terms:</h3>
          <p>
            **Hypertension** (high blood pressure - when blood pushes against artery walls with too much force) is a common condition. 
            Treatment may include **ACE inhibitors** (medications that help relax blood vessels) and regular **exercise** (physical activity that strengthens your heart).
          </p>
        </div>
      </div>
    </div>
  );
}

export default MedicalTermTest;
