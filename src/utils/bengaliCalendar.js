export const BENGALI_MONTHS = [
  { index: 0, en: 'Boishakh', bn: 'বৈশাখ', days: 31 },
  { index: 1, en: 'Jyoishtho', bn: 'জ্যৈষ্ঠ', days: 31 },
  { index: 2, en: 'Asharh', bn: 'আষাঢ়', days: 31 },
  { index: 3, en: 'Shrabon', bn: 'শ্রাবণ', days: 31 },
  { index: 4, en: 'Bhadro', bn: 'ভাদ্র', days: 31 },
  { index: 5, en: 'Ashwin', bn: 'আশ্বিন', days: 30 },
  { index: 6, en: 'Kartik', bn: 'কার্তিক', days: 30 },
  { index: 7, en: 'Ogrohayon', bn: 'অগ্রহায়ণ', days: 30 },
  { index: 8, en: 'Poush', bn: 'পৌষ', days: 30 },
  { index: 9, en: 'Magh', bn: 'মাঘ', days: 30 },
  { index: 10, en: 'Falgun', bn: 'ফাল্গুন', days: 30 },
  { index: 11, en: 'Choitro', bn: 'চৈত্র', days: 30 },
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(value) {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

function isGregorianLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function gregorianToBengali(inputDate = new Date()) {
  const d = new Date(inputDate);
  if (Number.isNaN(d.getTime())) return null;

  const gYear = d.getFullYear();
  const gMonth = d.getMonth();
  const gDay = d.getDate();

  const pohelaThisYear = new Date(gYear, 3, 14);
  const currentMidnight = new Date(gYear, gMonth, gDay);

  let bnYear;
  let startOfBnYear;
  let leapYearForFalgun;

  if (currentMidnight >= pohelaThisYear) {
    bnYear = gYear - 593;
    startOfBnYear = pohelaThisYear;
    leapYearForFalgun = isGregorianLeapYear(gYear + 1);
  } else {
    bnYear = gYear - 594;
    startOfBnYear = new Date(gYear - 1, 3, 14);
    leapYearForFalgun = isGregorianLeapYear(gYear);
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  let remainingDays = Math.round((currentMidnight - startOfBnYear) / msPerDay);

  let monthIndex = 0;
  for (let i = 0; i < BENGALI_MONTHS.length; i++) {
    let monthDays = BENGALI_MONTHS[i].days;
    if (i === 10 && leapYearForFalgun) monthDays = 31;
    if (remainingDays < monthDays) {
      monthIndex = i;
      break;
    }
    remainingDays -= monthDays;
  }

  const bnDay = remainingDays + 1;
  const monthMeta = BENGALI_MONTHS[monthIndex];
  const monthSerial = bnYear * 12 + monthIndex;

  return {
    year: bnYear,
    monthIndex,
    day: bnDay,
    monthSerial,
    monthNameEn: monthMeta.en,
    monthNameBn: monthMeta.bn,
    formattedEn: `${bnDay} ${monthMeta.en} ${bnYear}`,
    formattedBn: `${toBengaliDigits(bnDay)} ${monthMeta.bn} ${toBengaliDigits(bnYear)}`,
  };
}

export function calculateBengaliInterest({
  remainingPrincipal,
  monthlyInterestRate,
  pledgeDate,
  paidThroughMonthSerial = null,
  asOfDate = new Date(),
}) {
  const principal = Math.max(0, Number(remainingPrincipal) || 0);
  const rate = Math.max(0, Number(monthlyInterestRate) || 0);

  const pledgeBn = gregorianToBengali(pledgeDate);
  const evalBn = gregorianToBengali(asOfDate);
  if (!pledgeBn || !evalBn) {
    return { billableMonths: 0, accruedInterest: 0, totalPayable: principal, inGracePeriod: false };
  }

  const effectivePaidThrough =
    paidThroughMonthSerial !== null && paidThroughMonthSerial !== undefined
      ? Number(paidThroughMonthSerial)
      : pledgeBn.monthSerial - 1;

  let billableMonths = 0;
  let inGracePeriod = false;

  if (evalBn.monthSerial > effectivePaidThrough) {
    const fullPriorMonths = Math.max(0, evalBn.monthSerial - 1 - effectivePaidThrough);
    const isInitialPledgeMonth =
      evalBn.monthSerial === pledgeBn.monthSerial && effectivePaidThrough < pledgeBn.monthSerial;

    let currentMonthCharge = 0;
    if (isInitialPledgeMonth) {
      currentMonthCharge = 1;
    } else if (evalBn.day >= 17) {
      currentMonthCharge = 1;
    } else {
      inGracePeriod = true;
    }
    billableMonths = fullPriorMonths + currentMonthCharge;
  }

  const monthlyInterestAmount = (principal * rate) / 100;
  const accruedInterest = Math.round(billableMonths * monthlyInterestAmount * 100) / 100;

  return {
    pledgeBengaliDate: pledgeBn,
    evalBengaliDate: evalBn,
    billableMonths,
    inGracePeriod,
    monthlyInterestAmount: Math.round(monthlyInterestAmount * 100) / 100,
    accruedInterest,
    totalPayable: Math.round((principal + accruedInterest) * 100) / 100,
  };
}
