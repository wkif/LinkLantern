import { HolidayUtil, Solar } from 'lunar-typescript'

// Official annual schedules are bundled by lunar-typescript. Festival names
// alone never imply a day off, nor does a weekend imply a makeup workday.
const notices: Record<number, string> = {
  2026: 'https://www.gov.cn/zhengce/zhengceku/202511/content_7047091.htm',
  2027: 'https://www.gov.cn/zhengce/zhengceku/202611/content_7085102.htm',
}

export function holidaySchedule(year: number) {
  return { available: HolidayUtil.getHolidays(year).length > 0, notice: notices[year] }
}

// Keep arithmetic in UTC so a local YYYY-MM-DD stays independent of DST.
export function calendarDay(date: Date) {
  const key = date.toISOString().slice(0, 10)
  const day = date.getUTCDate()
  const month = date.getUTCMonth() + 1
  const solar = Solar.fromYmd(date.getUTCFullYear(), month, day)
  const lunar = solar.getLunar()
  const lunarMonth = `${lunar.getMonthInChinese()}月`
  const lunarDay = lunar.getDayInChinese()
  const festival = lunar.getFestivals()[0] || solar.getFestivals()[0] || lunar.getJieQi()
  const holiday = HolidayUtil.getHoliday(key)
  const shift = holiday ? (holiday.isWork() ? '班' : '休') : ''
  const schedule = holiday ? `${holiday.getName()}${holiday.isWork() ? '调休上班' : '放假'}` : ''
  return {
    key, day, month, shift, schedule, festival, lunar: lunarMonth + lunarDay,
    weekday: '星期' + solar.getWeekInChinese(),
    caption: festival || (lunar.getDay() === 1 ? lunarMonth : lunarDay),
  }
}

export function calendarMonth(year: number, month: number) {
  const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return Array.from({ length: Math.ceil((offset + length) / 7) * 7 }, (_, i) =>
    calendarDay(new Date(Date.UTC(year, month, i - offset + 1))))
}
