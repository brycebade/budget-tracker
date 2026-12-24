ALTER TABLE income_deductions
ADD COLUMN calculation_basis TEXT NOT NULL DEFAULT 'gross_pay',
ADD COLUMN excluded_earning_types TEXT[] NOT NULL DEFAULT '{}',
ADD COLUMN rounding_method TEXT NOT NULL DEFAULT 'nearest';

ALTER TABLE income_deductions
ADD CONSTRAINT income_deductions_calculation_basis_check
CHECK (
    calculation_basis IN (
        'gross_pay',
        'eligible_earnings'
    )
);

ALTER TABLE income_deductions
ADD CONSTRAINT income_deductions_rounding_method_check
CHECK (
    rounding_method IN (
        'nearest',
        'up',
        'down'
    )
);