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
        () => getFederalTaxTableForPaycheck("2027-01-08"),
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