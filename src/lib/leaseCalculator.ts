import AppConsts from './appconst'
import dayjs from 'dayjs'
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter'
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore'
dayjs.extend(isSameOrAfter)
dayjs.extend(isSameOrBefore)

// ─── Primitive helpers ────────────────────────────────────────────────────────

/**
 * Đơn giá 1 tháng của detail.
 * Nếu isYearly = true thì amount là đơn giá 1 năm → chia 12.
 */
const getMonthlyRate = (detail: any, isYearly = false): number => (isYearly ? detail.amount / 12 : detail.amount)

/**
 * Resolve paymentTerm → số tháng mỗi kỳ (termMonths).
 */
const resolveTermMonths = (paymentTerm: number): number => {
  const { QUARTER, YEAR } = AppConsts.contractOfficeTimeEnum
  return paymentTerm === QUARTER ? 3 : paymentTerm === YEAR ? 12 : 1
}

/**
 * Tính months/days cho đoạn [start, end] inclusive.
 * days = 0 nghĩa là chẵn tháng tuyệt đối.
 */
const calcMonthsDays = (start: dayjs.Dayjs, end: dayjs.Dayjs): { months: number; days: number } => {
  const endExcl = end.add(1, 'day')
  const months = endExcl.diff(start, 'month')
  const afterMonths = start.add(months, 'month')
  const days = endExcl.diff(afterMonths, 'day')
  return { months, days }
}

// ─── Exported helpers ─────────────────────────────────────────────────────────

/**
 * Lấy tất cả details cover ngày date
 */
const getDetailsForDate = (details: any[], date: dayjs.Dayjs): any[] =>
  details.filter((d: any) => {
    const ds = dayjs(d.startDate).startOf('day')
    const de = dayjs(d.endDate).startOf('day')
    return date.isSameOrAfter(ds) && date.isSameOrBefore(de)
  })

/**
 * Số ngày trong năm year (365 hoặc 366 nếu năm nhuận).
 */
const daysInYear = (year: number): number => (dayjs(`${year}-02-28`).add(1, 'day').date() === 29 ? 366 : 365)

/**
 * Tính amount cho đoạn [segStart, segEnd] inclusive theo daily rate dựa trên năm,
 * chia nhỏ theo boundary của từng detail VÀ ranh giới năm lịch.
 * Dùng cho trường hợp isYearly = true và kỳ không tròn paymentTerm.
 */
const calcDailySegmentYearly = (details: any[], segStart: dayjs.Dayjs, segEnd: dayjs.Dayjs): number => {
  const boundaries = new Set<string>()
  boundaries.add(segStart.format('YYYY-MM-DD'))
  boundaries.add(segEnd.add(1, 'day').format('YYYY-MM-DD'))

  // Ranh giới detail
  details.forEach((d) => {
    const ds = dayjs(d.startDate).startOf('day')
    const de = dayjs(d.endDate).startOf('day').add(1, 'day')
    if (ds.isAfter(segStart) && ds.isSameOrBefore(segEnd)) boundaries.add(ds.format('YYYY-MM-DD'))
    if (de.isAfter(segStart) && de.isSameOrBefore(segEnd.add(1, 'day'))) boundaries.add(de.format('YYYY-MM-DD'))
  })

  // Ranh giới đầu năm (01/01)
  for (let y = segStart.year(); y <= segEnd.year(); y++) {
    const jan1 = dayjs(`${y}-01-01`)
    if (jan1.isAfter(segStart) && jan1.isSameOrBefore(segEnd)) {
      boundaries.add(jan1.format('YYYY-MM-DD'))
    }
  }

  const sortedPoints = Array.from(boundaries)
    .map((s) => dayjs(s))
    .sort((a, b) => a.diff(b))

  let amount = 0
  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const from = sortedPoints[i]
    const to = sortedPoints[i + 1].subtract(1, 'day')
    if (from.isAfter(segEnd)) break
    const daysInSegment = to.diff(from, 'day') + 1
    const yearDays = daysInYear(from.year())
    // isYearly = true → detail.amount là đơn giá 1 năm
    getDetailsForDate(details, from).forEach((d) => {
      amount += (d.amount / yearDays) * daysInSegment
    })
  }

  return amount // raw, không round — round tại tầng kỳ
}

/**
 * Tính amount cho đoạn [segStart, segEnd] inclusive theo daily rate,
 * chia nhỏ theo boundary của từng detail và từng tháng lịch.
 * Dùng cho isYearly = false (monthly / quarterly).
 */
