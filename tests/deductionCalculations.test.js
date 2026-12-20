import test from "node:test"
import assert from "node:assert/strict"

import {
    calculateDeductionAmount,
    calculatePaycheckDeductions,
} from "../utils/deductionCalculations.js"
import { calculateAdvancedGrossPay } from "../utils/advancedPaycheckCalculations.js"
import { calculatePayrollTaxEstimate } from "../utils/taxCalculations.js"

test("calculates a fixed deduction", () => {
    const result = calculateDeductionAmount(2000, {
        method: "fixed",
        value: 125
    })

    assert.equal(result, 125)
})

test("calculates a percentage of gross pay", () => {
    const result = calculateDeductionAmount(2000, {
        method: "percentage",
        value: 3
    })

    assert.equal(result, 60)
})

test("rounds percentage deductions to the nearest cent", () => {
    const result = calculateDeductionAmount(1234.56, {
        method: "percentage",
        value: 3
    })

    assert.equal(result, 37.04)
})

test("calculates multiple active paycheck deductions", () => {
    const result = calculatePaycheckDeductions(2000, [
        {
            name: "Medical Insurance",
            category: "insurance",
            method: "fixed",
            value: 125,
            active: true
        },
        {
            name: "Retirement",
            category: "retirement",
            method: "percentage",
            value: 3,
            active: true
        },
        {
            name: "Inactive Deduction",
            method: "fixed",
            value: 40,
            active: false
        }
    ])

    assert.equal(result.grossPay, 2000)
    assert.equal(result.totalDeduction, 185)
    assert.equal(result.netPay, 1815)
    assert.equal(result.breakdown.length, 2)
})

test("rejects deduction percentages above 100 percent", () => {
    assert.throws(() => {
        calculateDeductionAmount(2000, {
            method: "percentage",
            value: 110
        })
    }, /Deduction percentage cannot exceed 100%/)
})

test("rejects deductions exceeding gross pay", () => {
    assert.throws(() => {
        calculatePaycheckDeductions(100, [
            {
                name: "Insurance",
                method: "fixed",
                value: 150
            }
        ])
    }, /Deductions cannot exceed gross pay/)
})

test("calculates a deduction using eligible earnings", () => {
    const result = calculatePaycheckDeductions(
        2500,
        [
            {
                name: "Retirement",
                method: "percentage",
                value: 2,
                calculation_basis: "eligible_earnings"
            }
        ],
        {
            eligibleEarnings: 2350
        }
    )

    assert.equal(result.totalDeduction, 47)
    assert.equal(result.netPay, 2453)
})

test("rejects missing eligible earnings", () => {
    assert.throws(() => {
        calculateDeductionAmount(2500, {
            method: "percentage",
            value: 2,
            calculation_basis: "eligible_earnings"
        })
    }, /Invalid eligible earnings/)
})

test("rejects eligible earnings exceeding gross pay", () => {
    assert.throws(() => {
        calculateDeductionAmount(
            2500,
            {
                method: "percentage",
                value: 2,
                calculation_basis: "eligible_earnings"
            },
            {
                eligibleEarnings: 3000
            }
        )
    }, /Eligible earnings cannot exceed gross pay/)
})

test("calculates deductions from advanced paycheck earnings", () => {
    const paycheck = calculateAdvancedGrossPay([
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
    ])

    const result = calculatePaycheckDeductions(
        paycheck.grossPay,
        [
            {
                name: "Retirement",
                method: "percentage",
                value: 2,
                calculation_basis: "eligible_earnings",
                excluded_earning_types: ["on_call"]
            },
            {
                name: "Other Contribution",
                method: "percentage",
                value: 1,
                calculation_basis: "eligible_earnings",
                excluded_earning_types: ["vacation"]
            }
        ],
        {
            weeklyResults: paycheck.weeklyResults
        }
    )

    assert.equal(paycheck.grossPay, 1890)
    assert.equal(result.breakdown[0].amount, 35.80)
    assert.equal(result.breakdown[1].amount, 18.10)
    assert.equal(result.totalDeduction, 53.90)
    assert.equal(result.netPay, 1836.10)
})

test("supports configurable deduction rounding", () => {
    const deduction = {
        method: "percentage",
        value: 2
    }

    assert.equal(
        calculateDeductionAmount(1234.56, {
            ...deduction,
            rounding_method: "nearest"
        }),
        24.69
    )

    assert.equal(
        calculateDeductionAmount(1234.56, {
            ...deduction,
            rounding_method: "up"
        }),
        24.70
    )

    assert.equal(
        calculateDeductionAmount(1234.56, {
            ...deduction,
            rounding_method: "down"
        }),
        24.69
    )
})

test("does not round up an exact cent deduction", () => {
    const result = calculateDeductionAmount(2350, {
        method: "percentage",
        value: 2,
        rounding_method: "up"
    })

    assert.equal(result, 47)
})

test("rejects an invalid deduction rounding method", () => {
    assert.throws(() => {
        calculateDeductionAmount(2000, {
            method: "percentage",
            value: 2,
            rounding_method: "invalid"
        })
    }, /Invalid deduction rounding method/)
})

test("reuses calculated deductions for taxable wages", () => {
    const deductions = [
        {
            name: "Retirement",
            method: "percentage",
            value: 2,
            calculation_basis: "eligible_earnings",
            rounding_method: "up",
            reduces_federal_taxable_wages: true,
            reduces_state_taxable_wages: true,
            reduces_fica_taxable_wages: false
        },
        {
            name: "Medical Insurance",
            method: "fixed",
            value: 100,
            reduces_federal_taxable_wages: true,
            reduces_state_taxable_wages: true,
            reduces_fica_taxable_wages: true
        }
    ]

    const deductionResult = calculatePaycheckDeductions(
        2500,
        deductions,
        {
            eligibleEarnings: 2350.10
        }
    )

    const payrollTaxes = calculatePayrollTaxEstimate(
        2500,
        deductions,
        {
            deductionsBreakdown: deductionResult.breakdown
        }
    )

    assert.equal(deductionResult.totalDeduction, 147.01)
    assert.equal(payrollTaxes.taxableWages.federalTaxableWages, 2352.99)
    assert.equal(payrollTaxes.taxableWages.stateTaxableWages, 2352.99)
    assert.equal(payrollTaxes.taxableWages.ficaTaxableWages, 2400)
})

test("rejects unknown deduction configuration fields", () => {
    assert.throws(() => {
        calculateDeductionAmount(2000, {
            method: "percentage",
            value: 2,
            round_method: "up"
        })
    }, /Unknown deduction field: round_method/)
})

test("rejects invalid excluded earning identifiers", () => {
    assert.throws(() => {
        calculateDeductionAmount(2000, {
            method: "percentage",
            value: 2,
            calculation_basis: "eligible_earnings",
            excluded_earning_types: ["on-call"]
        }, {
            eligibleEarnings: 1800
        })
    }, /Invalid excluded earning types/)
})