import { ADVANCED_EARNING_TYPES } from "./utils/payrollConstants.js"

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
    `

    return card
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