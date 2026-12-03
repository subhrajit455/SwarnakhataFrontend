import React from 'react';

/**
 * Deterministic deterministic SVG barcode renderer (Code-style bar pattern)
 * suitable for thermal sticker printing & scanner/text lookup.
 */
export function BarcodeSvg({ value = 'SK202600001', height = 44 }) {
  const chars = String(value).split('');
  const bars = [];
  let x = 6;

  // Start guard
  bars.push({ x, w: 2 });
  x += 4;
  bars.push({ x, w: 1 });
  x += 3;

  chars.forEach((ch) => {
    const code = ch.charCodeAt(0);
    for (let bit = 0; bit < 5; bit++) {
      const w = ((code >> bit) & 1) === 1 ? 3 : 1.5;
      bars.push({ x, w });
      x += w + 2;
    }
  });

  // End guard
  bars.push({ x, w: 2 });
  x += 4;
  bars.push({ x, w: 2 });
  x += 6;

  return (
    <div className="inline-flex flex-col items-center bg-white p-2 border border-slate-300 rounded">
      <svg width={x} height={height} viewBox={`0 0 ${x} ${height}`} className="block">
        <rect x="0" y="0" width={x} height={height} fill="#ffffff" />
        {bars.map((b, i) => (
          <rect key={i} x={b.x} y={2} width={b.w} height={height - 4} fill="#0f172a" />
        ))}
      </svg>
      <span className="text-[11px] font-mono font-bold tracking-widest text-slate-900 mt-1">
        {value}
      </span>
    </div>
  );
}

export function PrintableLoanReceipt({ loan, lang = 'en' }) {
  if (!loan) return null;
  const isBn = lang === 'bn';
  const totalWeight = (loan.ornaments || []).reduce((s, o) => s + Number(o.netWeightGrams || 0), 0);

  return (
    <div className="bg-white border-2 border-amber-800 rounded-xl p-6 max-w-xl mx-auto shadow-sm print:shadow-none print:border-black">
      <div className="flex items-start justify-between border-b border-amber-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-amber-900">
            {isBn ? 'স্বর্ণখাতা গোল্ড লোন' : 'SwarnaKhata Gold Loan'}
          </h2>
          <p className="text-xs text-slate-600">
            {isBn ? 'বন্ধকী রসিদ ও প্যাকেট লেবেল' : 'Official Pledge Receipt & Packet Label'}
          </p>
        </div>
        <BarcodeSvg value={loan.packetBarcode} />
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm mt-4">
        <div>
          <span className="text-slate-500 text-xs block">{isBn ? 'ঋণ নম্বর' : 'Loan No.'}</span>
          <span className="font-bold">{loan.loanNumber}</span>
        </div>
        <div>
          <span className="text-slate-500 text-xs block">{isBn ? 'তারিখ (বাংলা)' : 'Bengali Panjika Date'}</span>
          <span className="font-bold">
            {isBn ? loan.pledgeBengaliDate?.formattedBn : loan.pledgeBengaliDate?.formattedEn}
          </span>
        </div>
        <div>
          <span className="text-slate-500 text-xs block">{isBn ? 'গ্রাহকের নাম' : 'Borrower'}</span>
          <span className="font-semibold">{loan.customer?.name}</span>
        </div>
        <div>
          <span className="text-slate-500 text-xs block">{isBn ? 'মোবাইল' : 'Mobile'}</span>
          <span className="font-semibold">{loan.customer?.mobile}</span>
        </div>
        <div>
          <span className="text-slate-500 text-xs block">{isBn ? 'আসল টাকা' : 'Principal Amount'}</span>
          <span className="font-bold text-amber-900">₹{Number(loan.principalAmount).toLocaleString('en-IN')}</span>
        </div>
        <div>
          <span className="text-slate-500 text-xs block">{isBn ? 'মাসিক সুদ' : 'Monthly Interest'}</span>
          <span className="font-semibold">{loan.monthlyInterestRate}% / {isBn ? 'মাস' : 'month'}</span>
        </div>
        <div>
          <span className="text-slate-500 text-xs block">{isBn ? 'মোট নিট ওজন' : 'Total Net Weight'}</span>
          <span className="font-semibold">{totalWeight.toFixed(3)} g</span>
        </div>
        <div>
          <span className="text-slate-500 text-xs block">{isBn ? 'হেফাজত' : 'Custody'}</span>
          <span className="font-semibold">
            {loan.custody?.locationType === 'MAHAJAN'
              ? `Mahajan: ${loan.custody.mahajanName}`
              : `Locker: ${loan.custody?.lockerNumber || 'L-01'}`}
          </span>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-600">
        {isBn
          ? 'নিয়ম: বন্ধকের মাসে ১ মাস সুদ। পরবর্তী মাসে ১–১৬ তারিখ গ্রেস পিরিয়ড, ১৭ তারিখ থেকে পরবর্তী মাসের সুদ যুক্ত হবে।'
          : 'Rule: 1 full month interest in pledge month. Subsequent months: 1st–16th grace period; 17th+ adds next month interest.'}
      </div>
    </div>
  );
}
