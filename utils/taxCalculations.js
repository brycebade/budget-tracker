import { calculatePaycheckDeductions } from "./deductionCalculations.js"
import { federal2026 } from "./taxTables/federal2026.js"
import { getFederalTaxTableForPaycheck } from "./taxTables/index.js"
import { DEDUCTION_CATEGORY } from "./payrollConstants.js"

export const calculateTaxableWages = (grossPay, deductions, options = {}) => {
    const gross = Number(grossPay)

    if (!Number.isFinite(gross) || gross < 0) {
        throw new Error("Invalid gross pay")
    }

    if (!Array.isArray(deductions)) {
        throw new Error("Deductions must be an array")
    }

    const grossCents = Math.round(gross * 100)

    let federalCents = grossCents
    let stateCents = grossCents
    let ficaCents = grossCents

    const breakdown =
        options.deductionsBreakdown ??
        calculatePaycheckDeductions(
            gross,
            deductions,
            options
        ).breakdown

    for (const deduction of breakdown) {
        if (deduction.category === DEDUCTION_CATEGORY.TAX) {
            continue
        }

        const deductionCents = Math.round(deduction.amount * 100)

        if (deduction.reduces_federal_taxable_wages === true) {
            federalCents -= deductionCents
        }

        if (deduction.reduces_state_taxable_wages === true) {
            stateCents -= deductionCents
        }

        if (deduction.reduces_fica_taxable_wages === true) {
            ficaCents -= deductionCents
        }
    }

    if (federalCents < 0 || stateCents < 0 || ficaCents < 0) {
        throw new Error("Taxable wage deductions exceeds gross pay")
    }

    return {
        federalTaxableWages: federalCents / 100,
        stateTaxableWages: stateCents / 100,
        ficaTaxableWages: ficaCents / 100
    }
}

export const calculateFicaWithholding = (
    ficaTaxableWages,
    taxYear = 2026,
    socialSecurityWagesYtd = 0,
    medicareWagesYtd = 0
) => {
    const socialSecurityWageLimits = {
        2026: 184500,
        2027: 192300
    }

    const wageLimit = socialSecurityWageLimits[taxYear]

    if (wageLimit === undefined) {
        throw new Error("Unsupported tax year")
    }

    const wages = Number(ficaTaxableWages)
    const socialSecurityYtd = Number(socialSecurityWagesYtd)
    const medicareYtd = Number(medicareWagesYtd)

    if (
        !Number.isFinite(wages) ||
        !Number.isFinite(socialSecurityYtd) ||
        !Number.isFinite(medicareYtd) ||
        wages < 0 ||
        socialSecurityYtd < 0 ||
        medicareYtd < 0
    ) {
        throw new Error("Invalid FICA taxable wages")
    }

    const wagesCents = Math.round(wages * 100)
    const socialSecurityYtdCents = Math.round(socialSecurityYtd * 100)
    const medicareYtdCents = Math.round(medicareYtd * 100)
    const wageLimitCents = wageLimit * 100

    const socialSecurityTaxableCents = Math.min(
        wagesCents,
        Math.max(0, wageLimitCents - socialSecurityYtdCents)
    )

    const socialSecurityCents = Math.round(socialSecurityTaxableCents * 0.062)
    const medicareCents = Math.round(wagesCents * 0.0145)
    const additionalMedicareThresholdCents = 200000 * 100

    const additionalMedicareTaxableCents = Math.min(
        wagesCents,
        Math.max(
            0,
            medicareYtdCents + wagesCents - additionalMedicareThresholdCents
        )
    )

    const additionalMedicareCents = Math.round(additionalMedicareTaxableCents * 0.009)
    const totalCents = socialSecurityCents + medicareCents + additionalMedicareCents

    return {
        socialSecurity: socialSecurityCents / 100,
        medicare: medicareCents / 100,
        additionalMedicare: additionalMedicareCents / 100,
        totalFica: totalCents / 100
    }
}

export const calculatePayrollTaxEstimate = (grossPay, deductions, options = {}) => {
    const taxYear = options.taxYear ?? 2026

    const socialSecurityWagesYtd = options.socialSecurityWagesYtd ?? 0
    const medicareWagesYtd = options.medicareWagesYtd ?? 0
    const taxableWages = calculateTaxableWages(grossPay, deductions, options)
    const ficaWithholding = calculateFicaWithholding(
        taxableWages.ficaTaxableWages,
        taxYear,
        socialSecurityWagesYtd,
        medicareWagesYtd
    )

    return {
        taxableWages: taxableWages,
        ficaWithholding: ficaWithholding
    }
}

