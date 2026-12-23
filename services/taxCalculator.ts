// Shared annual income-tax calculation for HR tax screens.
// Slabs come from Tax Regime Configuration (tax_configurations) when available.

export type TaxRegime = 'OLD' | 'NEW';

export interface TaxSlab {
    from: number;          // lower bound (exclusive), e.g. 400000
    to: number | null;     // upper bound (inclusive); null = no limit
    rate: number;          // percent
}

export interface DeductionItem {
    section: string;       // e.g. 80C, 80D, 80CCD(1B), 80CCD(2), 24(b), HRA
    amount: number;
}

export interface TaxBreakdown {
    grossAnnual: number;
    standardDeduction: number;
    deductions: number;
    taxableIncome: number;
    slabTax: number;
    rebate: number;
    cess: number;
    totalTax: number;
}

export const DEFAULT_SLABS: Record<TaxRegime, TaxSlab[]> = {
    NEW: [
        { from: 0, to: 400000, rate: 0 },
        { from: 400000, to: 800000, rate: 5 },
        { from: 800000, to: 1200000, rate: 10 },
        { from: 1200000, to: 1600000, rate: 15 },
        { from: 1600000, to: 2000000, rate: 20 },
        { from: 2000000, to: 2400000, rate: 25 },
        { from: 2400000, to: null, rate: 30 },
    ],
    OLD: [
        { from: 0, to: 250000, rate: 0 },
        { from: 250000, to: 500000, rate: 5 },
        { from: 500000, to: 1000000, rate: 20 },
        { from: 1000000, to: null, rate: 30 },
    ],
};

export const STANDARD_DEDUCTION: Record<TaxRegime, number> = { OLD: 50000, NEW: 75000 };

// Yearly caps per section (old regime). Sections not listed are taken as declared.
export const SECTION_CAPS: Record<string, number> = {
    '80C': 150000,          // 80C + 80CCC + 80CCD(1) together (80CCE limit)
    '80CCD(1B)': 50000,
    '80D': 75000,
    '24(b)': 200000,
    '80TTA': 10000,
};

// Only these deductions are allowed in the new regime.
const NEW_REGIME_SECTIONS = new Set(['80CCD(2)']);

// Rebate u/s 87A
const REBATE = {
    NEW: { incomeLimit: 1200000, maxRebate: 60000 },
    OLD: { incomeLimit: 500000, maxRebate: 12500 },
};

const CESS_RATE = 0.04;

/** Rows from tax_configurations (slab_from 400001 style) to TaxSlab[]. */
export const slabsFromConfigRows = (rows: { slab_from: number; slab_to: number | null; rate: number }[]): TaxSlab[] =>
    [...rows]
        .sort((a, b) => Number(a.slab_from) - Number(b.slab_from))
        .map(r => {
            const from = Number(r.slab_from) || 0;
            return {
                from: from > 0 && from % 10 === 1 ? from - 1 : from,
                to: r.slab_to === null || r.slab_to === undefined ? null : Number(r.slab_to),
                rate: Number(r.rate) || 0,
            };
        });

export const allowedDeductions = (items: DeductionItem[], regime: TaxRegime): number => {
    const bySection: Record<string, number> = {};
    items.forEach(i => {
        if (regime === 'NEW' && !NEW_REGIME_SECTIONS.has(i.section)) return;
        bySection[i.section] = (bySection[i.section] || 0) + Math.max(0, i.amount || 0);
    });
    return Object.entries(bySection).reduce((sum, [section, amount]) => {
        const cap = regime === 'OLD' ? SECTION_CAPS[section] : undefined;
        return sum + (cap !== undefined ? Math.min(amount, cap) : amount);
    }, 0);
};

export const slabTax = (taxable: number, slabs: TaxSlab[]): number =>
    slabs.reduce((tax, s) => {
        const upper = s.to === null ? taxable : Math.min(taxable, s.to);
        const inSlab = Math.max(0, upper - s.from);
        return tax + (inSlab * s.rate) / 100;
    }, 0);

export const computeAnnualTax = (params: {
    grossAnnual: number;
    regime: TaxRegime;
    deductions: DeductionItem[];
    slabs?: TaxSlab[];
}): TaxBreakdown => {
    const { grossAnnual, regime } = params;
    const slabs = params.slabs && params.slabs.length > 0 ? params.slabs : DEFAULT_SLABS[regime];
    const standardDeduction = Math.min(STANDARD_DEDUCTION[regime], grossAnnual);
    const deductions = allowedDeductions(params.deductions, regime);
    const taxableIncome = Math.max(0, Math.round(grossAnnual - standardDeduction - deductions));
    const baseTax = slabTax(taxableIncome, slabs);

    const r = REBATE[regime];
    let rebate = 0;
    if (taxableIncome <= r.incomeLimit) {
        rebate = Math.min(baseTax, r.maxRebate);
    } else if (regime === 'NEW') {
        // Marginal relief: tax cannot exceed the income above the rebate limit.
        rebate = Math.max(0, baseTax - (taxableIncome - r.incomeLimit));
    }

    const afterRebate = Math.max(0, baseTax - rebate);
    const cess = Math.round(afterRebate * CESS_RATE);
    return {
        grossAnnual,
        standardDeduction,
        deductions,
        taxableIncome,
        slabTax: Math.round(baseTax),
        rebate: Math.round(rebate),
        cess,
        totalTax: Math.round(afterRebate + cess),
    };
};
