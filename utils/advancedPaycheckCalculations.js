import {
    EARNING_KIND,
    WORKED_PAY_TYPE
} from "./payrollConstants.js"

export const calculateWeeklyHours = (earnings) => {
    if (!Array.isArray(earnings)) {
        throw new Error("Earnings must be an array")
    }

    let workedHours = 0
    let paidLeaveHours = 0

    for (const earning of earnings) {
        if (earning.kind === EARNING_KIND.FIXED) {
            continue
        }

        if (
            earning.kind !== EARNING_KIND.WORKED &&
            earning.kind !== EARNING_KIND.PAID_LEAVE
        ) {
            throw new Error("Invalid earning kind")
        }

        const hours = earning.hours

        if (!Number.isFinite(hours) || hours < 0) {
            throw new Error("Invalid earning hours")
        }

        if (earning.kind === EARNING_KIND.WORKED) {
            workedHours += hours
        }

        if (earning.kind === EARNING_KIND.PAID_LEAVE) {
            paidLeaveHours += hours
        }
    }

    return {
        workedHours: Math.round(workedHours * 100) /100,
        paidLeaveHours: Math.round(paidLeaveHours * 100) / 100,
        totalPaidHours: Math.round((workedHours + paidLeaveHours) * 100) / 100
    }
}

export const calculateStraightTimeRate = (hourlyRate, differentialPercent = 0) => {
    if (
        !Number.isFinite(hourlyRate) ||
        hourlyRate < 0 ||
        !Number.isFinite(differentialPercent) ||
        differentialPercent < 0
    ) {
        throw new Error("Invalid straight-time rate inputs")
    }

    const differentialRate = hourlyRate * (differentialPercent / 100)

    return hourlyRate + differentialRate
}

export const calculateWeeklyStraightTimeEarnings = ({hourlyRate, earnings}) => {
    calculateStraightTimeRate(hourlyRate)

    const hours = calculateWeeklyHours(earnings)

    let workedPayCents = 0
    let paidLeavePayCents = 0
    let fixedPayCents = 0

    for (const earning of earnings) {
        if (earning.kind === EARNING_KIND.FIXED) {
            if (
                !Number.isFinite(earning.amount) ||
                earning.amount < 0
            ) {
                throw new Error("Invalid fixed earning amount")
            }

            fixedPayCents += Math.round(earning.amount * 100)

            continue
        }

        if (earning.kind === EARNING_KIND.WORKED) {
            const rate = calculateStraightTimeRate(hourlyRate, earning.differentialPercent ?? 0)

            workedPayCents += Math.round(earning.hours * rate * 100)
        }

        if (earning.kind === EARNING_KIND.PAID_LEAVE) {
            paidLeavePayCents += Math.round(earning.hours * hourlyRate * 100)
        }
    }

    const totalCents = workedPayCents + paidLeavePayCents + fixedPayCents

    return {
        ...hours,
        straightTimeWorkedPay: workedPayCents / 100,
        paidLeavePay: paidLeavePayCents / 100,
        fixedPay: fixedPayCents / 100,
        totalStraightTimePay: totalCents / 100
    }
}

export const calculateAdjustedRegularRate = ({hourlyRate, earnings}) => {
    const straightTime = calculateWeeklyStraightTimeEarnings({hourlyRate, earnings})

    if (straightTime.workedHours === 0) {
        return 0
    }

    const eligibleFixedPayCents = earnings
        .filter((earning) => {
            return (
                earning.kind === EARNING_KIND.FIXED &&
                earning.includeInRegularRate === true
            )
    })
        .reduce((total, earning) => {
            return total + Math.round(earning.amount * 100)
        }, 0)

    const eligibleEarningsCents = Math.round(straightTime.straightTimeWorkedPay * 100) + eligibleFixedPayCents
    const adjustedRegularRate = (eligibleEarningsCents / 100) / straightTime.workedHours

    return Math.round(adjustedRegularRate * 100) / 100
}