export const calculateAdjustedAnnualFederalWages = (
    federalTaxableWages,
    paycheckDate,
    {
        payPeriodsPerYear = 26,
        filingStatus = "single_or_married_separately",
        step2Checked = false,
        otherIncome = 0,
        additionalDeductions = 0
    } = {}
) => {
    const wages = Number(federalTaxableWages)
    const periods = Number(payPeriodsPerYear)
    const other = Number(otherIncome)
    const deductions = Number(additionalDeductions)

    if (
        !Number.isFinite(wages) || wages < 0 ||
        !Number.isInteger(periods) || periods <= 0 ||
        !Number.isFinite(other) || other < 0 ||
        !Number.isFinite(deductions) || deductions < 0
    ) {
        throw new Error("Invalid federal withholding input")
    }

    const validStatuses = [
        "single_or_married_separately",
        "married_filing_jointly",
        "head_of_household"
    ]

    if (!validStatuses.includes(filingStatus)) {
        throw new Error("Invalid w-4 filing status")
    }

    const taxTable = getFederalTaxTableForPaycheck(paycheckDate)

    const worksheetAdjustment = step2Checked ? 0 : taxTable.w4Adjustments[filingStatus]

    const adjustedWages = wages * periods + other - deductions - worksheetAdjustment

    return Math.round(Math.max(0, adjustedWages) * 100) / 100
}

export const calculate2026SingleFederalAnnualWithholding = (adjustedAnnualWages) => {
    const wages = Number(adjustedAnnualWages)

    if (!Number.isFinite(wages) || wages < 0) {
        throw new Error("Invalid adjusted annual wages")
    }

    const brackets = federal2026.standard.single_or_married_separately

    let selectedBracket = brackets[0]

    for (const bracket of brackets) {
        if (wages >= bracket.minimum) {
            selectedBracket = bracket
        } else {
            break
        }
    }

    const annualWithholding = selectedBracket.base + (wages - selectedBracket.minimum) * selectedBracket.rate

    return Math.round(annualWithholding * 100) / 100
}

export const calculateFederalAnnualWithholding = (
    adjustedAnnualWages,
    paycheckDate,
    {
        filingStatus = "single_or_married_separately",
        step2Checked = false
    } = {}
) => {
    const wages = Number(adjustedAnnualWages)

    if (
        adjustedAnnualWages == null ||
        !Number.isFinite(wages) ||
        wages < 0
    ) {
        throw new Error("Invalid adjusted annual wages")
    }

    const taxTable = getFederalTaxTableForPaycheck(paycheckDate)

    const scheduleGroup = step2Checked ? taxTable.step2 : taxTable.standard

    const brackets = scheduleGroup?.[filingStatus]

    if (!Array.isArray(brackets) || brackets.length === 0) {
        throw new Error(`Federal withholding schedule unavailable for ${taxTable.year}: ${filingStatus}`)
    }

    let selectedBracket = null

    for (const bracket of brackets) {
        if (wages >= bracket.minimum) {
            selectedBracket = bracket
        } else {
            break
        }
    }

    if (!selectedBracket) {
        throw new Error("No matching federal tax bracket")
    }

    const annualWithholding = selectedBracket.base + (wages - selectedBracket.minimum) * selectedBracket.rate

    return Math.round(annualWithholding * 100) / 100
}

export const calculateFederalWithholdingPerPaycheck = (federalTaxableWages, paycheckDate, options = {}) => {
    const {
        payPeriodsPerYear = 26,
        step3Credits = 0,
        additionalWithholding = 0
    } = options

    if (
        !Number.isInteger(payPeriodsPerYear) ||
        payPeriodsPerYear <= 0 ||
        !Number.isFinite(step3Credits) ||
        step3Credits < 0 ||
        !Number.isFinite(additionalWithholding) ||
        additionalWithholding < 0
    ) {
        throw new Error("Invalid W-4 withholding options")
    }

    const adjustedAnnualWages = calculateAdjustedAnnualFederalWages(federalTaxableWages, paycheckDate, options)
    const annualWithholding = calculateFederalAnnualWithholding(adjustedAnnualWages, paycheckDate, options)
    const tentativePerPaycheck = annualWithholding / payPeriodsPerYear
    const creditsPerPaycheck = step3Credits / payPeriodsPerYear
    const withholdingBeforeExtra = Math.max(0, tentativePerPaycheck - creditsPerPaycheck)
    const finalWithholding = withholdingBeforeExtra + additionalWithholding

    return {
        adjustedAnnualWages,
        annualWithholding,
        tentativePerPaycheck: Math.round(tentativePerPaycheck * 100) / 100,
        creditsPerPaycheck: Math.round(creditsPerPaycheck * 100) / 100,
        additionalWithholding,
        federalWithholding: Math.round(finalWithholding * 100) / 100
    }
}