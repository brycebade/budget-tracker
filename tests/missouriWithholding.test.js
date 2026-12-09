import test from "node:test"
import assert from "node:assert/strict"

import { calculateMissouriWithholdingPerPaycheck } from "../utils/missouriWithholding.js"

test("2026 Missouri official withholding example", () => {
    const result = calculateMissouriWithholdingPerPaycheck(
        35000 / 12,
        "2026-12-18",
        {
            filingStatus: "married_spouse_works",
            payPeriodsPerYear: 12
        }
    )

    assert.equal(result.taxYear, 2026)
    assert.equal(result.standardDeduction, 16100)
    assert.equal(result.taxableAnnualWages, 18900)
    assert.equal(result.annualWithholding, 707.81)
    assert.equal(result.missouriWithholding, 59)
})

test("2027 Missouri official withholding example", () => {
    const result = calculateMissouriWithholdingPerPaycheck(
        35000 / 12,
        "2027-01-15",
        {
            filingStatus: "married_spouse_works",
            payPeriodsPerYear: 12
        }
    )

    assert.equal(result.taxYear, 2027)
    assert.equal(result.standardDeduction, 16600)
    assert.equal(result.taxableAnnualWages, 18400)
    assert.equal(result.annualWithholding, 679.83)
    assert.equal(result.missouriWithholding, 57)
})

test("2027 biweekly withholding uses 26 pay periods", () => {
    const result = calculateMissouriWithholdingPerPaycheck(
        35000 / 26,
        "2027-01-15",
        {
            filingStatus: "married_spouse_works",
            payPeriodsPerYear: 26
        }
    )

    assert.equal(result.missouriWithholding, 26)
})

test("Wages below standard deduction have zero withholding", () => {
    const result = calculateMissouriWithholdingPerPaycheck(
        1000,
        "2027-01-15",
        {
            filingStatus: "single",
            payPeriodsPerYear: 12
        }
    )

    assert.equal(result.taxableAnnualWages, 0)
    assert.equal(result.missouriWithholding, 0)
})

test("2027 first tax bracket boundary", () => {
    const result = calculateMissouriWithholdingPerPaycheck(
        19384 / 12,
        "2027-01-15",
        {
            filingStatus: "single",
            payPeriodsPerYear: 12
        }
    )

    assert.equal(result.taxableAnnualWages, 2784)
    assert.equal(result.annualWithholding, 28)
    assert.equal(result.missouriWithholding, 2)
})

test("Rejects unsupported tax years", () => {
    assert.throws(() => {
        calculateMissouriWithholdingPerPaycheck(
            2000,
            "2028-01-15",
            {
                filingStatus: "single",
                payPeriodsPerYear: 26
            }
        )
    }, /Missouri withholding table for 2028 is not available/)
})

test("Rejects invalid paycheck dates", () => {
    assert.throws(() => {
        calculateMissouriWithholdingPerPaycheck(
            2000,
            "2027-02-30",
            {
                filingStatus: "single",
                payPeriodsPerYear: 26
            }
        )
    }, /Invalid paycheck date/)
})

test("Rejects invalid filing statuses", () => {
    assert.throws(() => {
        calculateMissouriWithholdingPerPaycheck(
            2000,
            "2027-01-15",
            {
                filingStatus: "Invalid_status",
                payPeriodsPerYear: 26
            }
        )
    }, /Invalid Missouri filing status/)
})

test("Rejects negative taxable wages", () => {
    assert.throws(() => {
        calculateMissouriWithholdingPerPaycheck(
            -100,
            "2027-01-15",
            {
                filingStatus: "single",
                payPeriodsPerYear: 26
            }
        )
    }, /Invalid Missouri taxable wages/)
})

test("Adds Missouri MO W-4 Line 2 withholding", () => {
    const result = calculateMissouriWithholdingPerPaycheck(
        35000 / 12,
        "2027-01-15",
        {
            filingStatus: "married_spouse_works",
            payPeriodsPerYear: 12,
            additionalWithholding: 15
        }
    )

    assert.equal(result.baseWithholding, 57)
    assert.equal(result.additionalWithholding, 15)
    assert.equal(result.missouriWithholding, 72)
})

test("Rejects negative additional withholding", () => {
    assert.throws(() => {
        calculateMissouriWithholdingPerPaycheck(
            35000 / 12,
            "2027-01-15",
            {
                filingStatus: "married_spouse_works",
                payPeriodsPerYear: 12,
                additionalWithholding: -10
            }
        )
    }, /Invalid Missouri additional withholding/)
})

test("Reduced withholding replaces standard withholding", () => {
    const result = calculateMissouriWithholdingPerPaycheck(
        35000 / 12,
        "2027-01-15",
        {
            filingStatus: "married_spouse_works",
            payPeriodsPerYear: 12,
            reducedWithholding: 25
        }
    )

    assert.equal(result.baseWithholding, 57)
    assert.equal(result.missouriWithholding, 25)
})

test("Allows an explicit zero withholding override", () => {
    const result = calculateMissouriWithholdingPerPaycheck(
        35000 / 12,
        "2027-01-15",
        {
            filingStatus: "married_spouse_works",
            payPeriodsPerYear: 12,
            reducedWithholding: 0
        }
    )

    assert.equal(result.missouriWithholding, 0)
})

test("Exempt employees have zero withholding", () => {
    const result = calculateMissouriWithholdingPerPaycheck(
        35000 / 12,
        "2027-01-15",
        {
            filingStatus: "married_spouse_works",
            payPeriodsPerYear: 12,
            exemptFromWithholding: true
        }
    )

    assert.equal(result.missouriWithholding, 0)
})

test("Rejects negative reduced withholding", () => {
    assert.throws(() => {
        calculateMissouriWithholdingPerPaycheck(
            2000,
            "2027-01-15",
            {
                filingStatus: "single",
                reducedWithholding: -10
            }
        )
    }, /Invalid Missouri reduced withholding/)
})

test("Rejects conflicting withholding adjustments", () => {
    assert.throws(() => {
        calculateMissouriWithholdingPerPaycheck(
            2000,
            "2027-01-15",
            {
                filingStatus: "single",
                additionalWithholding: 15,
                reducedWithholding: 25
            }
        )
    }, /Cannot combine additional and reduced Missouri withholding/)
})