const calcDailySegment = (details: any[], segStart: dayjs.Dayjs, segEnd: dayjs.Dayjs, isYearly = false): number => {
  const boundaries = new Set<string>()
  boundaries.add(segStart.format('YYYY-MM-DD'))
  boundaries.add(segEnd.add(1, 'day').format('YYYY-MM-DD'))

  details.forEach((d) => {
    const ds = dayjs(d.startDate).startOf('day')
    const de = dayjs(d.endDate).startOf('day').add(1, 'day')
    if (ds.isAfter(segStart) && ds.isSameOrBefore(segEnd)) boundaries.add(ds.format('YYYY-MM-DD'))
    if (de.isAfter(segStart) && de.isSameOrBefore(segEnd.add(1, 'day'))) boundaries.add(de.format('YYYY-MM-DD'))
  })

  let m = segStart.startOf('month').add(1, 'month')
  while (m.isSameOrBefore(segEnd)) {
    boundaries.add(m.format('YYYY-MM-DD'))
    m = m.add(1, 'month')
  }

  const sortedPoints = Array.from(boundaries)
    .map((s) => dayjs(s))
    .sort((a, b) => a.diff(b))

  let amount = 0
  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const from = sortedPoints[i]
    const to = sortedPoints[i + 1].subtract(1, 'day')
    if (from.isAfter(segEnd)) break
    const daysInSegment = to.diff(from, 'day') + 1
    const daysInMonth = from.daysInMonth()
    getDetailsForDate(details, from).forEach((d) => {
      amount += (getMonthlyRate(d, isYearly) / daysInMonth) * daysInSegment
    })
  }

  return amount // raw, không round — round tại tầng kỳ
}

// ─── Ideal Periods Generator ──────────────────────────────────────────────────

/**
 * Sinh danh sách kỳ "lý tưởng" (bao phủ toàn bộ [commencementDate, expiryDate])
 * căn chỉnh theo chu kỳ của paymentDate (nếu có) hoặc bắt đầu từ commencementDate.
 * Tự động xử lý snap ngày cuối tháng nếu paymentDate là ngày cuối tháng.
 */
const getIdealPeriods = (
  commencementDate: dayjs.Dayjs,
  expiryDate: dayjs.Dayjs,
  termMonths: number,
  paymentDate?: dayjs.Dayjs | null
): Array<{ start: dayjs.Dayjs; end: dayjs.Dayjs }> => {
  const periods: Array<{ start: dayjs.Dayjs; end: dayjs.Dayjs }> = []

  if (!paymentDate) {
    let cursor = commencementDate.clone()
    while (cursor.isSameOrBefore(expiryDate)) {
      const termEnd = cursor.add(termMonths, 'month').subtract(1, 'day')
      periods.push({ start: cursor, end: termEnd })
      cursor = termEnd.add(1, 'day')
    }
    return periods
  }

  const getBoundary = (k: number): dayjs.Dayjs => {
    let b = paymentDate.add(k * termMonths, 'month')
    if (paymentDate.date() === paymentDate.daysInMonth()) {
      b = b.endOf('month').startOf('day')
    }
    return b
  }

  let k = 0
  let firstPeriodEnd: dayjs.Dayjs

  if (paymentDate.isSame(commencementDate, 'day')) {
    // paymentDate == commencementDate → không sinh kỳ đặc biệt, bắt đầu luôn theo chu kỳ chuẩn
    let cursor = commencementDate.clone()
    while (cursor.isSameOrBefore(expiryDate)) {
      const termEnd = cursor.add(termMonths, 'month').subtract(1, 'day')
      periods.push({ start: cursor, end: termEnd })
      cursor = termEnd.add(1, 'day')
      k++
    }
    return periods
  } else if (paymentDate.isAfter(commencementDate)) {
    firstPeriodEnd = paymentDate
    k = 0
  } else {
    let b = getBoundary(k)
    while (b.isBefore(commencementDate)) {
      k++
      b = getBoundary(k)
    }
    firstPeriodEnd = b
  }

  periods.push({ start: commencementDate, end: firstPeriodEnd })

  let cursor = firstPeriodEnd.add(1, 'day')
  let nextK = k + 1
  while (cursor.isSameOrBefore(expiryDate)) {
    const termEnd = getBoundary(nextK)
    periods.push({ start: cursor, end: termEnd })
    cursor = termEnd.add(1, 'day')
    nextK++
  }

  return periods
}

// ─── Core calculators ─────────────────────────────────────────────────────────

