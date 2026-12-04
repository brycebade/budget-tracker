export const renderIncomeFederalWithholdingModal = (settings = null) => {
    const existingModal = document.getElementById("incomeFederalWithholdingModal")

    if (existingModal) {
        existingModal.remove()
    }

    document.body.insertAdjacentHTML("beforeend", `
        <dialog id="incomeFederalWithholdingModal" class="modal">
            <div class="modal-box max-w-xl">
                <h3 class="text-lg font-bold mb-2">
                    Configure Federal Withholding
                </h3>

                <p class="text-sm text-base-content/70 mb-5">
                    Enter the federal withholding settings from your employer's Form W-4.
                </p>

                <form id="federalWithholdingForm" class="space-y-4">
                    <div>
                        <label class="label" for="federalFilingStatus">
                            Filing Status
                        </label>

                        <select
                            id="federalFilingStatus"
                            class="select select-bordered w-full"
                            required
                        >
                            <option value="">Select Filing Status</option>
                            <option value="single_or_married_separately">Single or Married Filing Separately</option>
                            <option value="married_filing_jointly">Married Filing Jointly</option>
                            <option value="head_of_household">Head of Household</option>
                        </select>
                    </div>

                    <label class="flex items-start gap-3 cursor-pointer">
                        <input
                            type="checkbox"
                            id="federalStep2Checked"
                            class="checkbox checkbox-sm mt-1"
                        />

                        <span>
                            <span class="font-medium block">
                                Step 2(c) - Multiple Jobs
                            </span>
                            <span class="text-xs text-base-content/60">
                                Check only if this box is selected on your W-4.
                            </span>
                        </span>
                    </label>

                    <div>
                        <label class="label" for="federalStep3Credits">
                            Step 3 - Dependent and Other Credits
                        </label>
                    
                        <input
                            type="number"
                            id="federalStep3Credits"
                            min="0"
                            step="0.01"
                            value="0"
                            class="input input-bordered w-full"
                            required
                        />

                        <p class="text-xs text-base-content/60 mt-1">
                            Annual credit amount entered on your W-4.
                        </p>
                    </div>

                    <div>
                        <label class="label" for="federalStep4aOtherIncome">
                            Step 4(a) - Other Income
                        </label>

                        <input
                            type="number"
                            id="federalStep4aOtherIncome"
                            min="0"
                            step="0.01"
                            value="0"
                            class="input input-bordered w-full"
                            required
                        />
                    </div>

                    <div>
                        <label class="label" for="federalStep4bDeductions">
                            Step 4(b) - Deductions
                        </label>

                        <input
                            type="number"
                            id="federalStep4bDeductions"
                            min="0"
                            step="0.01"
                            value="0"
                            class="input input-bordered w-full"
                            required
                        />
                    </div>

                    <div>
                        <label class="label" for="federalStep4cExtraWithholding">
                            Step 4(c) - Extra Withholding
                        </label>

                        <input
                            type="number"
                            id="federalStep4cExtraWithholding"
                            min="0"
                            step="0.01"
                            value="0"
                            class="input input-bordered w-full"
                            required
                        />

                        <p class="text-xs text-base-content/60 mt-1">
                            Additional federal tax withheld per paycheck.
                        </p>
                    </div>

                    <div class="border-t border-base-300 pt-4">
                        <label class="flex items-start gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                id="federalExempt"
                                class="checkbox checkbox-sm mt-1"
                            />

                            <span>
                                <span class="font-medium block">
                                    Exempt from Federal Withholding
                                </span>
                                <span class="text-xs text-base-content/60">
                                    Select only if you qualify for exemption and have claimed it with your employer.
                                </span>
                            </span>
                        </label>
                    </div>

                    <div class="modal-action>
                        <button
                            type="button"
                            id="closeFederalWithholdingButton"
                            class="btn"
                        >
                            Close
                        </button>

                        <button
                            type="submit"
                            id="saveFederalWithholdingButton"
                            class="btn btn-primary"
                        >
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>
        </dialog>
    `)

    const modal = document.getElementById("incomeFederalWithholdingModal")

    document.getElementById("federalFilingStatus").value = settings?.filing_status ?? ""
    document.getElementById("federalStep2Checked").checked = settings?.step2_checked === true
    document.getElementById("federalStep3Credits").value = settings?.step3_credits ?? 0
    document.getElementById("federalStep4aOtherIncome").value = settings?.step4a_other_income ?? 0
    document.getElementById("federalStep4bDeductions").value = settings?.step4b_deductions ?? 0
    document.getElementById("federalStep4cExtraWithholding").value = settings?.step4c_extra_withholding ?? 0
    document.getElementById("federalExempt").checked = settings?.exempt_from_withholding === true

    return modal
}