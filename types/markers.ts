export interface Marker {
  marker: string;
  definition: string;
  result: string;
  reference_values: string;
  interpretation: {
    status: 'alert' | 'warning' | 'normal' | 'excellent';
    explanation: string;
  };
}
