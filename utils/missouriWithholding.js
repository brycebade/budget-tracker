import { missouriWithholdingTables } from "./taxTables/missouri.js"

export const calculateMissouriWithholdingPerPaycheck = (
    stateTaxableWages,
    paycheckDate,
    options = {}
) => {
    const {
        filingStatus,
        payPeriodsPerYear = 26,
        additionalWithholding = 0,
        reducedWithholding = null,
        exemptFromWithholding = false
    } = options

    const wages = Number(stateTaxableWages)

    if (!Number.isFinite(wages) || wages < 0) {
        throw new Error("Invalid Missouri taxable wages")
    }

    if (!Number.isInteger(payPeriodsPerYear) || payPeriodsPerYear <= 0) {
        throw new Error("Invalid pay periods per year")
    }

    if (
        typeof additionalWithholding !== "number" ||
        !Number.isFinite(additionalWithholding) ||
        additionalWithholding < 0
    ) {
        throw new Error("Invalid Missouri additional withholding")
    }

    if (
        reducedWithholding !== null &&
        (
            typeof reducedWithholding !== "number" ||
            !Number.isFinite(reducedWithholding) ||
            reducedWithholding < 0
        )
    ) {
        throw new Error("Invalid Missouri reduced withholding")
    }

    if (typeof exemptFromWithholding !== "boolean") {
        throw new Error("Invalid Missouri exemption status")
    }

    if (additionalWithholding > 0 && reducedWithholding !== null) {
        throw new Error("Cannot combine additional and reduced Missouri withholding")
    }

    if (
        typeof paycheckDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(paycheckDate)
    ) {
        throw new Error("Invalid paycheck date")
    }

    const [year, month, day] = paycheckDate.split("-").map(Number)
    const date = new Date(Date.UTC(year, month - 1, day))

    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        throw new Error("Invalid paycheck date")
    }

    const taxTable = missouriWithholdingTables[year]

    if (!taxTable) {
        throw new Error(`Missouri withholding table for ${year} is not available`)
    }

    const standardDeduction = taxTable.standardDeductions[filingStatus]

    if (standardDeduction === undefined) {
        throw new Error("Invalid Missouri filing status")
    }

    const annualWages = Math.round(wages * payPeriodsPerYear * 100) / 100
    const taxableAnnualWages = Math.max(0, annualWages - standardDeduction)
    const brackets = taxTable.annualBrackets

    let annualWithholding = 0

    for (let index = 0; index < brackets.length; index++) {
        const bracket = brackets[index]
        const nextMinimum = brackets[index + 1]?.minimum ?? Infinity
        const taxableAtRate = Math.max(0, Math.min(taxableAnnualWages, nextMinimum) - bracket.minimum)

        if (taxableAtRate <= 0) {
            continue
        }

        const taxAtRate = taxableAtRate * bracket.rate
        const completedBracket = Number.isFinite(nextMinimum) && taxableAnnualWages >= nextMinimum

        annualWithholding += completedBracket
            ? Math.round(taxAtRate)
            : Math.round(taxAtRate * 100) / 100
    }

    const annualWithholdingCents = Math.round(annualWithholding * 100)
    const roundedAnnualWithholding = annualWithholdingCents / 100
    const baseWithholding = Math.round(roundedAnnualWithholding / payPeriodsPerYear)

    let missouriWithholding

    if (exemptFromWithholding) {
        missouriWithholding = 0
    } else if (reducedWithholding !== null) {
        missouriWithholding = Math.round(reducedWithholding)
    } else {
        missouriWithholding = Math.round(baseWithholding + additionalWithholding)
    }

    return {
        taxYear: year,
        annualWages,
        standardDeduction,
        taxableAnnualWages,
        annualWithholding: roundedAnnualWithholding,
        missouriWithholding,
        baseWithholding,
        additionalWithholding,
        reducedWithholding,
        exemptFromWithholding
    }
}