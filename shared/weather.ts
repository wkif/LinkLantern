export const weatherSources = [
  { id: 'open-meteo', name: 'Open-Meteo', credit: 'Open-Meteo · CAMS', url: 'https://open-meteo.com/' },
  { id: 'met', name: '挪威气象局', credit: 'MET Norway', url: 'https://api.met.no/' },
  { id: 'wttr', name: 'wttr.in', credit: 'wttr.in', url: 'https://wttr.in/' },
] as const

export type SourceId = typeof weatherSources[number]['id']

export interface WeatherReport {
  current: {
    time: string
    temperature: number
    apparent: number | null
    humidity: number
    wind: number
    daylight: boolean
    code: number | undefined
  }
  aqi: number | null
  days: { date: string; code: number | undefined; low: number; high: number }[]
}
