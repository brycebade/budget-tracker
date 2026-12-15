import test from "node:test"
import assert from "node:assert/strict"

import {
    calculateWeeklyHours,
    calculateStraightTimeRate,
    calculateWeeklyStraightTimeEarnings,
    calculateAdjustedRegularRate,
    calculateOvertimePremium,
    calculateAdjustedOvertimeRate,
    calculateWeeklyEarnings,
    calculateAdvancedGrossPay
 } from "../utils/advancedPaycheckCalculations.js"

test("separates worked hours from paid leave", () => {
    const result = calculateWeeklyHours([
        {
            kind: "worked",
            hours: 40
        },
        {
            kind: "worked",
            hours: 5
        },
        {
            kind: "paid_leave",
            hours: 8
        },
        {
            kind: "fixed",
            amount: 100
        }
    ])

    assert.equal(result.workedHours, 45)
    assert.equal(result.paidLeaveHours, 8)
    assert.equal(result.totalPaidHours, 53)
})

test("handles an empty workweek", () => {
    const result = calculateWeeklyHours([])

    assert.equal(result.workedHours, 0)
    assert.equal(result.paidLeaveHours, 0)
    assert.equal(result.totalPaidHours, 0)
})

test("rejects negative earning hours", () => {
    assert.throws(() => {
        calculateWeeklyHours([
            {
                kind: "worked",
                hours: -5
            }
        ])
    }, /Invalid earning hours/)
})

test("rejects an invalid earning kind", () => {
    assert.throws(() => {
        calculateWeeklyHours([
            {
                kind: "invalid",
                hours: 8
            }
        ])
    }, /Invalid earning kind/)
})

test("calculates a standard straight-time rate", () => {
    assert.equal(calculateStraightTimeRate(24.81), 24.81)
})

test("calculates a 10 percent shift differential rate", () => {
    const rate = calculateStraightTimeRate(24.81, 10)

    assert.ok(Math.abs(rate - 27.291) < 0.000001)
})

test("calculates a 7 percent shift differential rate", () => {
    const rate = calculateStraightTimeRate(24.81, 7)

    assert.ok(Math.abs(rate - 26.5467) < 0.000001)
})

test("calculates weekly straight-time earnings", () => {
    const result = calculateWeeklyStraightTimeEarnings({
        hourlyRate: 20,
        earnings: [
            {
                kind: "worked",
                payType: "regular",
                hours: 40
            },
            {
                kind: "worked",
                payType: "overtime",
                hours: 5,
                differentialPercent: 10
            },
            {
                kind: "paid_leave",
                hours: 8
            },
            {
                kind: "fixed",
                amount: 100
            }
        ]
    })

    assert.equal(result.workedHours, 45)
    assert.equal(result.paidLeaveHours, 8)
    assert.equal(result.totalPaidHours, 53)
    assert.equal(result.straightTimeWorkedPay, 910)
    assert.equal(result.paidLeavePay, 160)
    assert.equal(result.fixedPay, 100)
    assert.equal(result.totalStraightTimePay, 1170)
})

test("rejects a negative differential percentage", () => {
    assert.throws(() => {
        calculateStraightTimeRate(24.81, -10)
    }, /Invalid straight-time rate inputs/)
})

test("rejects a negative fixed earning amount", () => {
    assert.throws(() => {
        calculateWeeklyStraightTimeEarnings({
            hourlyRate: 24.81,
            earnings: [
                {
                    kind: "fixed",
                    amount: -120
                }
            ]
        })
    }, /Invalid fixed earning amount/)
})

test("calculates an unadjusted regular rate", () => {
    const result = calculateAdjustedRegularRate({
        hourlyRate: 24.81,
        earnings: [
            {
                kind: "worked",
                hours: 40
            }
        ]
    })

    assert.equal(result, 24.81)
})

test("includes eligible on-call compensation", () => {
    const result = calculateAdjustedRegularRate({
        hourlyRate: 20,
        earnings: [
            {
                kind: "worked",
                hours: 40
            },
            {
                kind: "worked",
                payType: "overtime",
                hours: 10
            },
            {
                kind: "fixed",
                amount: 100,
                includeInRegularRate: true
            }
        ]
    })

    assert.equal(result, 22)
})

