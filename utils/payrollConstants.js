export const EARNING_KIND = Object.freeze({
    WORKED: "worked",
    PAID_LEAVE: "paid_leave",
    FIXED: "fixed"
})

export const WORKED_PAY_TYPE = Object.freeze({
    REGULAR: "regular",
    OVERTIME: "overtime",
    HOLIDAY_OVERTIME: "holiday_overtime"
})

export const DEDUCTION_METHOD = Object.freeze({
    FIXED: "fixed",
    PERCENTAGE: "percentage"
})

export const DEDUCTION_BASIS = Object.freeze({
    GROSS_PAY: "gross_pay",
    ELIGIBLE_EARNINGS: "eligible_earnings"
})

export const ROUNDING_METHOD = Object.freeze({
    NEAREST: "nearest",
    UP: "up",
    DOWN: "down"
})

export const DEDUCTION_CATEGORY = Object.freeze({
    TAX: "tax"
})

export const TAX_TYPE = Object.freeze({
    FEDERAL_INCOME: "federal_income",
    STATE_INCOME: "state_income",
    SOCIAL_SECURITY: "social_security",
    MEDICARE: "medicare",
    ADDITIONAL_MEDICARE: "additional_medicare"
})

export const ADVANCED_EARNING_TYPES = Object.freeze({
    regular: {
        label: "Regular Hours",
        kind: EARNING_KIND.WORKED,
        payType: WORKED_PAY_TYPE.REGULAR
    },
    overtime: {
        label: "Overtime",
        kind: EARNING_KIND.WORKED,
        payType: WORKED_PAY_TYPE.OVERTIME
    },
    holiday_overtime: {
        label: "Holiday Overtime",
        kind: EARNING_KIND.WORKED,
        payType: WORKED_PAY_TYPE.HOLIDAY_OVERTIME
    },
    paid_holiday: {
        label: "Paid Holiday",
        kind: EARNING_KIND.PAID_LEAVE
    },
    vacation: {
        label: "Vacation",
        kind: EARNING_KIND.PAID_LEAVE
    },
    sick: {
        label: "Sick Leave",
        kind: EARNING_KIND.PAID_LEAVE
    },
    personal: {
        label: "Personal Leave",
        kind: EARNING_KIND.PAID_LEAVE
    },
    on_call: {
        label: "On-Call Compensation",
        kind: EARNING_KIND.FIXED,
        includeInRegularRate: true
    },
    other_fixed: {
        label: "Other Fixed Earnings",
        kind: EARNING_KIND.FIXED,
        includeInRegularRate: false
    }
})