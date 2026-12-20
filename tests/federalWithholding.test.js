import test from "node:test"
import assert from "node:assert/strict"

import {
    calculateAdjustedAnnualFederalWages,
    calculateFederalAnnualWithholding,
    calculateFederalWithholdingPerPaycheck
} from "../utils/taxCalculations.js"

import { getFederalTaxTableForPaycheck } from "../utils/taxTables/index.js"

const paycheckDate = "2026-12-25"

// Test all six withholding schedules
const scheduleTests = [
    ["single_or_married_separately", false, 4852],
    ["married_filing_jointly", false, 3188],
    ["head_of_household", false, 3780],
    ["single_or_married_separately", true, 6585],
    ["married_filing_jointly", true, 3820],
    ["head_of_household", true, 4794]
]

for (const [filingStatus, step2Checked, expected] of scheduleTests) {
    test(`${filingStatus}, Step 2: ${step2Checked}`, () => {
        const result = calculateFederalAnnualWithholding(50000, paycheckDate, { filingStatus, step2Checked })

        assert.equal(result, expected)
    })
}

// Test tax bracket boundaries
test("Federal bracket boundaries", () => {
    assert.equal(calculateFederalAnnualWithholding(7500, paycheckDate), 0)
    assert.equal(calculateFederalAnnualWithholding(19900, paycheckDate), 1240)
    assert.equal(calculateFederalAnnualWithholding(57900, paycheckDate), 5800)
})

test("Adjusted annual wages", () => {
    assert.equal(calculateAdjustedAnnualFederalWages(1674.46, paycheckDate), 34935.96)
    assert.equal(calculateAdjustedAnnualFederalWages(1674.46, paycheckDate, { step2Checked: true }), 43535.96)
})

// Test Credits and additional withholding
test("W-4 credits and extra withholding", () => {
    const result = calculateFederalWithholdingPerPaycheck(
        1674.46,
        paycheckDate,
        {
            step3Credits: 520,
            additionalWithholding: 15
        }
    )

    assert.equal(result.federalWithholding, 112.09)
})

// Credits cannot make withholding negative
test("Federal withholding cannot be negative", () => {
    const result = calculateFederalWithholdingPerPaycheck(
        1674.46,
        paycheckDate,
        {
            step3Credits: 100000,
            additionalWithholding: 15
        }
    )

    assert.equal(result.federalWithholding, 15)
})

// Unsupported years must be rejected
test("Unsupported tax year", () => {
    assert.throws(
        () => getFederalTaxTableForPaycheck("2028-01-07"),
        /not available/
    )
})

// Invalid paycheck dates must be rejected
test("Invalid paycheck date", () => {
    assert.throws(
        () => getFederalTaxTableForPaycheck("2026-02-30"),
        /Invalid paycheck date/
    )
})

const scheduleTests2027 = [
    ["single_or_married_separately", false, 4784],
    ["married_filing_jointly", false, 3052],
    ["head_of_household", false, 3676],
    ["single_or_married_separately", true, 6444.64],
    ["married_filing_jointly", true, 3752],
    ["head_of_household", true, 4593.14]
]

for (const [filingStatus, step2Checked, expected] of scheduleTests2027) {
    test(`2027 ${filingStatus}, Step 2: ${step2Checked}`, () => {
        const result = calculateFederalAnnualWithholding(
            50000,
            "2027-01-08",
            { filingStatus, step2Checked }
        )

        assert.equal(result, expected)
    })
}

test("selects federal withholding by paycheck year", () => {
    const result2026 = calculateFederalWithholdingPerPaycheck(
        1674.46,
        "2026-12-31"
    )

    const result2027 = calculateFederalWithholdingPerPaycheck(
        1674.46,
        "2027-01-01"
    )

    assert.equal(result2026.federalWithholding, 117.09)
    assert.equal(result2027.federalWithholding, 114.47)
})