/**
 * Tính totalAmount và totalAmountIncludeVat cho 1 detail row.
 *
 * Chia timeline thành kỳ (theo paymentDate + termMonths), mỗi kỳ splitByDetails → PATH,
 * chỉ lấy PATH overlap [start,end] của detail, round từng PATH rồi sum.
 * 100% đồng bộ với generateSchedule.
 */
export const calcDetailAmounts = (
  startDate: dayjs.Dayjs | string,
  endDate: dayjs.Dayjs | string,
  amount: number,
  vatPercent: number,
  isYearly: boolean,
  paymentTerm: number,
  paymentDate?: dayjs.Dayjs | string,
  groupDetails?: any[]
): {
  months: number
  days: number
  vatAmount: number
  amountIncludeVat: number
  totalAmount: number
  totalAmountIncludeVat: number
} => {
  const start = dayjs(startDate).startOf('day')
  const end = dayjs(endDate).startOf('day')
  const { months, days } = calcMonthsDays(start, end)

  const monthlyExcl = isYearly ? amount / 12 : amount
  const monthlyIncl = monthlyExcl * (1 + vatPercent / 100)
  const termMonths = resolveTermMonths(paymentTerm)
  const details = groupDetails?.length
    ? groupDetails
    : [{ amount, startDate: start.format('YYYY-MM-DD'), endDate: end.format('YYYY-MM-DD') }]

  // Xác định commencementDate của group = startDate nhỏ nhất trong details
  const groupStart = details.reduce((min, d) => {
    const ds = dayjs(d.startDate).startOf('day')
    return ds.isBefore(min) ? ds : min
  }, dayjs(details[0].startDate).startOf('day'))

  const groupEnd = details.reduce((max, d) => {
    const de = dayjs(d.endDate).startOf('day')
    return de.isAfter(max) ? de : max
  }, dayjs(details[0].endDate).startOf('day'))

  const pDate = paymentDate ? dayjs(paymentDate).startOf('day') : null

  // Sinh danh sách kỳ [periodStart, periodEnd] giống generateSchedule
  const idealPeriods = getIdealPeriods(groupStart, groupEnd, termMonths, pDate)
  const periods: Array<{ periodStart: dayjs.Dayjs; periodEnd: dayjs.Dayjs }> = []

  for (const ideal of idealPeriods) {
    const intersectionStart = ideal.start.isAfter(groupStart) ? ideal.start : groupStart
    const intersectionEnd = ideal.end.isBefore(groupEnd) ? ideal.end : groupEnd

    if (intersectionStart.isSameOrBefore(intersectionEnd)) {
      periods.push({ periodStart: intersectionStart, periodEnd: intersectionEnd })
    }
  }

  // Với mỗi kỳ → splitByDetails → lấy PATH overlap [start, end] → round từng PATH
  let totalExcl = 0
  for (const { periodStart, periodEnd } of periods) {
    // Bỏ qua kỳ hoàn toàn ngoài [start, end]
    if (periodEnd.isBefore(start) || periodStart.isAfter(end)) continue

    const paths = splitByDetailBoundaries(details, periodStart, periodEnd, isYearly, termMonths)
    for (const path of paths) {
      const ps = dayjs(path.startDate)
      const pe = dayjs(path.endDate)
      // Chỉ lấy PATH nằm trong [start, end]
      if (pe.isBefore(start) || ps.isAfter(end)) continue
      totalExcl += path.amount
    }
  }

  return {
    months,
    days,
    vatAmount: Math.round(amount * (vatPercent / 100)),
    amountIncludeVat: Math.round(monthlyIncl),
    totalAmount: totalExcl,
    totalAmountIncludeVat: Math.round(totalExcl * (1 + vatPercent / 100))
  }
}

/**
 * Tách kỳ [segStart, segEnd] thành các PATH theo boundary của details,
 * mỗi PATH đã được Math.round — dùng nội bộ cho calcDetailAmounts.
 */
const splitByDetailBoundaries = (
  details: any[],
  segStart: dayjs.Dayjs,
  segEnd: dayjs.Dayjs,
  isYearly: boolean,
  termMonths: number
): Array<{ startDate: dayjs.Dayjs; endDate: dayjs.Dayjs; amount: number }> => {
  const boundaries = new Set<string>()
  boundaries.add(segStart.format('YYYY-MM-DD'))
  boundaries.add(segEnd.add(1, 'day').format('YYYY-MM-DD'))
  details.forEach((d) => {
    const ds = dayjs(d.startDate).startOf('day')
    const de = dayjs(d.endDate).startOf('day').add(1, 'day')
    if (ds.isAfter(segStart) && ds.isSameOrBefore(segEnd)) boundaries.add(ds.format('YYYY-MM-DD'))
    if (de.isAfter(segStart) && de.isSameOrBefore(segEnd.add(1, 'day'))) boundaries.add(de.format('YYYY-MM-DD'))
  })
  const pts = Array.from(boundaries)
    .map((s) => dayjs(s))
    .sort((a, b) => a.diff(b))
  return pts.slice(0, -1).map((from, i) => ({
    startDate: from,
    endDate: pts[i + 1].subtract(1, 'day'),
    amount: calcScheduleAmount(from, pts[i + 1].subtract(1, 'day'), details, isYearly, termMonths)
  }))
}

