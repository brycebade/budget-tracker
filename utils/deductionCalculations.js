export const calculateEligibleEarnings = (weeklyResults, excludedEarningTypes = []) => {
    if (!Array.isArray(weeklyResults)) {
        throw new Error("Invalid weekly earnings results")
    }

    if (!Array.isArray(excludedEarningTypes)) {
        throw new Error("Invalid excluded earning types")
    }

    let eligibleCents = 0

    for (const week of weeklyResults) {
        for (const earning of week.earningsBreakdown) {
            if (
                excludedEarningTypes.length > 0 &&
                !earning.earningType
            ) {
                throw new Error("Missing earning type")
            }

            if (
                excludedEarningTypes.includes(
                    earning.earningType
                )
            ) {
                continue
            }

            if (
                !Number.isFinite(earning.amount) ||
                earning.amount < 0
            ) {
                throw new Error("Invalid earning amount")
            }

            eligibleCents += Math.round(earning.amount * 100)
        }
    }

    return eligibleCents / 100
}

export const calculateDeductionAmount = (grossPay, deduction, options = {}) => {
    const grossCents = Math.round(Number(grossPay) * 100)
    const value = Number(deduction.value)

    if (
        deduction.value === null ||
        deduction.value === undefined ||
        deduction.value === "" ||
        !Number.isFinite(value) ||
        value <= 0
    ) {
        throw new Error("Deduction amount must be greater than zero")
    }

    if (deduction.method === "percentage" && value > 100) {
        throw new Error("Deduction percentage cannot exceed 100%")
    }

    if (deduction.method === "fixed") {
        return Math.round(value * 100) / 100
    }

    if (deduction.method === "percentage") {
        const calculationBasis = deduction.calculation_basis ?? "gross_pay"

        let basisCents = grossCents

        if (calculationBasis === "eligible_earnings") {
            const eligibleEarnings =
                options.weeklyResults !== undefined
                    ? calculateEligibleEarnings(
                        options.weeklyResults,
                        deduction.excluded_earning_types ?? []
                    )
                    : options.eligibleEarnings

            if (
                !Number.isFinite(eligibleEarnings) ||
                eligibleEarnings < 0
            ) {
                throw new Error("Invalid eligible earnings")
            }

            basisCents = Math.round(eligibleEarnings * 100)

            if (basisCents > grossCents) {
                throw new Error("Eligible earnings cannot exceed gross pay")
            }
        } else if (calculationBasis !== "gross_pay") {
            throw new Error("Invalid deduction calculation basis")
        }

        const deductionCents = calculatePercentageDeductionCents(
            basisCents,
            value,
            deduction.rounding_method ?? "nearest"
        )

        return deductionCents / 100
    }

    throw new Error("Invalid deduction method")
}

export const calculatePaycheckDeductions = (grossPay, deductions, options = {}) => {
    const grossCents = Math.round(Number(grossPay) * 100)

    if (!Number.isFinite(grossCents) || grossCents < 0) {
        throw new Error("Gross pay must be zero or greater")
    }

    const activeDeductions = deductions.filter((deduction) => {
        return deduction.active !== false
    })

    const breakdown = activeDeductions.map((deduction) => {
        const amount = calculateDeductionAmount(grossPay, deduction, options)

        return {
            name: deduction.name,
            category: deduction.category,
            method: deduction.method,
            amount: amount,
            reduces_federal_taxable_wages: deduction.reduces_federal_taxable_wages === true,
            reduces_state_taxable_wages: deduction.reduces_state_taxable_wages === true,
            reduces_fica_taxable_wages: deduction.reduces_fica_taxable_wages === true
        }
    })

    const totalDeductionCents = breakdown.reduce((total, deduction) => {
        return total + Math.round(deduction.amount * 100)
    }, 0)

    if (totalDeductionCents > grossCents) {
        throw new Error("Deductions cannot exceed gross pay")
    }

    return {
        grossPay: grossCents / 100,
        totalDeduction: totalDeductionCents / 100,
        netPay: (grossCents - totalDeductionCents) / 100,
        breakdown: breakdown
    }
}

const calculatePercentageDeductionCents = (basisCents, percentage, roundingMethod = "nearest") => {
    const scaledPercentage = Math.round(percentage * 10000)

    if (percentage !== scaledPercentage / 10000) {
        throw new Error("Percentage cannot exceed four decimal places")
    }

    const numerator = basisCents * scaledPercentage
    const denominator = 1000000

    if (
        !Number.isSafeInteger(numerator) ||
        numerator < 0
    ) {
        throw new Error("Invalid deduction calculation")
    }

    const wholeCents = Math.floor(numerator / denominator)
    const remainder = numerator % denominator

    switch (roundingMethod) {
        case "nearest": return wholeCents + (remainder >= denominator / 2 ? 1 : 0)
        case "up": return wholeCents + (remainder > 0 ? 1 : 0)
        case "down": return wholeCents

        default: throw new Error("Invalid deduction rounding method")
    }
}