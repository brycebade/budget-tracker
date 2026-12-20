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