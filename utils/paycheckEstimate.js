import { calculateGrossPay } from "./paycheckCalculations.js"
import { calculatePaycheckDeductions } from "./deductionCalculations.js"
import { calculateDepositDistribution } from "./depositCalculations.js"
import { calculatePayrollTaxEstimate } from "./taxCalculations.js"

export const estimatePaycheck = (payDetails, deductions) => {
    const grossResults = calculateGrossPay(payDetails)

    const deductionResult = calculatePaycheckDeductions(grossResults.grossPay, deductions)

    return {
        ...grossResults,
        totalDeductions: deductionResult.totalDeduction,
        netPay: deductionResult.netPay,
        deductionsBreakdown: deductionResult.breakdown
    }
}

export const estimatePaycheckDeposits = (payDetails, deductions, depositRules) => {
    const estimate = estimatePaycheck(payDetails, deductions)

    const depositDistribution = calculateDepositDistribution(estimate.netPay, depositRules)

    return {
        ...estimate,
        depositDistribution: depositDistribution
    }
}

export const estimatePaycheckWithFica = (payDetails, deductions, taxOptions = {}) => {
    const hasUnclassifiedTax = deductions.some((deduction) => {
        return (
            deduction.active !== false &&
            deduction.category === "tax" &&
            !deduction.tax_type
        )
    })

    if (hasUnclassifiedTax) {
        throw new Error("Classify manual tax deductions before estimating automatic FICA.")
    }
    const estimate = estimatePaycheck(payDetails, deductions)
    const payrollTaxes = calculatePayrollTaxEstimate(estimate.grossPay, deductions, taxOptions)
    const fica = payrollTaxes.ficaWithholding

    const manualTaxTypes = new Set(
        deductions
            .filter((deduction) => {
                return (
                    deduction.active !== false &&
                    deduction.category === "tax"
                )
            })
            .map((deduction) => deduction.tax_type)
    )

    const automaticFicaApplied = {
        socialSecurity: manualTaxTypes.has("social_security")
            ? 0
            : fica.socialSecurity,

        medicare: manualTaxTypes.has("medicare")
            ? 0
            : fica.medicare,

        additionalMedicare: manualTaxTypes.has("additional_medicare")
            ? 0
            : fica.additionalMedicare
    }

    automaticFicaApplied.totalFica = Math.round(
        (
            automaticFicaApplied.socialSecurity +
            automaticFicaApplied.medicare +
            automaticFicaApplied.additionalMedicare
        ) * 100
    ) / 100

    const netCents = Math.round(estimate.netPay * 100) - Math.round(automaticFicaApplied.totalFica * 100)

    if (netCents < 0) {
        throw new Error("Deductions and taxes exceed gross pay")
    }

    return {
        ...estimate,
        taxableWages: payrollTaxes.taxableWages,
        ficaWithholding: fica,
        automaticFicaApplied,
        estimatedNetAfterFica: netCents / 100
    }
}

export const estimatePaycheckDepositsWithFica = (
    payDetails,
    deductions,
    depositRules,
    taxOptions = {}
) => {
    const estimate = estimatePaycheckWithFica(
        payDetails,
        deductions,
        taxOptions
    )

    const depositDistribution = calculateDepositDistribution(
        estimate.estimatedNetAfterFica,
        depositRules
    )

    return {
        ...estimate,
        depositDistribution
    }
}