export const calculateOvertimePremium = (adjustedRegularRate, overtimeMultiplier = 1.5) => {
    if (
        !Number.isFinite(adjustedRegularRate) ||
        adjustedRegularRate < 0 ||
        !Number.isFinite(overtimeMultiplier) ||
        overtimeMultiplier < 1
    ) {
        throw new Error("Invalid overtime premium inputs")
    }

    return adjustedRegularRate * (overtimeMultiplier - 1)
}

export const calculateAdjustedOvertimeRate = ({
    hourlyRate,
    adjustedRegularRate,
    differentialPercent = 0,
    overtimeMultiplier = 1.5
}) => {
    const straightTimeRate = calculateStraightTimeRate(hourlyRate, differentialPercent)
    const overtimePremium = calculateOvertimePremium(adjustedRegularRate, overtimeMultiplier)

    return straightTimeRate + overtimePremium
}

export const calculateWeeklyEarnings = ({hourlyRate, overtimeMultiplier = 1.5, earnings}) => {
    const hours = calculateWeeklyHours(earnings)
    const adjustedRegularRate = calculateAdjustedRegularRate({hourlyRate, earnings})
    const overtimePremium = calculateOvertimePremium(adjustedRegularRate, overtimeMultiplier)

    let grossPayCents = 0
    let overtimeHours = 0

    const earningsBreakdown = earnings.map((earning) => {
        let rate = null
        let amountCents = 0

        if (earning.kind === EARNING_KIND.FIXED) {
            amountCents = Math.round(earning.amount * 100)
        }

        if (earning.kind === EARNING_KIND.PAID_LEAVE) {
            rate = hourlyRate
            amountCents = Math.round(earning.hours * rate * 100)
        }

        if (earning.kind === EARNING_KIND.WORKED) {
            const payType = earning.payType ?? WORKED_PAY_TYPE.REGULAR

            if (!Object.values(WORKED_PAY_TYPE).includes(payType)) {
                throw new Error("Invalid worked pay type")
            }

            const isOvertime =
                payType === WORKED_PAY_TYPE.OVERTIME ||
                payType === WORKED_PAY_TYPE.HOLIDAY_OVERTIME

                if (isOvertime) {
                    rate = calculateAdjustedOvertimeRate({
                        hourlyRate,
                        adjustedRegularRate,
                        differentialPercent: earning.differentialPercent ?? 0,
                        overtimeMultiplier
                    })

                    overtimeHours += earning.hours
                } else {
                    rate = calculateStraightTimeRate(hourlyRate, earning.differentialPercent ?? 0)
                }

                amountCents = Math.round(earning.hours * rate * 100)
        }

        grossPayCents += amountCents

        return {
            ...earning,
            rate,
            amount: amountCents / 100
        }
    })

    return {
        ...hours,
        overtimeHours: Math.round(overtimeHours * 100) / 100,
        adjustedRegularRate,
        overtimePremium,
        earningsBreakdown,
        grossPay: grossPayCents / 100
    }
}

export const calculateAdvancedGrossPay = (workweeks) => {
    if (
        !Array.isArray(workweeks) ||
        workweeks.length === 0
    ) {
        throw new Error("At least one workweek is required")
    }

    const weeklyResults = workweeks.map((workweek) => {
        return {
            ...calculateWeeklyEarnings(workweek),
            startDate: workweek.startDate ?? null,
            endDate: workweek.endDate ?? null
        }
    })

    let grossPayCents = 0
    let workedHours = 0
    let paidLeaveHours = 0
    let overtimeHours = 0

    for (const week of weeklyResults) {
        grossPayCents += Math.round(week.grossPay * 100)

        workedHours += week.workedHours
        paidLeaveHours += week.paidLeaveHours
        overtimeHours += week.overtimeHours
    }

    return {
        workedHours: Math.round(workedHours * 100) / 100,
        paidLeaveHours: Math.round(paidLeaveHours * 100) / 100,
        overtimeHours: Math.round(overtimeHours * 100) / 100,
        totalPaidHours: Math.round((workedHours + paidLeaveHours) * 100) / 100,
        grossPay: grossPayCents / 100,
        weeklyResults
    }
}