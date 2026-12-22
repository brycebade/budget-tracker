import {
    createAdvancedWorkweekCard,
    createAdvancedEarningRow
} from "./advancedPaycheckEstimatorModal.js"
import {
    ADVANCED_EARNING_TYPES,
    EARNING_KIND
} from "./utils/payrollConstants.js"
import { calculateAdvancedGrossPay } from "./utils/advancedPaycheckCalculations.js"

const collectAdvancedWorkweeks = (modal, incomeSource) => {
    const workweekCards = modal.querySelectorAll(".advancedWorkweek")

    return Array.from(workweekCards).map(card => {
        const earningRows = card.querySelectorAll(".advancedEarningRow")

        const earnings = Array.from(earningRows).map(row => {
            const earningType = row.querySelector(".advancedEarningType").value
            const config = ADVANCED_EARNING_TYPES[earningType]
            const valueInput = row.querySelector(".advancedEarningValue")

            if (!valueInput.validity.valid) {
                throw new Error("Invalid earning hours or amount")
            }

            const value = Number(valueInput.value)

            if (config.kind === EARNING_KIND.FIXED) {
                return {
                    kind: config.kind,
                    earningType,
                    amount: value,
                    includeInRegularRate: row.querySelector(".advancedIncludeInRegularRate").checked
                }
            }

            if (config.kind === EARNING_KIND.PAID_LEAVE) {
                return {
                    kind: config.kind,
                    earningType,
                    hours: value
                }
            }

            const differentialInput = row.querySelector(".advancedDifferentialPercent")

            if (!differentialInput.validity.valid) {
                throw new Error("Invalid shift differential")
            }

            return {
                kind: config.kind,
                earningType,
                payType: config.payType,
                hours: value,
                differentialPercent: Number(differentialInput.value)
            }
        })

        return {
            hourlyRate: Number(incomeSource.hourly_rate),
            overtimeMultiplier: Number(incomeSource.overtime_multiplier),
            startDate: card.querySelector(".advancedWeekStartDate").value || null,
            endDate: card.querySelector(".advancedWeekEndDate").value || null,
            earnings
        }
    })
}

const addEarningRow = (workweekCard, onChange) => {
    const container = workweekCard.querySelector(".advancedEarningsContainer")
    const row = createAdvancedEarningRow()
    const typeSelect = row.querySelector(".advancedEarningType")
    const valueInput = row.querySelector(".advancedEarningValue")
    const valueLabel = row.querySelector(".advancedEarningValueLabel")
    const differentialField = row.querySelector(".advancedDifferentialField")
    const differentialInput = row.querySelector(".advancedDifferentialPercent")
    const regularRateField = row.querySelector(".advancedRegularRateField")
    const regularRateCheckbox = row.querySelector(".advancedIncludeInRegularRate")
    const removeButton = row.querySelector(".removeAdvancedEarningButton")

    const updateEarningFields = () => {
        const earning = ADVANCED_EARNING_TYPES[typeSelect.value]

        const isFixed = earning.kind === EARNING_KIND.FIXED
        const isWorked = earning.kind === EARNING_KIND.WORKED

        const nextLabel = isFixed ? "Amount ($)" : "Hours"

        if (valueLabel.textContent !== nextLabel) {
            valueInput.value = "0"
        }

        valueLabel.textContent = nextLabel

        differentialField.hidden = !isWorked
        differentialInput.disabled = !isWorked

        if (!isWorked) {
            differentialInput.value = "0"
        }

        regularRateField.hidden = !isFixed
        regularRateCheckbox.disabled = !isFixed

        regularRateCheckbox.checked = earning.includeInRegularRate === true
    }

    typeSelect.addEventListener("change", updateEarningFields)
    removeButton.addEventListener("click", () => {
        row.remove()
        onChange()
    })

    container.appendChild(row)

    updateEarningFields()
    onChange()
}

export const initializeAdvancedWorkweeks = (modal, incomeSource) => {
    const workWeeksContainer = modal.querySelector("#advancedWorkweeksContainer")
    const addWorkweekButton = modal.querySelector("#addAdvancedWorkweekButton")

    const updateGrossEstimate = () => {
        const grossPayDisplay = modal.querySelector("#advancedEstimatorGrossPay")
        const totalHoursDisplay = modal.querySelector("#advancedEstimatorTotalPaidHours")
        const errorDisplay = modal.querySelector("#advancedEstimatorError")

        try {
            const workweeks = collectAdvancedWorkweeks(modal, incomeSource)
            const result = calculateAdvancedGrossPay(workweeks)

            grossPayDisplay.textContent = result.grossPay.toLocaleString(
                "en-US",
                {
                    style: "currency",
                    currency: "USD"
                }
            )

            totalHoursDisplay.textContent = result.totalPaidHours.toFixed(2)

            errorDisplay.hidden = true
            errorDisplay.textContent = ""
        } catch (error) {
            grossPayDisplay.textContent = "—"
            totalHoursDisplay.textContent = "—"
            errorDisplay.textContent = error.message
            errorDisplay.hidden = false
        }
    }

    const refreshWorkweekTitles = () => {
        const workweeks = workWeeksContainer.querySelectorAll(".advancedWorkweek")

        workweeks.forEach((week, index) => {
            week.querySelector(".advancedWorkweekTitle").textContent = `Workweek ${index + 1}`
            week.querySelector(".removeAdvancedWorkweekButton").disabled = workweeks.length === 1
        })
    }

    const addWorkweek = () => {
        const card = createAdvancedWorkweekCard()
        const removeButton = card.querySelector(".removeAdvancedWorkweekButton")
        const addEarningButton = card.querySelector(".addAdvancedEarningButton")

        removeButton.addEventListener("click", () => {
            card.remove()
            refreshWorkweekTitles()
            updateGrossEstimate()
        })

        addEarningButton.addEventListener("click", () => {
            addEarningRow(card, updateGrossEstimate)
        })

        workWeeksContainer.appendChild(card)

        addEarningRow(card, updateGrossEstimate)

        refreshWorkweekTitles()
    }

    addWorkweekButton.addEventListener("click", addWorkweek)

    const initialWorkweekCount =
        incomeSource.frequency === "biweekly" ? 2 : 1

    for (let i = 0; i < initialWorkweekCount; i++) {
        addWorkweek()
    }

    workWeeksContainer.addEventListener("input", updateGrossEstimate)
    workWeeksContainer.addEventListener("change", updateGrossEstimate)

    updateGrossEstimate()
}