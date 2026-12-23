import {
    createAdvancedWorkweekCard,
    createAdvancedEarningRow,
    renderAdvancedWorkweekSummary,
    renderAdvancedPaycheckSummary,
    renderAdvancedDepositDistribution,
    renderAdvancedDepositDistributionError
} from "./advancedPaycheckEstimatorModal.js"
import {
    ADVANCED_EARNING_TYPES,
    EARNING_KIND
} from "./utils/payrollConstants.js"
import { calculateAdvancedGrossPay } from "./utils/advancedPaycheckCalculations.js"
import { estimateAdvancedPaycheck } from "./utils/paycheckEstimate.js"
import {
    getPayPeriodsPerYear,
    buildFederalWithholdingOptions,
    buildMissouriWithholdingOptions
} from "./utils/payrollOptions.js"
import { calculateDepositDistribution } from "./utils/depositCalculations.js"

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

export const initializeAdvancedWorkweeks = (modal, incomeSource, paycheckSettings) => {
    const workWeeksContainer = modal.querySelector("#advancedWorkweeksContainer")
    const addWorkweekButton = modal.querySelector("#addAdvancedWorkweekButton")
    const paycheckDateInput = modal.querySelector("#advancedEstimatorPaycheckDate")
    const payPeriodsPerYear = getPayPeriodsPerYear(incomeSource.frequency)
    const federalOptions = buildFederalWithholdingOptions(paycheckSettings.federalWithholdingSettings)
    const missouriOptions = buildMissouriWithholdingOptions(paycheckSettings.missouriWithholdingSettings)

    const updatePaycheckEstimate = () => {
        const grossPayDisplay = modal.querySelector("#advancedEstimatorGrossPay")
        const totalHoursDisplay = modal.querySelector("#advancedEstimatorTotalPaidHours")
        const errorDisplay = modal.querySelector("#advancedEstimatorError")
        const paycheckSummary = modal.querySelector("#advancedEstimatorPaycheckSummary")
        const depositDistribution = modal.querySelector("#advancedEstimatorDepositDistribution")

        try {
            const workweeks = collectAdvancedWorkweeks(modal, incomeSource)
            const workweekCards = modal.querySelectorAll(".advancedWorkweek")

            const result = estimateAdvancedPaycheck(
                workweeks,
                paycheckSettings.deductions,
                {
                    paycheckDate: paycheckDateInput.value,
                    payPeriodsPerYear,
                    federalOptions,
                    missouriOptions
                }
            )

            workweekCards.forEach((card, index) => {
                const summary = card.querySelector(".advancedWorkweekSummary")

                renderAdvancedWorkweekSummary(summary, result.weeklyResults[index])
            })

            grossPayDisplay.textContent = result.grossPay.toLocaleString(
                "en-US",
                {
                    style: "currency",
                    currency: "USD"
                }
            )

            totalHoursDisplay.textContent = result.totalPaidHours.toFixed(2)

            renderAdvancedPaycheckSummary(paycheckSummary, result)
            try {
                const allocations = calculateDepositDistribution(result.estimatedFinalNetPay, paycheckSettings.depositRules)

                renderAdvancedDepositDistribution(depositDistribution, allocations, paycheckSettings.accounts)
            } catch (distributionError) {
                renderAdvancedDepositDistributionError(depositDistribution, distributionError.message)
            }

            errorDisplay.hidden = true
            errorDisplay.textContent = ""
        } catch (error) {
            grossPayDisplay.textContent = "—"
            totalHoursDisplay.textContent = "—"
            errorDisplay.textContent = error.message
            errorDisplay.hidden = false
            paycheckSummary.replaceChildren()
            paycheckSummary.hidden = true
            depositDistribution.replaceChildren()
            depositDistribution.hidden = true

            modal.querySelectorAll(".advancedWorkweekSummary").forEach(summary => {
                summary.replaceChildren()
                summary.hidden = true
            })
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
            updatePaycheckEstimate()
        })

        addEarningButton.addEventListener("click", () => {
            addEarningRow(card, updatePaycheckEstimate)
        })

        workWeeksContainer.appendChild(card)

        addEarningRow(card, updatePaycheckEstimate)

        refreshWorkweekTitles()
    }

    addWorkweekButton.addEventListener("click", addWorkweek)

    const initialWorkweekCount =
        incomeSource.frequency === "biweekly" ? 2 : 1

    for (let i = 0; i < initialWorkweekCount; i++) {
        addWorkweek()
    }

    workWeeksContainer.addEventListener("input", updatePaycheckEstimate)
    workWeeksContainer.addEventListener("change", updatePaycheckEstimate)
    paycheckDateInput.addEventListener("change", updatePaycheckEstimate)

    updatePaycheckEstimate()
}