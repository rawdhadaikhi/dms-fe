export type AIExplanation = {
  classification?: string;
  classificationConfidence: number;
  extractedLanguage?: string;
  languageConfidence: number;
  tags: string[];
  missingInfo?: string[];
};