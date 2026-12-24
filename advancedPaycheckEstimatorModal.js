import { 
    ADVANCED_EARNING_TYPES,
    EARNING_KIND
} from "./utils/payrollConstants.js"

const earningColors = Object.freeze({
    regular: "#2563eb",
    overtime: "#d97706",
    holiday_overtime: "#7c3aed",
    paid_holiday: "#a855f7",
    vacation: "#059669",
    sick: "#0891b2",
    personal: "#64748b"
})

const depositColors = Object.freeze([
    "#3b82f6",
    "#8b5cf6",
    "#14b8a6",
    "#f59e0b",
    "#ec4899",
    "#6366f1"
])

const formatCurrency = (amount) => {
    return amount.toLocaleString("en-US", {
        style: "currency",
        currency: "USD"
    })
}

const createPaycheckSummaryRow = (label, amount) => {
    const row = document.createElement("div")
    row.className = "flex justify-between items-center gap-3 text-sm"

    const description = document.createElement("span")
    description.textContent = label

    const value = document.createElement("span")
    value.classname = "tabular-nums"
    value.textContent = formatCurrency(amount)

    row.append(description, value)

    return row
}

export const createAdvancedEarningRow = () => {
    const row = document.createElement("div")

    row.className = "advancedEarningRow border border-base-300 rounded-lg p-3 space-y-3"

    const earningOptions = Object.entries(ADVANCED_EARNING_TYPES)
        .map(([value, earning]) => {
            return `<option value="${value}">${earning.label}</option>`
        })
        .join("")

    row.innerHTML = `
        <label>
            <span class="label">Earning Type</span>
            <select class="select select-bordered w-full advancedEarningType">
                ${earningOptions}
            </select>
        </label>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label>
                <span class="label advancedEarningValueLabel">Hours</span>
                <input
                    type="number"
                    class="input input-bordered w-full advancedEarningValue"
                    min="0"
                    step="0.01"
                    value="0"
                />
            </label>

            <label class="advancedDifferentialField">
                <span class="label">Shift Differential (%)</span>
                <input
                    type="number"
                    class="input input-bordered w-full advancedDifferentialPercent"
                    min="0"
                    step="0.01"
                    value="0"
                />
            </label>
        </div>

        <label class="advancedRegularRateField" hidden>
            <input
                type="checkbox"
                class="checkbox advancedIncludeInRegularRate"
            />
            Include in adjusted regular rate
        </label>

        <button
            type="button"
            class="btn btn-sm btn-error btn-outline removeAdvancedEarningButton"
        >
            Remove Earning
        </button>
    `

    return row
}

export const createAdvancedWorkweekCard = () => {
    const card = document.createElement("section")

    card.className = "advancedWorkweek border border-base-300 rounded-lg p-4 space-y-3"

    card.innerHTML = `
        <div class="flex justify-between items-center">
            <h4 class="font-semibold advancedWorkweekTitle"></h4>

            <button
                type="button"
                class="btn btn-sm btn-ghost removeAdvancedWorkweekButton"
            >
                Remove
            </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label>
                <span class="label">Start Date</span>
                <input
                    type="date"
                    class="input input-bordered w-full advancedWeekStartDate"
                />
            </label>

            <label>
                <span class="label">End Date</span>
                <input
                    type="date"
                    class="input input-bordered w-full advancedWeekEndDate"
                />
            </label>
        </div>

        <div class="advancedEarningsContainer space-y-3"></div>

        <button
            type="button"
            class="btn btn-sm btn-outline addAdvancedEarningButton"
        >
            + Add Earning
        </button>

        <div
            class="advancedWorkweekSummary border-t border-base-300 pt-3 space-y-3"
            hidden
        ></div>
    `

    return card
}

