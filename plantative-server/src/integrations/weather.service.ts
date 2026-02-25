import axios from 'axios';
import { env } from '../config/env.config';
import { redis } from '../config/redis.config';
import { logger } from '../utils/logger';

interface WeatherData {
  temperature: number;
  humidity: number;
  rainfall: number;
  forecast: string;
  alerts?: string[];
}

export class WeatherService {
  private readonly API_KEY = env.WEATHER_API_KEY;
  private readonly BASE_URL = 'https://api.openweathermap.org/data/2.5';

  async getCurrentWeather(lat: number, lon: number): Promise<WeatherData> {
    const cacheKey = `weather:${lat.toFixed(2)}:${lon.toFixed(2)}`;
    
    // Check cache first (15 min TTL)
    const cached = await redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    try {
      const [current, forecast] = await Promise.all([
        axios.get(`${this.BASE_URL}/weather`, {
          params: {
            lat,
            lon,
            appid: this.API_KEY,
            units: 'metric',
          },
        }),
        axios.get(`${this.BASE_URL}/forecast`, {
          params: {
            lat,
            lon,
            appid: this.API_KEY,
            units: 'metric',
            cnt: 8, // 24 hours (3-hour steps)
          },
        }),
      ]);

      const weatherData: WeatherData = {
        temperature: current.data.main.temp,
        humidity: current.data.main.humidity,
        rainfall: current.data.rain?.['1h'] || 0,
        forecast: this.generateForecastSummary(forecast.data),
        alerts: this.checkWeatherAlerts(current.data, forecast.data),
      };

      // Cache for 15 minutes
      await redis.set(cacheKey, JSON.stringify(weatherData), 900);
      
      return weatherData;
    } catch (error) {
      logger.error('Weather API error:', error);
      // Return default data on failure
      return {
        temperature: 25,
        humidity: 60,
        rainfall: 0,
        forecast: 'Weather data temporarily unavailable',
      };
    }
  }

  private generateForecastSummary(forecastData: any): string {
    const next24h = forecastData.list.slice(0, 8);
    const avgTemp = next24h.reduce((sum: number, item: any) => sum + item.main.temp, 0) / next24h.length;
    const willRain = next24h.some((item: any) => item.weather[0].main === 'Rain');
    
    return `Next 24h: Avg ${avgTemp.toFixed(1)}°C, ${willRain ? 'Rain expected' : 'No rain expected'}`;
  }

  private checkWeatherAlerts(current: any, forecast: any): string[] {
    const alerts: string[] = [];
    
    if (current.main.temp > 35) alerts.push('Extreme heat warning');
    if (current.main.temp < 5) alerts.push('Frost warning');
    if (current.wind.speed > 10) alerts.push('High wind advisory');
    
    return alerts;
  }
}

export const weatherService = new WeatherService();