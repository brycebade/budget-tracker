export const federal2027 = {
    year: 2027,

    w4Adjustments: {
        single_or_married_separately: 8600,
        married_filing_jointly: 12900,
        head_of_household: 8600
    },

    standard: {
        single_or_married_separately: [
            { minimum: 0, base: 0, rate: 0 },
            { minimum: 8000, base: 0, rate: 0.10 },
            { minimum: 20800, base: 1280, rate: 0.12 },
            { minimum: 60025, base: 5987, rate: 0.22 },
            { minimum: 117125, base: 18549, rate: 0.24 },
            { minimum: 216325, base: 42357, rate: 0.32 },
            { minimum: 272550, base: 60349, rate: 0.35 },
            { minimum: 669375, base: 199237.75, rate: 0.37 }
        ],

        married_filing_jointly: [
            { minimum: 0, base: 0, rate: 0 },
            { minimum: 20300, base: 0, rate: 0.10 },
            { minimum: 45900, base: 2560, rate: 0.12 },
            { minimum: 124350, base: 11974, rate: 0.22 },
            { minimum: 238550, base: 37098, rate: 0.24 },
            { minimum: 436950, base: 84714, rate: 0.32 },
            { minimum: 549400, base: 120698, rate: 0.35 },
            { minimum: 813950, base: 213290.50, rate: 0.37 }
        ],

        head_of_household: [
            { minimum: 0, base: 0, rate: 0 },
            { minimum: 16325, base: 0, rate: 0.10 },
            { minimum: 34575, base: 1825, rate: 0.12 },
            { minimum: 85975, base: 7993, rate: 0.22 },
            { minimum: 125425, base: 16672, rate: 0.24 },
            { minimum: 224625, base: 40480, rate: 0.32 },
            { minimum: 280875, base: 58480, rate: 0.35 },
            { minimum: 677675, base: 197360, rate: 0.37 }
        ]
    },

    step2: {
        single_or_married_separately: [
            { minimum: 0, base: 0, rate: 0 },
            { minimum: 8300, base: 0, rate: 0.10 },
            { minimum: 14700, base: 640, rate: 0.12 },
            { minimum: 34313, base: 2993.50, rate: 0.22 },
            { minimum: 62863, base: 9274.50, rate: 0.24 },
            { minimum: 112463, base: 21178.50, rate: 0.32 },
            { minimum: 140575, base: 30174.50, rate: 0.35 },
            { minimum: 338988, base: 99618.88, rate: 0.37 }
        ],

        married_filing_jointly: [
            { minimum: 0, base: 0, rate: 0 },
            { minimum: 16600, base: 0, rate: 0.10 },
            { minimum: 29400, base: 1280, rate: 0.12 },
            { minimum: 68625, base: 5987, rate: 0.22 },
            { minimum: 125725, base: 18549, rate: 0.24 },
            { minimum: 224925, base: 42357, rate: 0.32 },
            { minimum: 281150, base: 60349, rate: 0.35 },
            { minimum: 413425, base: 106645.25, rate: 0.37 }
        ],

        head_of_household: [
            { minimum: 0, base: 0, rate: 0 },
            { minimum: 12463, base: 0, rate: 0.10 },
            { minimum: 21588, base: 912.50, rate: 0.12 },
            { minimum: 47288, base: 3996.50, rate: 0.22 },
            { minimum: 67013, base: 8336, rate: 0.24 },
            { minimum: 116613, base: 20240, rate: 0.32 },
            { minimum: 144738, base: 29240, rate: 0.35 },
            { minimum: 343138, base: 98680, rate: 0.37 },
        ]
    }
}