export const renderAdvancedWorkweekSummary = (container, week) => {
    container.replaceChildren()

    const hourlyEarnings = week.earningsBreakdown.filter(earning =>
        earning.kind !== EARNING_KIND.FIXED &&
        earning.hours > 0
    )

    const fixedEarnings = week.earningsBreakdown.filter(earning =>
        earning.kind === EARNING_KIND.FIXED &&
        earning.amount > 0
    )

    const earnings = [...hourlyEarnings, ...fixedEarnings]

    container.hidden = earnings.length === 0

    if (earnings.length === 0) {
        return
    }

    const formatCurrency = amount =>
        amount.toLocaleString("en-US", {
            style: "currency",
            currency: "USD"
        })

    container.innerHTML = `
        <div class="flex justify-between items-center">
            <h4 class="font-semibold">Weekly Earnings</h4>
            <span class="weeklyPaidHours text-sm"></span>
        </div>

        <div
            class="weeklyHoursBar flex h-3 rounded-full overflow-hidden"
            aria-hidden="true"
        ></div>

        <div class="weeklyEarningLines space-y-2"></div>

        <div class="flex justify-between border-t border-base-300 pt-3">
            <span class="font-semibold">Weekly Gross Pay</span>
            <span class="weeklyGrossPay font-bold"></span>
        </div>
    `

    container.querySelector(".weeklyPaidHours").textContent = `${week.totalPaidHours.toFixed(2)} paid hours`
    container.querySelector(".weeklyGrossPay").textContent = formatCurrency(week.grossPay)

    const bar = container.querySelector(".weeklyHoursBar")
    const lines = container.querySelector(".weeklyEarningLines")

    if (week.totalPaidHours === 0) {
        bar.remove()
    }

    for (const earning of earnings) {
        const isFixed = earning.kind === EARNING_KIND.FIXED
        const color = earningColors[earning.earningType] ?? "#64748b"
        let label = ADVANCED_EARNING_TYPES[earning.earningType].label

        if (earning.differentialPercent > 0) {
            label += ` (+${earning.differentialPercent} %)`
        }

        if (!isFixed) {
            const segment = document.createElement("div")

            segment.style.width = `${earning.hours / week.totalPaidHours * 100}%`
            segment.style.backgroundColor = color

            bar.appendChild(segment)
        }

        const row = document.createElement("div")
        row.className = "flex justify-between items-center gap-3 text-sm"

        const description = document.createElement("div")
        description.className = "flex items-center gap-2"

        if (!isFixed) {
            const dot = document.createElement("span")

            dot.className = "w-2.5 h-2.5 rounded-full shrink-0"
            dot.style.backgroundColor = color

            description.appendChild(dot)
        }

        const text = document.createElement("span")
        text.textContent = isFixed
            ? label
            : `${label} • ${earning.hours.toFixed(2)} hrs`

        description.appendChild(text)

        const amount = document.createElement("span")
        amount.textContent = formatCurrency(earning.amount)

        row.append(description, amount)

        lines.appendChild(row)
    }
}

export const renderAdvancedPaycheckSummary = (container, result) => {
    container.replaceChildren()

    container.hidden = false
    
    container.innerHTML = `
        <h4 class="font-semibold text-lg">
            Paycheck Summary
        </h4>

        <div class="paycheckDeductionLines space-y-2"></div>
        <div class="paycheckTaxLines space-y-2"></div>

        <div class="flex justify-between items-center border-t border-base-300 pt-3">
            <span class="font-semibold">
                Total Deductions and Taxes
            </span>

            <span class="paycheckTotalDeductions font-semibold tabular-nums"></span>
        </div>

        <div class="border-t border-base-300 pt-4">
            <p class="text-sm text-base-content/70">
                Estimated Take-Home Pay
            </p>

            <p class="paycheckNetPay text-3xl font-bold text-success tabular-nums"></p>
        </div>
    `

    const deductionLines = container.querySelector(".paycheckDeductionLines")

    for (const deduction of result.deductionsBreakdown) {
        deductionLines.appendChild(
            createPaycheckSummaryRow(
                deduction.name,
                -deduction.amount
            )
        )
    }

    const taxLines = container.querySelector(".paycheckTaxLines")

    const automaticTaxes = [
        {
            label: "Social Security",
            amount: result.automaticFicaApplied.socialSecurity
        },
        {
            label: "Medicare",
            amount: result.automaticFicaApplied.medicare
        },
        {
            label: "Additional Medicare",
            amount: result.automaticFicaApplied.additionalMedicare
        },
        {
            label: "Federal Withholding",
            amount: result.automaticFederalWithholding
        },
        {
            label: "Missouri Withholding",
            amount: result.automaticMissouriWithholding
        }
    ]

    for (const tax of automaticTaxes) {
        if (tax.amount > 0) {
            taxLines.appendChild(
                createPaycheckSummaryRow(
                    tax.label,
                    -tax.amount
                )
            )
        }
    }

    const totalDeductions = result.grossPay - result.estimatedFinalNetPay

    container.querySelector(".paycheckTotalDeductions").textContent = formatCurrency(totalDeductions)
    container.querySelector(".paycheckNetPay").textContent = formatCurrency(result.estimatedFinalNetPay)
}

