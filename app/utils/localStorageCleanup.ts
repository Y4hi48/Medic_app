export const localStorageKeysToRemove = [
  'pdfFileSize',
  'pdfFileName',
  'pdfFileData',
  'pdfPassword',
  'personalInfoDraft',
  'session_id',
  'survey_id',
  'paymentStatus',
  'personalInfo',
  'finalData',
  'step1',
  'step2',
  'step3',
  'step4',
  'step5',
  'step6',
];

export const animalAnalysisLocalStorageKeysToRemove =
  localStorageKeysToRemove.map((key) => 'animalAnalysis_' + key);

export const cleanupData = (keysToRemove: string[]) => {
  keysToRemove.forEach((ls) => {
    localStorage.removeItem(ls);
  });
};
