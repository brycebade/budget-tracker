export const renderIncomeMissouriWithholdingModal = (settings = null) => {
    const existingModal = document.getElementById("incomeMissouriWithholdingModal")

    if (existingModal) {
        existingModal.remove()
    }

    document.body.insertAdjacentHTML("beforeend", `
        <dialog id="incomeMissouriWithholdingModal" class="modal">
            <div class="modal-box max-w-xl">
                <h3 class="text-lg font-bold mb-2">
                    Configure Missouri Withholding
                </h3>

                <p class="text-sm text-base-content/70 mb-5">
                    Enter the Missouri withholding settings from your Form MO W-4.
                </p>

                <form id="missouriWithholdingForm" class="space-y-4">

                    <div>
                        <label class="label" for="missouriFilingStatus">
                            Filing Status
                        </label>

                        <select
                            id="missouriFilingStatus"
                            class="select select-bordered w-full"
                            required
                        >
                            <option value="">Select Filing Status</option>
                            <option value="single>Single</option>
                            <option value="married_spouse_works">Married - Spouse Works</option>
                            <option value="married_filing_separately">Married Filing Separately</option>
                            <option value="married_spouse_does_not_work">Married - Spouse Does Not Work</option>
                            <option value="head_of_household">Head of Household</option>
                        </select>
                    </div>

                    <div>
                        <label class="label" for="missouriAdditionalWithholding">
                            Line 2 - Additional Withholding
                        </label>

                        <input
                            type="number"
                            id="missouriAdditionalWithholding"
                            class="input input-bordered w-full"
                            min="0"
                            step="0.01"
                            value="0"
                            required
                        />

                        <p class="text-xs text-base-content/60 mt-1"
                            Additional Missouri income tax withheld from each paycheck.
                        </p>
                    </div>

                    <div>
                        <label class="label" for="missouriReducedWithholding">
                            Line 3 - Reduced Withholding
                        </label>

                        <input
                            type="number"
                            id="missouriReducedWithholding"
                            class="input input-bordered w-full"
                            min="0"
                            step="0.01"
                            placeholder="Not Configured"
                        />

                        <p class="text-xs text-base-content/60 mt-1">
                            Leave blank to use standard withholding.
                            Enter an amount only if you have specified reduced withholding on your MO W-4.
                        </p>
                    </div>

                    <div class="border-t border-base-300 pt-4">
                        <label class="flex items-start gap-3 cursor-pointer">
                            <input type="checkbox" id="missouriExempt" class="checkbox checkbox-sm mt-1"/>

                            <span>
                                <span class="font-medium block">
                                    Line 4 - Exempt from Withholding
                                </span>

                                <span class="text-xs text-base-content/60">
                                    Select only if you have claimed exemption with your employer.
                                </span>
                            </span>
                        </label>
                    </div>

                    <div class="modal-action">
                        <button
                            type="button"
                            id="closeMissouriWithholdingButton"
                            class="btn"
                        >
                            Close
                        </button>

                        <button
                            type="submit"
                            id="saveMissouriWithholdingButton"
                            class="btn btn-primary"
                        >
                            Save Changes
                        </button>
                    </div>

                </form>
            </div>
        </dialog>
    `)

    const modal = document.getElementById("incomeMissouriWithholdingModal")
    modal.querySelector("#missouriFilingStatus").value = settings?.filing_status ?? ""
    modal.querySelector("#missouriAdditionalWithholding").value = settings?.additional_withholding ?? 0
    modal.querySelector("#missouriReducedWithholding").value = settings?.reduced_withholding ?? ""
    modal.querySelector("#missouriExempt").value = settings?.exempt_from_withholding === true

    return modal
}