export const renderAdvancedDepositDistribution = (container, allocations, accounts) => {
    container.replaceChildren()
    container.hidden = false

    const heading = document.createElement("h4")
    heading.className = "font-semibold text-lg"
    heading.textContent = "Deposit Distribution"

    container.appendChild(heading)

    const totalDistributed = allocations.reduce(
        (total, allocation) => total + allocation.amount,
        0
    )

    const distributionBar = document.createElement("div")
    distributionBar.className = "flex h-3.5 w-full overflow-hidden round-full bg-base-300"

    container.appendChild(distributionBar)

    for (const [index, allocation] of allocations.entries()) {
        const account = accounts.find(
            account => account.id === allocation.accountId
        )

        const color = depositColors[index % depositColors.length]

        const percentage = totalDistributed > 0
            ? allocation.amount / totalDistributed * 100
            : 0

        const segment = document.createElement("div")
        segment.style.width = `${percentage}%`
        segment.style.backgroundColor = color

        distributionBar.appendChild(segment)

        const accountName = account?.name ?? "Unknown Account"

        const row = createPaycheckSummaryRow(accountName, allocation.amount)

        const description = row.firstElementChild
        description.className = "flex items-center gap-2"

        const indicator = document.createElement("span")
        indicator.className = "w-3 h-3 rounded-sm shrink-0"
        indicator.style.backgroundColor = color

        description.prepend(indicator)

        const percentageLabel = document.createElement("span")
        percentageLabel.className = "text-xs text-base-content/60"
        percentageLabel.textContent = `${percentage.toFixed(1)}%`

        description.appendChild(percentageLabel)
        container.appendChild(row)
    }

    const totalRow = createPaycheckSummaryRow("Total Distributed", totalDistributed)
    totalRow.classList.add(
        "border-t",
        "border-base-300",
        "pt-3",
        "font-semibold"
    )

    container.appendChild(totalRow)
}

export const renderAdvancedDepositDistributionError = (container, message) => {
    container.replaceChildren()
    container.hidden = false

    const heading = document.createElement("h4")
    heading.className = "font-semibold text-lg"
    heading.textContent = "Deposit Distribution"

    const errorMessage = document.createElement("p")
    errorMessage.className = "text-sm text-warning"
    errorMessage.textContent = message

    container.append(heading, errorMessage)
}

export const renderAdvancedPaycheckEstimatorModal = (incomeSource, paycheckDate = "") => {
    const existingModal = document.getElementById("advancedPaycheckEstimatorModal")

    if (existingModal) {
        existingModal.remove()
    }

    document.body.insertAdjacentHTML("beforeend", `
            <dialog id="advancedPaycheckEstimatorModal" class="modal">
                <div class="modal-box max-w-2xl">

                    <h3 class="text-lg font-bold">
                        Advanced Paycheck Estimate
                    </h3>

                    <p
                        id="advancedEstimatorIncomeSourceName"
                        class="text-sm text-base-content/70 mb-4"
                    ></p>

                    <div class="mb-4">
                        <label class="label" for="advancedEstimatorPaycheckDate">
                            Paycheck Date
                        </label>

                        <input
                            type="date"
                            id="advancedEstimatorPaycheckDate"
                            class="input input-bordered w-full"
                            required
                        />
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label class="label">Hourly Rate ($)</label>
                            <input
                                type="number"
                                id="advancedEstimatorHourlyRate"
                                class="input input-bordered w-full"
                                readonly
                            />
                        </div>

                        <div>
                            <label class="label">Overtime Multiplier</label>
                            <input
                                type="number"
                                id="advancedEstimatorOvertimeMultiplier"
                                class="input input-bordered w-full"
                                readonly
                            />
                        </div>
                    </div>

                    <div
                        id="advancedWorkweeksContainer"
                        class="space-y-4"
                    ></div>

                    <button
                        type="button"
                        id="addAdvancedWorkweekButton"
                        class="btn btn-sm btn-outline mt-3"
                    >
                        + Add Workweek
                    </button>

                    <div class="card bg-base-200 mt-4">
                        <div class="card-body">
                            <p class="text-sm text-base-content/70">
                                Total Paid Hours
                            </p>

                            <p id="advancedEstimatorTotalPaidHours" class="text-xl font-semibold">
                                0.00
                            </p>

                            <p class="text-sm text-base-content/70">
                                Estimated Gross Pay
                            </p>

                            <p id="advancedEstimatorGrossPay" class="text-2xl font-bold">
                                $0.00
                            </p>

                            <p id="advancedEstimatorError" class="text-sm text-error" hidden></p>

                            <div
                                id="advancedEstimatorPaycheckSummary"
                                class="border-t border-base-300 pt-4 mt-4 space-y-4"
                                hidden
                            ></div>

                            <div
                                id="advancedEstimatorDepositDistribution"
                                class="border-t border-base-300 pt-4 mt-4 space-y-3"
                                hidden
                            ></div>
                        </div>
                    </div>

                    <div class="modal-action">
                        <button
                            type="button"
                            id="closeAdvancedPaycheckEstimatorButton"
                            class="btn"
                        >
                            Close
                        </button>
                    </div>

                </div>
            </dialog>
        `)

        const modal = document.getElementById("advancedPaycheckEstimatorModal")

        modal.querySelector("#advancedEstimatorIncomeSourceName").textContent = incomeSource.name
        modal.querySelector("#advancedEstimatorPaycheckDate").value = paycheckDate
        modal.querySelector("#advancedEstimatorHourlyRate").value = incomeSource.hourly_rate
        modal.querySelector("#advancedEstimatorOvertimeMultiplier").value = incomeSource.overtime_multiplier

    return modal
}