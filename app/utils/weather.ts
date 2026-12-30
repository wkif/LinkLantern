// WMO weather interpretation codes returned by Open-Meteo.
export function weatherCondition(code: number | undefined, daylight = true) {
  switch (code) {
    case 0: return { label: '晴', icon: daylight ? 'i-lucide-sun' : 'i-lucide-moon' }
    case 1: return { label: '晴间多云', icon: daylight ? 'i-lucide-cloud-sun' : 'i-lucide-cloud-moon' }
    case 2: return { label: '多云', icon: 'i-lucide-cloudy' }
    case 3: return { label: '阴', icon: 'i-lucide-cloud' }
    case 45: case 48: return { label: '雾', icon: 'i-lucide-cloud-fog' }
    case 51: case 53: case 55: return { label: '毛毛雨', icon: 'i-lucide-cloud-drizzle' }
    case 56: case 57: case 66: case 67: return { label: '冻雨', icon: 'i-lucide-cloud-hail' }
    case 61: return { label: '小雨', icon: 'i-lucide-cloud-rain' }
    case 63: return { label: '中雨', icon: 'i-lucide-cloud-rain' }
    case 65: return { label: '大雨', icon: 'i-lucide-cloud-rain-wind' }
    case 71: case 73: case 75: case 77: return { label: '降雪', icon: 'i-lucide-cloud-snow' }
    case 80: case 81: case 82: return { label: '阵雨', icon: 'i-lucide-cloud-rain-wind' }
    case 85: case 86: return { label: '阵雪', icon: 'i-lucide-cloud-snow' }
    case 95: return { label: '雷雨', icon: 'i-lucide-cloud-lightning' }
    case 96: case 99: return { label: '雷雨冰雹', icon: 'i-lucide-cloud-lightning' }
    default: return { label: '天气', icon: 'i-lucide-thermometer' }
  }
}
