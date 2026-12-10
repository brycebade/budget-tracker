import { API_BASE_URL } from "./apiConfig.js"

const INCOME_SOURCES_URL = 
    `${API_BASE_URL}/api/income-sources`

export const getIncomeSources = async () => {
    const response = await fetch(INCOME_SOURCES_URL)

    if (!response.ok) {
        throw new Error("Failed to load income sources")
    }

    return response.json()
}

export const updateIncomeSource = async (id, incomeSourceData) => {
    const response = await fetch(`${INCOME_SOURCES_URL}/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(incomeSourceData)
    })

    if (!response.ok) {
        throw new Error("Failed to update income source")
    }

    return response.json()
}

export const deactivateIncomeSources = async (id) => {
    const response = await fetch(
        `${INCOME_SOURCES_URL}/${id}/deactivate`,
        {
            method: "PUT"
        }
    )

    if (!response.ok) {
        throw new Error("Failed to deactivate income source")
    }

    return response.json()
}

export const reactivateIncomeSource = async (id) => {
    const response = await fetch(
        `${INCOME_SOURCES_URL}/${id}/reactivate`,
        {
            method: "PUT"
        }
    )

    if (!response.ok) {
        throw new Error("Failed to reactivate income source")
    }

    return response.json()
}

export const createIncomeSource = async (incomeSourceData) => {
    const response = await fetch(INCOME_SOURCES_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(incomeSourceData)
    })

    if (!response.ok) {
        throw new Error("Failed to create income source")
    }

    return response.json()
}

export const getIncomeDepositRules = async (incomeSourceId) => {
    const response = await fetch(
        `${INCOME_SOURCES_URL}/${incomeSourceId}/deposit-rules`
    )

    if (!response.ok) {
        throw new Error("Failed to load income deposit rules")
    }

    return response.json()
}

export const updateIncomeDepositRules = async (incomeSourceId, rules) => {
    const response = await fetch(
        `${INCOME_SOURCES_URL}/${incomeSourceId}/deposit-rules`,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ rules })
        }
    )

    if (!response.ok) {
        throw new Error("Failed to save income deposit rules")
    }

    return response.json()
}

export const getIncomeDeductions = async (incomeSourceId) => {
    const response = await fetch(
        `${INCOME_SOURCES_URL}/${incomeSourceId}/deductions`
    )

    if (!response.ok) {
        throw new Error("Failed to load income deductions")
    }

    return response.json()
}

export const updateIncomeDeductions = async (incomeSourceId, deductions) => {
    const response = await fetch(
        `${INCOME_SOURCES_URL}/${incomeSourceId}/deductions`,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ deductions })
        }
    )

    if (!response.ok) {
        throw new Error("Failed to save income deductions")
    }

    return response.json()
}

export const getIncomeFederalWithholdingSettings = async (incomeSourceId) => {
    const response = await fetch(
        `${INCOME_SOURCES_URL}/${incomeSourceId}/federal-withholding`
    )

    if (!response.ok) {
        throw new Error("Failed to load federal withholding settings")
    }

    return response.json()
}

export const saveIncomeFederalWithholdingSettings = async (
    incomeSourceId,
    settings
) => {
    const response = await fetch(
        `${INCOME_SOURCES_URL}/${incomeSourceId}/federal-withholding`,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(settings)
        }
    )

    if (!response.ok) {
        throw new Error("Failed to save federal withholding settings")
    }

    return response.json()
}

export const getIncomeMissouriWithholdingSettings = async (incomeSourceId) => {
    const response = await fetch(
        `${INCOME_SOURCES_URL}/${incomeSourceId}/missouri-withholding`
    )

    if (!response.ok) {
        throw new Error("Failed to load Missouri withholding settings")
    }

    return response.json()
}

export const saveIncomeMissouriWithholdingSettings = async (incomeSourceId, settings) => {
    const response = await fetch(
        `${INCOME_SOURCES_URL}/${incomeSourceId}/missouri-withholding`,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(settings)
        }
    )

    if (!response.ok) {
        throw new Error("Failed to save Missouri withholding settings")
    }

    return response.json()
}