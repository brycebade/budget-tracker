export const missouriWithholdingTables = {
    2026: {
        year: 2026,

        standardDeductions: {
            single: 16100,
            married_spouse_works: 16100,
            married_filing_separately: 16100,
            married_spouse_does_not_work: 32200,
            head_of_household: 24150
        },

        annualBrackets: [
            { minimum: 0, rate: 0 },
            { minimum: 1348, rate: 0.02 },
            { minimum: 2696, rate: 0.025 },
            { minimum: 4044, rate: 0.03 },
            { minimum: 5392, rate: 0.035 },
            { minimum: 6740, rate: 0.04 },
            { minimum: 8088, rate: 0.045 },
            { minimum: 9436, rate: 0.047 }
        ]
    },

    2027: {
        year: 2027,

        standardDeductions: {
            single: 16600,
            married_spouse_works: 16600,
            married_filing_separately: 16600,
            married_spouse_does_not_work: 33200,
            head_of_household: 24925
        },

        annualBrackets: [
            { minimum: 0, rate: 0 },
            { minimum: 1392, rate: 0.02 },
            { minimum: 2784, rate: 0.025 },
            { minimum: 4176, rate: 0.03 },
            { minimum: 5568, rate: 0.035 },
            { minimum: 6960, rate: 0.04 },
            { minimum: 8352, rate: 0.045 },
            { minimum: 9744, rate: 0.047 },
        ]
    }
}