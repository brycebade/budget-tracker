import test from "node:test"
import assert from "node:assert/strict"

import {
    estimatePaycheckWithFica,
    estimateAdvancedPaycheckWithFica,
    estimateAdvancedPaycheck
} from "../utils/paycheckEstimate.js"

test("estimates an advanced paycheck with deductions and FICA", () => {
    const result = estimateAdvancedPaycheckWithFica(
        [
            {
                hourlyRate: 20,
                earnings: [
                    {
                        kind: "worked",
                        earningType: "regular",
                        hours: 40
                    },
                    {
                        kind: "worked",
                        earningType: "overtime",
                        payType: "overtime",
                        hours: 10
                    },
                    {
                        kind: "fixed",
                        earningType: "on_call",
                        amount: 100,
                        includeInRegularRate: true
                    }
                ]
            },
            {
                hourlyRate: 20,
                earnings: [
                    {
                        kind: "worked",
                        earningType: "regular",
                        hours: 30
                    },
                    {
                        kind: "paid_leave",
                        earningType: "vacation",
                        hours: 4
                    }
                ]
            }
        ],
        [
            {
                name: "Retirement",
                method: "percentage",
                value: 2,
                calculation_basis: "eligible_earnings",
                excluded_earning_types: ["on_call"],
                rounding_method: "up",
                reduces_federal_taxable_wages: true,
                reduces_state_taxable_wages: true
            },
            {
                name: "Medical Insurance",
                method: "fixed",
                value: 100,
                reduces_federal_taxable_wages: true,
                reduces_state_taxable_wages: true,
                reduces_fica_taxable_wages: true
            }
        ],
        {
            taxYear: 2026
        }
    )

    assert.equal(result.grossPay, 1890)
    assert.equal(result.totalDeductions, 135.80)
    assert.equal(result.netPay, 1754.20)
    assert.equal(result.taxableWages.federalTaxableWages, 1754.20)
    assert.equal(result.taxableWages.ficaTaxableWages, 1790)
    assert.equal(result.ficaWithholding.socialSecurity, 110.98)
    assert.equal(result.ficaWithholding.medicare, 25.96)
    assert.equal(result.estimatedNetAfterFica, 1617.26)
})

test("preserves the existing simple paycheck estimator", () => {
    const result = estimatePaycheckWithFica(
        {
            regularHours: 80,
            overtimeHours: 0,
            hourlyRate: 20
        },
        [
            {
                name: "Medical Insurance",
                method: "fixed",
                value: 100,
                reduces_federal_taxable_wages: true,
                reduces_state_taxable_wages: true,
                reduces_fica_taxable_wages: true
            }
        ],
        {
            taxYear: 2026
        }
    )

    assert.equal(result.grossPay, 1600)
    assert.equal(result.totalDeductions, 100)
    assert.equal(result.netPay, 1500)
    assert.equal(result.ficaWithholding.totalFica, 114.75)
    assert.equal(result.estimatedNetAfterFica, 1385.25)
})

test("calculates an advanced paycheck with all withholding", () => {
    const result = estimateAdvancedPaycheck(
        [
            {
                hourlyRate: 20,
                earnings: [
                    {
                        kind: "worked",
                        earningType: "regular",
                        hours: 40
                    }
                ]
            },
            {
                hourlyRate: 20,
                earnings: [
                    {
                        kind: "worked",
                        earningType: "regular",
                        hours: 40
                    }
                ]
            }
        ],
        [
            {
                name: "Medical Insurance",
                method: "fixed",
                value: 100,
                reduces_federal_taxable_wages: true,
                reduces_state_taxable_wages: true,
                reduces_fica_taxable_wages: true
            }
        ],
        {
            paycheckDate: "2026-12-18",
            payPeriodsPerYear: 26,
            federalOptions: {
                filingStatus: "single_or_married_separately"
            },
            missouriOptions: {
                filingStatus: "single"
            }
        }
    )

    assert.equal(result.grossPay, 1600)
    assert.equal(result.totalDeductions, 100)
    assert.equal(result.ficaWithholding.totalFica, 114.75)
    assert.equal(result.automaticFederalWithholding, 96.15)
    assert.equal(result.automaticMissouriWithholding, 34)
    assert.equal(result.estimatedFinalNetPay, 1255.10)
})

test("prevents duplicate withholding with manual tax overrides", () => {
    const result = estimateAdvancedPaycheck(
        [
            {
                hourlyRate: 20,
                earnings: [
                    {
                        kind: "worked",
                        earningType: "regular",
                        hours: 40
                    }
                ]
            },
            {
                hourlyRate: 20,
                earnings: [
                    {
                        kind: "worked",
                        earningType: "regular",
                        hours: 40
                    }
                ]
            }
        ],
        [
            {
                name: "Medical Insurance",
                method: "fixed",
                value: 100,
                reduces_federal_taxable_wages: true,
                reduces_state_taxable_wages: true,
                reduces_fica_taxable_wages: true
            },
            {
                name: "Federal Income Tax",
                category: "tax",
                tax_type: "federal_income",
                method: "fixed",
                value: 80
            },
            {
                name: "Missouri Income Tax",
                category: "tax",
                tax_type: "state_income",
                method: "fixed",
                value: 30
            },
            {
                name: "Social Security",
                category: "tax",
                tax_type: "social_security",
                method: "fixed",
                value: 90
            },
            {
                name: "Inactive Medicare Override",
                category: "tax",
                tax_type: "medicare",
                method: "fixed",
                value: 25,
                active: false
            }
        ],
        {
            paycheckDate: "2026-12-18",
            payPeriodsPerYear: 26
        }
    )

    assert.equal(result.grossPay, 1600)
    assert.equal(result.totalDeductions, 300)
    assert.equal(result.automaticFederalWithholding, 0)
    assert.equal(result.automaticMissouriWithholding, 0)
    assert.equal(result.automaticFicaApplied.socialSecurity, 0)
    assert.equal(result.automaticFicaApplied.medicare, 21.75)
    assert.equal(result.estimatedFinalNetPay, 1278.25)
})

test("calculates a complete 2027 paycheck", () => {
    const workweeks = [
        {
            hourlyRate: 20,
            earnings: [
                {
                    kind: "worked",
                    earningType: "regular",
                    hours: 40
                }
            ]
        },
        {
            hourlyRate: 20,
            earnings: [
                {
                    kind: "worked",
                    earningType: "regular",
                    hours: 40
                }
            ]
        }
    ]

    const deductions = [
        {
            name: "Medical Insurance",
            method: "fixed",
            value: 100,
            reduces_federal_taxable_wages: true,
            reduces_state_taxable_wages: true,
            reduces_fica_taxable_wages: true
        }
    ]

    const options = {
        paycheckDate: "2027-01-08",
        payPeriodsPerYear: 26,
        federalOptions: {
            filingStatus: "single_or_married_separately"
        },
        missouriOptions: {
            filingStatus: "single"
        }
    }

    const result = estimateAdvancedPaycheck(
        workweeks,
        deductions,
        options
    )

    assert.equal(result.grossPay, 1600)
    assert.equal(result.totalDeductions, 100)
    assert.equal(result.automaticFicaApplied.socialSecurity, 93)
    assert.equal(result.automaticFicaApplied.medicare, 21.75)
    assert.equal(result.automaticFederalWithholding, 93.54)
    assert.equal(result.automaticMissouriWithholding, 33)
    assert.equal(result.estimatedFinalNetPay, 1258.71)
})