/**
 * Tính tổng amount cho kỳ [start, end] inclusive.
 *
 * - Tròn kỳ (days = 0 VÀ months % termMonths = 0): months × đơn giá.
 * - Còn lại: tách theo tháng lịch (calendar month boundaries).
 */
export const calcScheduleAmount = (
  start: dayjs.Dayjs,
  end: dayjs.Dayjs,
  details: any[],
  isYearly = false,
  termMonths = 1
): number => {
  const { months, days } = calcMonthsDays(start, end)
  const isFullTerm = days === 0 && months % termMonths === 0

  if (isFullTerm) {
    let amount = 0
    for (let i = 0; i < months; i++) {
      const monthStart = start.add(i, 'month')
      const monthEnd = start.add(i + 1, 'month').subtract(1, 'day')
      const detailsAtStart = getDetailsForDate(details, monthStart)
      const allCoverFull = detailsAtStart.every((d) => dayjs(d.endDate).startOf('day').isSameOrAfter(monthEnd))
      const hasNewDetailInRange = details.some((d) => {
        const ds = dayjs(d.startDate).startOf('day')
        return ds.isAfter(monthStart) && ds.isSameOrBefore(monthEnd)
      })
      if (allCoverFull && !hasNewDetailInRange && detailsAtStart.length > 0) {
        detailsAtStart.forEach((d) => (amount += getMonthlyRate(d, isYearly)))
      } else {
        amount += calcDailySegment(details, monthStart, monthEnd, isYearly) // raw
      }
    }
    return Math.round(amount) // round 1 lần tại kỳ
  }

  // Kỳ không tròn theo năm: tính đơn giá từng ngày dựa trên số ngày trong năm
  if (isYearly) {
    return Math.round(calcDailySegmentYearly(details, start, end))
  }

  let amount = 0
  let cursor = start.clone()

  if (cursor.date() !== 1) {
    const endOfCalMonth = cursor.endOf('month').startOf('day')
    const segEnd = endOfCalMonth.isSameOrBefore(end) ? endOfCalMonth : end
    amount += calcDailySegment(details, cursor, segEnd, isYearly) // raw
    if (segEnd.isSame(end, 'day')) return Math.round(amount) // round 1 lần tại kỳ
    cursor = endOfCalMonth.add(1, 'day')
  }

  while (cursor.isSameOrBefore(end)) {
    const endOfCalMonth = cursor.endOf('month').startOf('day')
    if (endOfCalMonth.isSameOrBefore(end)) {
      const detailsAtCursor = getDetailsForDate(details, cursor)
      const allCoverFull = detailsAtCursor.every((d) => dayjs(d.endDate).startOf('day').isSameOrAfter(endOfCalMonth))
      const hasNewDetailInRange = details.some((d) => {
        const ds = dayjs(d.startDate).startOf('day')
        return ds.isAfter(cursor) && ds.isSameOrBefore(endOfCalMonth)
      })
      if (allCoverFull && !hasNewDetailInRange && detailsAtCursor.length > 0) {
        detailsAtCursor.forEach((d) => (amount += getMonthlyRate(d, isYearly)))
      } else {
        amount += calcDailySegment(details, cursor, endOfCalMonth, isYearly) // raw
      }
      cursor = endOfCalMonth.add(1, 'day')
    } else {
      amount += calcDailySegment(details, cursor, end, isYearly) // raw
      break
    }
  }

  return Math.round(amount) // round 1 lần tại kỳ
}

// ─── Schedule generation ──────────────────────────────────────────────────────

/**
 * Lấy leaseAgreementDetailId cho đoạn [segStart, segEnd]
 */
const getItemIdForDate = (details: any[], segStart: dayjs.Dayjs, segEnd: dayjs.Dayjs): number | undefined => {
  const overlapping = details.filter((d: any) => {
    const ds = dayjs(d.startDate).startOf('day')
    const de = dayjs(d.endDate).startOf('day')
    return segEnd.isSameOrBefore(de) && segStart.isSameOrAfter(ds)
  })
  return overlapping[0]?.id
}