test("includes shift differential compensation", () => {
    const result = calculateAdjustedRegularRate({
        hourlyRate: 20,
        earnings: [
            {
                kind: "worked",
                hours: 40
            },
            {
                kind: "worked",
                hours: 5,
                differentialPercent: 10
            },
            {
                kind: "fixed",
                amount: 100,
                includeInRegularRate: true
            }
        ]
    })

    assert.equal(result, 22.44)
})

test("excludes paid leave and ineligible fixed earnings", () => {
    const result = calculateAdjustedRegularRate({
        hourlyRate: 20,
        earnings: [
            {
                kind: "worked",
                hours: 40
            },
            {
                kind: "paid_leave",
                hours: 8
            },
            {
                kind: "fixed",
                amount: 100,
                includeInRegularRate: false
            }
        ]
    })

    assert.equal(result, 20)
})

test("handles a workweek without worked hours", () => {
    const result = calculateAdjustedRegularRate({
        hourlyRate: 24.81,
        earnings: [
            {
                kind: "paid_leave",
                hours: 40
            }
        ]
    })

    assert.equal(result, 0)
})

test("calculates a standard overtime premium", () => {
    const result = calculateOvertimePremium(24.81)

    assert.ok(Math.abs(result - 12.405) < 0.000001)
})

test("calculates an adjusted overtime premium", () => {
    const result = calculateOvertimePremium(27.24)

    assert.ok(Math.abs(result - 13.62) < 0.000001)
})

test("calculates an adjusted regular overtime rate", () => {
    const result = calculateAdjustedOvertimeRate({
        hourlyRate: 24,
        adjustedRegularRate: 26
    })

    assert.ok(Math.abs(result - 37) < 0.000001)
})

test("calculates adjusted overtime with shift differential", () => {
    const regularOvertimeRate = calculateAdjustedOvertimeRate({
        hourlyRate: 24,
        adjustedRegularRate: 26.50
    })

    const differentialOvertimeRate = calculateAdjustedOvertimeRate({
        hourlyRate: 24,
        adjustedRegularRate: 26.50,
        differentialPercent: 10
    })

    assert.ok(Math.abs(regularOvertimeRate - 37.25) < 0.000001)
    assert.ok(Math.abs(differentialOvertimeRate - 39.65) < 0.000001)
})

test("supports double-time compensation", () => {
    const result = calculateAdjustedOvertimeRate({
        hourlyRate: 20,
        adjustedRegularRate: 20,
        overtimeMultiplier: 2
    })

    assert.equal(result, 40)
})

test("rejects invalid overtime premium inputs", () => {
    assert.throws(() => {
        calculateOvertimePremium(24.81, 0.5)
    }, /Invalid overtime premium inputs/)

    assert.throws(() => {
        calculateOvertimePremium(-24.81)
    }, /Invalid overtime premium inputs/)
})

test("calculates a standard 40-hour workweek", () => {
    const result = calculateWeeklyEarnings({
        hourlyRate: 24.81,
        earnings: [
            {
                name: "Regular Hourly",
                kind: "worked",
                payType: "regular",
                hours: 40
            }
        ]
    })

    assert.equal(result.workedHours, 40)
    assert.equal(result.overtimeHours, 0)
    assert.equal(result.grossPay, 992.40)
})

test("calculates standard weekly overtime", () => {
    const result = calculateWeeklyEarnings({
        hourlyRate: 20,
        earnings: [
            {
                kind: "worked",
                payType: "regular",
                hours: 40
            },
            {
                kind: "worked",
                payType: "overtime",
                hours: 5
            }
        ]
    })

    assert.equal(result.workedHours, 45)
    assert.equal(result.overtimeHours, 5)
    assert.equal(result.adjustedRegularRate, 20)
    assert.equal(result.grossPay, 950)
})

