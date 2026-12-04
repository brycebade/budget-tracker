CREATE TABLE income_federal_withholding_settings (
    income_source_id UUID PRIMARY KEY
        REFERENCES income_sources(id)
        ON DELETE CASCADE,

    filing_status TEXT NOT NULL
        CHECK (
            filing_status IN (
                'single_or_married_separately',
                'married_filing_jointly',
                'head_of_household'
            )
        ),

    step2_checked BOOLEAN NOT NULL DEFAULT FALSE,

    step3_credits NUMERIC(12,2) NOT NULL DEFAULT 0
        CHECK (step3_credits >= 0),

    step4a_other_income NUMERIC(12,2) NOT NULL DEFAULT 0
        CHECK (step4a_other_income >= 0),

    step4b_deductions NUMERIC(12,2) NOT NULL DEFAULT 0
        CHECK (step4b_deductions >= 0),

    step4c_extra_withholding NUMERIC(12,2) NOT NULL DEFAULT 0
        CHECK (step4c_extra_withholding >= 0),

    exempt_from_withholding BOOLEAN NOT NULL DEFAULT FALSE,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);