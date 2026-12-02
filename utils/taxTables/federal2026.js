export const federal2026 = {
    year: 2026,

    w4Adjustments: {
        single_or_married_separately: 8600,
        married_filing_jointly: 12900,
        head_of_household: 8600
    },

    standard: {
        single_or_married_separately: [
            { minimum: 0, base: 0, rate: 0 },
            { minimum: 7500, base: 0, rate: 0.10 },
            { minimum: 19900, base: 1240, rate: 0.12 },
            { minimum: 57900, base: 5800, rate: 0.22 },
            { minimum: 113200, base: 17966, rate: 0.24 },
            { minimum: 209275, base: 41024, rate: 0.32 },
            { minimum: 263725, base: 58448, rate: 0.35 },
            { minimum: 648100, base: 192979.25, rate: 0.37 }
        ],

        married_filing_jointly: [
            { minimum: 0, base: 0, rate: 0 },
            { minimum: 19300, base: 0, rate: 0.10 },
            { minimum: 44100, base: 2480, rate: 0.12 },
            { minimum: 120100, base: 11600, rate: 0.22 },
            { minimum: 230700, base: 35932, rate: 0.24 },
            { minimum: 422850, base: 82048, rate: 0.32 },
            { minimum: 531750, base: 116896, rate: 0.35 },
            { minimum: 788000, base: 206583.50, rate: 0.37 }
        ],

        head_of_household: [
            { minimum: 0, base: 0, rate: 0 },
            { minimum: 15550, base: 0, rate: 0.10 },
            { minimum: 33250, base: 1770, rate: 0.12 },
            { minimum: 83000, base: 7740, rate: 0.22 },
            { minimum: 121250, base: 16155, rate: 0.24 },
            { minimum: 217300, base: 39207, rate: 0.32 },
            { minimum: 271750, base: 56631, rate: 0.35 },
            { minimum: 656150, base: 191171, rate: 0.37 }
        ]
    },

    step2: {
        single_or_married_separately: [
            { minimum: 0, base: 0, rate: 0 },
            { minimum: 8050, base: 0, rate: 0.10 },
            { minimum: 14250, base: 620, rate: 0.12 },
            { minimum: 33250, base: 2900, rate: 0.22 },
            { minimum: 60900, base: 8983, rate: 0.24 },
            { minimum: 108938, base: 20512, rate: 0.32 },
            { minimum: 136163, base: 29224, rate: 0.35 },
            { minimum: 328350, base: 96489.63, rate: 0.37 }
        ],

        married_filing_jointly: [
            { minimum: 0, base: 0, rate: 0 },
            { minimum: 16100, base: 0, rate: 0.10 },
            { minimum: 28500, base: 1240, rate: 0.12 },
            { minimum: 66500, base: 5800, rate: 0.22 },
            { minimum: 121800, base: 17966, rate: 0.24 },
            { minimum: 217875, base: 41024, rate: 0.32 },
            { minimum: 272325, base: 58448, rate: 0.35 },
            { minimum: 400450, base: 103291.75, rate: 0.37 }
        ],

        head_of_household: [
            { minimum: 0, base: 0, rate: 0 },
            { minimum: 12075, base: 0, rate: 0.10 },
            { minimum: 20925, base: 885, rate: 0.12 },
            { minimum: 45800, base: 3870, rate: 0.22 },
            { minimum: 64925, base: 8077.50, rate: 0.24 },
            { minimum: 112950, base: 19603.50, rate: 0.32 },
            { minimum: 140175, base: 28315.50, rate: 0.35 },
            { minimum: 332375, base: 95585.50, rate: 0.37 },
        ]
    }
}