test("calculates a complete adjusted overtime workweek", () => {
    const result = calculateWeeklyEarnings({
        hourlyRate: 20,
        earnings: [
            {
                name: "Regular Hourly",
                kind: "worked",
                payType: "regular",
                hours: 40
            },
            {
                name: "Regular Overtime",
                kind: "worked",
                payType: "overtime",
                hours: 8
            },
            {
                name: "OT Shift Differential",
                kind: "worked",
                payType: "overtime",
                hours: 2,
                differentialPercent: 10
            },
            {
                name: "On-call Pay",
                kind: "fixed",
                amount: 96,
                includeInRegularRate: true
            }
        ]
    })

    assert.equal(result.workedHours, 50)
    assert.equal(result.overtimeHours, 10)
    assert.equal(result.adjustedRegularRate, 22)
    assert.equal(result.earningsBreakdown[0].amount, 800)
    assert.equal(result.earningsBreakdown[1].amount, 248)
    assert.equal(result.earningsBreakdown[2].amount, 66)
    assert.equal(result.earningsBreakdown[3].amount, 96)
    assert.equal(result.grossPay, 1210)
})

test("calculates holiday overtime and paid holiday earnings", () => {
    const result = calculateWeeklyEarnings({
        hourlyRate: 20,
        earnings: [
            {
                kind: "worked",
                payType: "regular",
                hours: 32
            },
            {
                kind: "worked",
                payType: "holiday_overtime",
                hours: 4
            },
            {
                kind: "paid_leave",
                hours: 8
            }
        ]
    })

    assert.equal(result.workedHours, 36)
    assert.equal(result.paidLeaveHours, 8)
    assert.equal(result.totalPaidHours, 44)
    assert.equal(result.overtimeHours, 4)
    assert.equal(result.grossPay, 920)
})

test("rejects an invalid worked pay type", () => {
    assert.throws(() => {
        calculateWeeklyEarnings({
            hourlyRate: 24.81,
            earnings: [
                {
                    kind: "worked",
                    payType: "invalid",
                    hours: 40
                }
            ]
        })
    }, /Invalid worked pay type/)
})

test("combines two standard workweeks", () => {
    const result = calculateAdvancedGrossPay([
        {
            hourlyRate: 24.81,
            earnings: [
                {
                    kind: "worked",
                    hours: 40
                }
            ]
        },
        {
            hourlyRate: 24.81,
            earnings: [
                {
                    kind: "worked",
                    hours: 40
                }
            ]
        }
    ])

    assert.equal(result.workedHours, 80)
    assert.equal(result.paidLeaveHours, 0)
    assert.equal(result.overtimeHours, 0)
    assert.equal(result.totalPaidHours, 80)
    assert.equal(result.grossPay, 1984.80)
    assert.equal(result.weeklyResults.length, 2)
})

test("calculates overtime independently for each week", () => {
    const result = calculateAdvancedGrossPay([
        {
            hourlyRate: 20,
            earnings: [
                {
                    kind: "worked",
                    hours: 40
                },
                {
                    kind: "worked",
                    payType: "overtime",
                    hours: 5
                },
                {
                    kind: "fixed",
                    amount: 90,
                    includeInRegularRate: true
                }
            ]
        },
        {
            hourlyRate: 20,
            earnings: [
                {
                    kind: "worked",
                    hours: 40
                },
                {
                    kind: "worked",
                    payType: "overtime",
                    hours: 5
                }
            ]
        }
    ])

    assert.equal(result.weeklyResults[0].adjustedRegularRate, 22)
    assert.equal(result.weeklyResults[1].adjustedRegularRate, 20)
    assert.equal(result.workedHours, 90)
    assert.equal(result.overtimeHours, 10)
    assert.equal(result.weeklyResults[0].grossPay, 1045)
    assert.equal(result.weeklyResults[1].grossPay, 950)
    assert.equal(result.grossPay, 1995)
})

test("combines worked hours and paid leave", () => {
    const result = calculateAdvancedGrossPay([
        {
            hourlyRate: 20,
            earnings: [
                {
                    kind: "worked",
                    hours: 32
                },
                {
                    kind: "paid_leave",
                    hours: 8
                }
            ]
        },
        {
            hourlyRate: 20,
            earnings: [
                {
                    kind: "worked",
                    hours: 24
                },
                {
                    kind: "paid_leave",
                    hours: 16
                }
            ]
        }
    ])

    assert.equal(result.workedHours, 56)
    assert.equal(result.paidLeaveHours, 24)
    assert.equal(result.totalPaidHours, 80)
    assert.equal(result.overtimeHours, 0)
    assert.equal(result.grossPay, 1600)
})

test("rejects a paycheck without workweeks", () => {
    assert.throws(() => {
        calculateAdvancedGrossPay([])
    }, /At least one workweek is required/)
})