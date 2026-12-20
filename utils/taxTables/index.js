import { federal2026 } from "./federal2026.js"
import { federal2027 } from "./federal2027.js"

const federalTaxTables = {
    [federal2026.year]: federal2026,
    [federal2027.year]: federal2027
}

export const getFederalTaxTableForPaycheck = (paycheckDate) => {
    if (
        typeof paycheckDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(paycheckDate)
    ) {
        throw new Error("Paycheck date must use YYYY-MM-DD")
    }

    const [year, month, day] = paycheckDate
        .split("-")
        .map(Number)

    const date = new Date(Date.UTC(year, month - 1, day))

    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        throw new Error("Invalid paycheck date")
    }

    const taxTable = federalTaxTables[year]

    if (!taxTable) {
        throw new Error(`Federal withholding table for ${year} is not available.`)
    }

    return taxTable
}