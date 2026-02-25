export interface CropAnalysisResponse {
  success: boolean;
  data: {
    crop: string;
    stage: string;
    disease: string;
    confidences: {
      crop: number;
      stage: number;
      disease: number;
    };
  };
}