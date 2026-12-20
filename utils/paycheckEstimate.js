import { calculateGrossPay } from "./paycheckCalculations.js"
import { calculatePaycheckDeductions } from "./deductionCalculations.js"
import { calculateDepositDistribution } from "./depositCalculations.js"
import {
    calculatePayrollTaxEstimate,
    calculateFederalWithholdingPerPaycheck
} from "./taxCalculations.js"
import { calculateAdvancedGrossPay } from "./advancedPaycheckCalculations.js"
import { calculateMissouriWithholdingPerPaycheck } from "./missouriWithholding.js"
import {
    DEDUCTION_CATEGORY,
    TAX_TYPE
} from "./payrollConstants.js"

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

const applyFicaToEstimate = (estimate, deductions, taxOptions = {}) => {
    const hasUnclassifiedTax = deductions.some((deduction) => {
        return (
            deduction.active !== false &&
            deduction.category === DEDUCTION_CATEGORY.TAX &&
            !deduction.tax_type
        )
    })

    if (hasUnclassifiedTax) {
        throw new Error("Classify manual tax deductions before estimating automatic FICA.")
    }

    const payrollTaxes = calculatePayrollTaxEstimate(
        estimate.grossPay,
        deductions,
        {
            ...taxOptions,
            deductionsBreakdown: estimate.deductionsBreakdown
        }
    )
    const fica = payrollTaxes.ficaWithholding

    const manualTaxTypes = new Set(
        deductions
            .filter((deduction) => {
                return (
                    deduction.active !== false &&
                    deduction.category === DEDUCTION_CATEGORY.TAX
                )
            })
            .map((deduction) => deduction.tax_type)
    )

    const automaticFicaApplied = {
        socialSecurity: manualTaxTypes.has(TAX_TYPE.SOCIAL_SECURITY)
            ? 0
            : fica.socialSecurity,

        medicare: manualTaxTypes.has(TAX_TYPE.MEDICARE)
            ? 0
            : fica.medicare,

        additionalMedicare: manualTaxTypes.has(TAX_TYPE.ADDITIONAL_MEDICARE)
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

const applyIncomeTaxToEstimate = (
    estimate,
    deductions,
    {
        paycheckDate,
        payPeriodsPerYear,
        federalOptions,
        missouriOptions
    }
) => {
    const manualTaxTypes = new Set(
        deductions
            .filter(deduction =>
                deduction.active !== false &&
                deduction.category === DEDUCTION_CATEGORY.TAX
            )
            .map(deduction => deduction.tax_type)
    )

    let federalWithholding = 0
    let missouriWithholding = 0

    if (!manualTaxTypes.has(TAX_TYPE.FEDERAL_INCOME)) {
        if (!federalOptions) {
            throw new Error("Federal withholding settings are required")
        }

        if (federalOptions.exemptFromWithholding !== true) {
            const federalEstimate =
                calculateFederalWithholdingPerPaycheck(
                    estimate.taxableWages.federalTaxableWages,
                    paycheckDate,
                    {
                        ...federalOptions,
                        payPeriodsPerYear
                    }
                )

                federalWithholding = federalEstimate.federalWithholding
        }
    }

    if (!manualTaxTypes.has(TAX_TYPE.STATE_INCOME)) {
        if (!missouriOptions) {
            throw new Error(
                "Missouri withholding settings are required"
            )
        }

        const missouriEstimate =
            calculateMissouriWithholdingPerPaycheck(
                estimate.taxableWages.stateTaxableWages,
                paycheckDate,
                {
                    ...missouriOptions,
                    payPeriodsPerYear
                }
            )

        missouriWithholding = missouriEstimate.missouriWithholding
    }

    const finalNetCents =
        Math.round(estimate.estimatedNetAfterFica * 100) -
        Math.round(federalWithholding * 100) -
        Math.round(missouriWithholding * 100)

    if (finalNetCents < 0) {
        throw new Error("Deductions and taxes exceed gross pay")
    }

    return {
        ...estimate,
        automaticFederalWithholding: federalWithholding,
        automaticMissouriWithholding: missouriWithholding,
        estimatedFinalNetPay: finalNetCents / 100
    }
}

export const estimatePaycheckWithFica = (payDetails, deductions, taxOptions = {}) => {
    const estimate = estimatePaycheck(payDetails, deductions)

    return applyFicaToEstimate(estimate, deductions, taxOptions)
}

export const estimateAdvancedPaycheckWithFica = (workweeks, deductions, taxOptions = {}) => {
    const grossResults = calculateAdvancedGrossPay(workweeks)
    const deductionResult = calculatePaycheckDeductions(
        grossResults.grossPay,
        deductions,
        {
            weeklyResults: grossResults.weeklyResults
        }
    )

    const estimate = {
        ...grossResults,
        totalDeductions: deductionResult.totalDeduction,
        netPay: deductionResult.netPay,
        deductionsBreakdown: deductionResult.breakdown
    }

    return applyFicaToEstimate(estimate, deductions, taxOptions)
}

export const estimateAdvancedPaycheck = (workweeks, deductions, options = {}) => {
    const {
        paycheckDate,
        payPeriodsPerYear,
    } = options

    if (
        typeof paycheckDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(paycheckDate)
    ) {
        throw new Error("Invalid paycheck date")
    }

    const date = new Date(`${paycheckDate}T00:00:00Z`)

    if (
        !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== paycheckDate
    ) {
        throw new Error("Invalid paycheck date")
    }

    if (
        !Number.isInteger(payPeriodsPerYear) ||
        payPeriodsPerYear <= 0
    ) {
        throw new Error("Invalid pay periods per year")
    }

    const estimate = estimateAdvancedPaycheckWithFica(
        workweeks,
        deductions,
        {
            ...options,
            taxYear: date.getUTCFullYear()
        }
    )

    return applyIncomeTaxToEstimate(estimate, deductions, options)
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