const PAY_PERIODS_BY_FREQUENCY = Object.freeze({
    weekly: 52,
    biweekly: 26,
    semimonthly: 24,
    monthly: 12
})

export const getPayPeriodsPerYear = (frequency) => {
    const payPeriods = PAY_PERIODS_BY_FREQUENCY[frequency]

    if(!Number.isInteger(payPeriods)) {
        throw new Error("Unsupported pay frequency")
    }

    return payPeriods
}

export const buildFederalWithholdingOptions = (settings) => {
    if (!settings) {
        return null
    }

    return {
        filingStatus: settings.filing_status,
        step2Checked: settings.step2_checked,
        step3Credits: Number(settings.step3_credits),
        otherIncome: Number(settings.step4a_other_income),
        additionalDeductions: Number(settings.step4b_deductions),
        additionalWithholding: Number(settings.step4c_extra_withholding),
        exemptFromWithholding: settings.exempt_from_withholding
    }
}

export const buildMissouriWithholdingOptions = (settings) => {
    if (!settings) {
        return null
    }

    return {
        filingStatus: settings.filing_status,
        additionalWithholding: Number(settings.additional_withholding),
        reductionWithholding:
            settings.reduced_withholding === null
                ? null
                : Number(settings.reduced_withholding),
        exemptFromWithholding: settings.exempt_from_withholding
    }
}