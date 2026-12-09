CREATE TABLE income_missouri_withholding_settings (
    income_source_id UUID PRIMARY KEY
        REFERENCES income_sources(id)
        ON DELETE CASCADE,

    filing_status TEXT NOT NULL
        CHECK (
            filing_status IN (
                'single',
                'married_spouse_works',
                'married_filing_separately',
                'married_spouse_does_not_work',
                'head_of_household'
            )
        ),

    additional_withholding NUMERIC(12,2) NOT NULL DEFAULT 0
        CHECK (additional_withholding >= 0),

    reduced_withholding NUMERIC(12,2) DEFAULT NULL
        CHECK (reduced_withholding >= 0),

    exempt_from_withholding BOOLEAN NOT NULL DEFAULT FALSE,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        additional_withholding = 0
        OR reduced_withholding IS NULL
    )
);