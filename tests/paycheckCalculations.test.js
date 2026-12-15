import test from "node:test"
import assert from "node:assert/strict"

import {
    calculateGrossPay
} from "../utils/paycheckCalculations.js"

test("calculates a standard 80-hour paycheck", () => {
    const result = calculateGrossPay({
        regularHours: 80,
        overtimeHours: 0,
        hourlyRate: 23.59
    })

    assert.equal(result.regularPay, 1887.20)
    assert.equal(result.overtimePay, 0)
    assert.equal(result.shiftDifferentialPay, 0)
    assert.equal(result.additionalEarningsPay, 0)
    assert.equal(result.grossPay, 1887.20)
})

test("calculates regular overtime and shift differentials", () => {
    const result = calculateGrossPay({
        regularHours: 40,
        overtimeHours: 4,
        hourlyRate: 23.59,
        overtimeMultiplier: 1.5,
        regularDifferentialHours: 2,
        overtimeDifferentialHours: 2,
        differentialPercent: 10
    })

    assert.equal(result.regularPay, 943.60)
    assert.equal(result.overtimePay, 141.54)
    assert.equal(result.shiftDifferentialPay, 11.80)
    assert.equal(result.grossPay, 1096.94)
})

test("calculates hourly and fixed additional earnings", () => {
    const result = calculateGrossPay({
        regularHours: 40,
        overtimeHours: 0,
        hourlyRate: 23.59,
        additionalEarnings: [
            {
                name: "Vacation",
                method: "hourly",
                hours: 8
            },
            {
                name: "On-call Pay",
                method: "fixed",
                amount: 135
            }
        ]
    })

    assert.equal(result.regularPay, 943.60)
    assert.equal(result.additionalEarningsPay, 323.72)
    assert.equal(result.grossPay, 1267.32)
})