/**
 * Tách đoạn [segStart, segEnd] thành các sub-kỳ theo boundary của details.
 * Nếu 1 kỳ span nhiều detail → tách thành N item đồng cấp.
 */
const splitByDetails = (
  details: any[],
  segStart: dayjs.Dayjs,
  segEnd: dayjs.Dayjs,
  isYearly = false,
  unitId?: number,
  termMonths = 1
): Array<{
  startDate: string
  endDate: string
  month: number
  day: number
  amount: number
  feeTypeId: number
  unitId: number | undefined
  leaseAgreementDetailId: number | undefined
  feeTypeDetailId: number | undefined
}> => {
  const boundaries = new Set<string>()
  boundaries.add(segStart.format('YYYY-MM-DD'))
  boundaries.add(segEnd.add(1, 'day').format('YYYY-MM-DD'))

  details.forEach((d) => {
    const ds = dayjs(d.startDate).startOf('day')
    const de = dayjs(d.endDate).startOf('day').add(1, 'day')
    if (ds.isAfter(segStart) && ds.isSameOrBefore(segEnd)) boundaries.add(ds.format('YYYY-MM-DD'))
    if (de.isAfter(segStart) && de.isSameOrBefore(segEnd.add(1, 'day'))) boundaries.add(de.format('YYYY-MM-DD'))
  })

  const sortedPoints = Array.from(boundaries)
    .map((s) => dayjs(s))
    .sort((a, b) => a.diff(b))

  return sortedPoints.slice(0, -1).map((from, i) => {
    const to = sortedPoints[i + 1].subtract(1, 'day')
    const { months, days } = calcMonthsDays(from, to)
    return {
      startDate: from.toISOString(),
      endDate: to.toISOString(),
      month: months,
      day: days,
      amount: calcScheduleAmount(from, to, details, isYearly, termMonths),
      feeTypeId: details[0].feeTypeId,
      unitId,
      leaseAgreementDetailId: getItemIdForDate(details, from, to),
      feeTypeDetailId: getDetailsForDate(details, from)[0]?.feeTypeDetailId
    }
  })
}

/**
 * Generate payment schedule cho 1 feeType.
 * Kỳ đầu đặc biệt: commencementDate → paymentDate.
 * Các kỳ tiếp theo: mỗi kỳ = termMonths tháng.
 *
 * Lưu ý: start thực tế = max(commencementDate, min(details[].startDate))
 * để không sinh kỳ trước ngày bắt đầu tính phí thực tế.
 */
export const generateSchedule = (
  details: any[],
  commencementDate: string,
  expiryDate: string,
  paymentTerm: number,
  paymentDate?: string,
  unitId?: number,
  startPeriodIndex = 1
): any[] => {
  if (!details.length) return []

  const termMonths = resolveTermMonths(paymentTerm)
  const isYearly = paymentTerm === AppConsts.contractOfficeTimeEnum.YEAR

  const contractStart = dayjs(commencementDate).startOf('day')
  // Ngày bắt đầu tính phí thực tế = ngày startDate nhỏ nhất trong details
  const detailsEarliestStart = details.reduce((min, d) => {
    const ds = dayjs(d.startDate).startOf('day')
    return ds.isBefore(min) ? ds : min
  }, dayjs(details[0].startDate).startOf('day'))
  // Không sinh kỳ trước ngày bắt đầu tính phí, nhưng cũng không trước commencementDate
  const start = detailsEarliestStart.isAfter(contractStart) ? detailsEarliestStart : contractStart

  const end = dayjs(expiryDate).startOf('day')
  const pDate = paymentDate ? dayjs(paymentDate).startOf('day') : null

  const result: any[] = []
  let periodIndex = startPeriodIndex

  const pushItems = (items: any[]) => {
    if (items.length === 1) {
      result.push({ ...items[0], name: `PERIOD_${periodIndex}` })
    } else {
      items.forEach((item, i) => {
        result.push({ ...item, name: `PERIOD_${periodIndex}_PATH_${i + 1}` })
      })
    }
    periodIndex++
  }

  const idealPeriods = getIdealPeriods(start, end, termMonths, pDate)

  for (const ideal of idealPeriods) {
    const intersectionStart = ideal.start
    const intersectionEnd = ideal.end.isBefore(end) ? ideal.end : end
    if (intersectionStart.isSameOrBefore(intersectionEnd)) {
      const items = splitByDetails(details, intersectionStart, intersectionEnd, isYearly, unitId, termMonths)
      pushItems(items)
    }
  }

  return result
}
