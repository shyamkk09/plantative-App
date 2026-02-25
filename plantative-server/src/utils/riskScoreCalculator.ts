interface RiskFactors {
  weatherIndex: number;
  cropHealthScore: number;
  historicalClaims: number;
  locationRisk: number;
  seasonFactor: number;
}

export const calculateRiskScore = (factors: RiskFactors): number => {
  const weights = {
    weather: 0.25,
    health: 0.30,
    history: 0.20,
    location: 0.15,
    season: 0.10,
  };

  const normalizedHistory = Math.min(factors.historicalClaims / 5, 1);
  
  const score = 
    factors.weatherIndex * weights.weather +
    (100 - factors.cropHealthScore) * weights.health +
    normalizedHistory * 100 * weights.history +
    factors.locationRisk * weights.location +
    factors.seasonFactor * weights.season;

  return Math.min(Math.max(Math.round(score), 0), 100);
};

export const getRiskTier = (score: number): 'low' | 'medium' | 'high' | 'critical' => {
  if (score < 25) return 'low';
  if (score < 50) return 'medium';
  if (score < 75) return 'high';
  return 'critical';
};

export const calculatePremium = (baseAmount: number, riskScore: number): number => {
  const multiplier = 1 + (riskScore / 100) * 2; // 1x to 3x based on risk
  return Math.round(baseAmount * multiplier * 100) / 100;
};