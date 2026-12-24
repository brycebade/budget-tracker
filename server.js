import "dotenv/config"
import express, { request } from "express"
import pg from "pg"
import cors from "cors"

import {
    DEDUCTION_BASIS,
    ROUNDING_METHOD,
    ADVANCED_EARNING_TYPES
} from "./utils/payrollConstants.js"

const { Pool } = pg

const app = express()

app.use(cors())
app.use(express.json())

const PORT = process.env.PORT || 3000

const TEMP_USER_ID = "local-development-user"

if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing from the .env file")
}

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
})

app.get("/api/accounts", async (request, response) => {
    try {
        const result = await pool.query(
            `
                SELECT 
                    accounts.id, 
                    accounts.name, 
                    accounts.type, 
                    accounts.opening_balance, 
                    accounts.created_at,

                    COALESCE((
                        SELECT SUM(
                            CASE
                                WHEN accounts.type IN ('checking', 'savings') THEN
                                    CASE
                                        WHEN t.type IN ('income', 'transfer_in', 'refund')
                                            THEN t.amount
                                        WHEN t.type IN ('expense', 'transfer_out', 'payment', 'fee')
                                            THEN -t.amount
                                        ELSE 0
                                    END

                                WHEN accounts.type = 'credit_card' THEN
                                    CASE
                                        WHEN t.type IN ('expense', 'interest', 'fee')
                                            THEN t.amount
                                        WHEN t.type IN ('payment', 'refund')
                                            THEN -t.amount
                                        ELSE 0
                                    END
                                
                                WHEN accounts.type = 'loan' THEN
                                    CASE
                                        WHEN t.type IN ('interest', 'fee')
                                            THEN t.amount
                                        WHEN t.type = 'payment'
                                            THEN -t.amount
                                        ELSE 0
                                    END

                                ELSE 0
                            END
                        )
                        FROM transactions t
                        WHERE t.account_id = accounts.id
                            AND t.user_id = accounts.user_id
                    
                    ), 0) + accounts.opening_balance AS current_balance,

                    account_terms.account_id AS terms_account_id,
                    account_terms.apr,
                    account_terms.credit_limit,
                    account_terms.statement_closing_date,
                    account_terms.due_day,
                    account_terms.minimum_payment,
                    account_terms.scheduled_payment,
                    account_terms.payment_frequency
                FROM accounts
                LEFT JOIN account_terms
                    ON account_terms.account_id = accounts.id
                WHERE accounts.user_id = $1
                ORDER BY accounts.created_at DESC
            `,
            [TEMP_USER_ID]
        )

        const savedAccounts = result.rows.map((account) => {
            let details = null

            if (account.terms_account_id) {
                details = {
                    apr: account.apr === null
                        ? null 
                        : Number(account.apr),

                    creditLimit: 
                        account.credit_limit === null
                            ? null
                            : Number(account.credit_limit),

                    statementClosingDate:
                        account.statement_closing_date,

                    dueDay: account.due_day,

                    minimumPayment: 
                        account.minimum_payment === null
                        ? null
                        : Number(account.minimum_payment),

                    scheduledPayment:
                        account.scheduled_payment === null
                        ? null
                        : Number(account.scheduled_payment),
                    
                    nextDueDate: account.next_due_date,

                    paymentFrequency:
                        account.payment_frequency
                }
            }

            return {
                id: account.id,
                name: account.name,
                type: account.type,
                opening_balance: Number(account.opening_balance),
                current_balance: Number(account.current_balance),
                created_at: account.created_at,
                details
            }
        })

        response.json(savedAccounts)
    } catch (error) {
        console.error("Failed to load accounts:", error)

        response.status(500).json({
            message: "Failed to load accounts"
        })
    }
})

app.get("/api/health", async (request, response) => {
    try {
        const result = await pool.query(
            "SELECT NOW() AS database_time"
        )

        response.json({
            message: "Backend and database are connected",
            databaseTime: result.rows[0].database_time
        })
    } catch (error) {
        console.error("Database connection failed:", error)

        response.status(500).json({
            message: "Database connection failed"
        })
    }
})

app.post("/api/accounts", async (request, response) => {
    const { name, type, openingBalance, details } = request.body
    
    if (!name || !type || openingBalance === undefined) {
        return response.status(400).json({
            message: "Name, type, and opening balance are required"
        })
    }

    const client = await pool.connect()

    try {
        await client.query("BEGIN")

        const accountResult = await client.query(
            `
                INSERT INTO accounts (
                    user_id,
                    name,
                    type,
                    opening_balance
                )
                VALUES ($1, $2, $3, $4)
                RETURNING 
                    id, 
                    name, 
                    type, 
                    opening_balance, 
                    created_at
            `,
            [
                TEMP_USER_ID,
                name,
                type,
                openingBalance
            ]
        )

        const savedAccount = accountResult.rows[0]
        let savedTerms = null

        if (details) {
            const termsResult = await client.query(
                `
                    INSERT INTO account_terms (
                        account_id,
                        apr,
                        credit_limit,
                        statement_closing_date,
                        due_day,
                        minimum_payment,
                        scheduled_payment,
                        payment_frequency
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                    RETURNING *
                `,
                [
                    savedAccount.id,
                    details.apr,
                    details.creditLimit ?? null,
                    details.statementClosingDate,
                    details.dueDay,
                    details.minimumPayment,
                    details.scheduledPayment,
                    details.paymentFrequency
                ]
            )

            savedTerms = termsResult.rows[0]
        }

        await client.query("COMMIT")

        let formattedTerms = null
        
        if (savedTerms) {
            formattedTerms = {
                apr: 
                    savedTerms.apr === null
                        ? null
                        : Number(savedTerms.apr),

                creditLimit: 
                    savedTerms.credit_limit === null
                    ? null
                    : Number(savedTerms.credit_limit),

                dueDay: savedTerms.due_day,
                paymentFrequency: savedTerms.payment_frequency,
                statementClosingDate: savedTerms.statement_closing_date,

                minimumPayment: 
                    savedTerms.minimum_payment === null
                        ? null
                        : Number(savedTerms.minimum_payment),

                scheduledPayment:
                    savedTerms.scheduled_payment === null
                        ? null
                        : Number(savedTerms.scheduled_payment)
            }
        }

        response.status(201).json({
            ...savedAccount,
            opening_balance: Number(savedAccount.opening_balance),
            details: formattedTerms
        })
    } catch (error) {
        await client.query("ROLLBACK")

        console.error("Failed to create account:", error)

        response.status(500).json({
            message: "Failed to create account"
        })
    } finally {
        client.release()
    }
})

app.post("/api/transactions", async (request, response) => {
    const {
        accountId,
        description,
        amount,
        type,
        category,
        date
    } = request.body

    if (
        !accountId ||
        !description ||
        amount === undefined ||
        !type ||
        !category ||
        !date
    ) {
        return response.status(400).json({
            message: "All transaction fields are required"
        })
    }

    try {
        const result = await pool.query(
            `
                INSERT INTO transactions (
                    user_id,
                    account_id,
                    description,
                    amount,
                    type,
                    category,
                    transaction_date
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                RETURNING
                    id,
                    account_id,
                    description,
                    amount,
                    type,
                    category,
                    transaction_date::text AS transaction_date,
                    created_at
            `,
            [
                TEMP_USER_ID,
                accountId,
                description,
                amount,
                type,
                category,
                date
            ]
        )

        const savedTransaction = {
            ...result.rows[0],
            amount: Number(result.rows[0].amount)
        }

        response.status(201).json(savedTransaction)
    } catch (error) {
        console.error("Failed to create transaction:", error)

        response.status(500).json({
            message: "Failed to create transaction"
        })
    }
})

app.get("/api/transactions", async (request, response) => {
    try {
        const result = await pool.query(
            `
                SELECT
                    id,
                    account_id,
                    bill_payments_id,
                    description,
                    amount,
                    type,
                    category,
                    transaction_date::text AS transaction_date,
                    created_at
                FROM transactions
                WHERE user_id = $1
                ORDER BY transaction_date DESC, created_at DESC
            `,
            [
                TEMP_USER_ID
            ]
        )

        const savedTransactions = result.rows.map((transaction) => ({
            ...transaction,
            amount: Number(transaction.amount)
        }))

        response.json(savedTransactions)
    } catch (error) {
        console.error("Failed to load transactions:", error)

        response.status(500).json({
            message: "Failed to load transactions"
        })
    }
})

app.put("/api/accounts/:id", async (request, response) => {
    const accountId = request.params.id

    const {
        name,
        type,
        openingBalance,
        details,
    } = request.body

    const client = await pool.connect()

    try {
        await client.query("BEGIN")

        const accountResult = await client.query(
            `
                UPDATE accounts
                SET
                    name = $1,
                    type = $2
                WHERE id = $3
                    AND user_id = $4
                RETURNING
                    id,
                    name,
                    type,
                    opening_balance,
                    created_at
            `,
            [
                name,
                type,
                accountId,
                TEMP_USER_ID
            ]
        )

        const updatedAccount = accountResult.rows[0]

        let updatedTerms = null

        if (details) {
            const termsResult = await client.query(
                `
                    INSERT INTO account_terms (
                        account_id,
                        apr,
                        credit_limit,
                        statement_closing_date,
                        due_day,
                        minimum_payment,
                        scheduled_payment,
                        payment_frequency
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)

                    ON CONFLICT (account_id)
                    DO UPDATE SET
                        apr = EXCLUDED.apr,
                        credit_limit = EXCLUDED.credit_limit,
                        statement_closing_date = EXCLUDED.statement_closing_date,
                        due_day = EXCLUDED.due_day,
                        minimum_payment = EXCLUDED.minimum_payment,
                        scheduled_payment = EXCLUDED.scheduled_payment,
                        payment_frequency = EXCLUDED.payment_frequency

                    RETURNING *
                `,
                [
                    accountId,
                    details.apr ?? null,
                    details.creditLimit ?? null,
                    details.statementClosingDate ?? null,
                    details.dueDay ?? null,
                    details.minimumPayment ?? null,
                    details.scheduledPayment ?? null,
                    details.paymentFrequency ?? null
                ]
            )
            updatedTerms = termsResult.rows[0]
        }

        let formattedUpdatedTerms = null
        
        if (updatedTerms) {
            formattedUpdatedTerms = {
                apr: 
                    updatedTerms.apr === null
                        ? null
                        : Number(updatedTerms.apr),

                creditLimit:
                    updatedTerms.credit_limit === null
                        ? null
                        : Number(updatedTerms.credit_limit),

                dueDay: updatedTerms.due_day,
                paymentFrequency: updatedTerms.payment_frequency,
                statementClosingDate: updatedTerms.statement_closing_date,

                minimumPayment: 
                    updatedTerms.minimum_payment === null
                        ? null
                        : Number(updatedTerms.minimum_payment),

                scheduledPayment:
                    updatedTerms.scheduled_payment === null
                        ? null
                        : Number(updatedTerms.scheduled_payment)
            }
        }

        await client.query("COMMIT")

        response.json({
            ...updatedAccount,
            opening_balance: Number(updatedAccount.opening_balance),
            details: formattedUpdatedTerms
        })

    } catch (error) {
        await client.query("ROLLBACK")

        console.error("Failed to update account:", error)

        response.status(500).json({
            message: "Failed to update account"
        })
    } finally {
        client.release()
    }
})

app.delete("/api/accounts/:id", async (request, response) => {
    const accountId = request.params.id

    try {
        const result = await pool.query(
            `
                DELETE FROM accounts
                WHERE id = $1
                    AND user_id = $2
                RETURNING id
            `,
            [
                accountId,
                TEMP_USER_ID
            ]
        )

        response.json({
            deletedId: result.rows[0]?.id ?? null
        })
    } catch (error) {
        console.error("Failed to delete account:", error)

        response.status(500).json({
            message: "Failed to delete account"
        })
    }
})

app.get("/api/bills", async (request, response) => {
    try {
        const result = await pool.query(
            `
                SELECT
                    id,
                    name,
                    category,
                    expected_amount,
                    minimum_payment,
                    planned_payment,
                    due_day,
                    frequency,
                    anchor_date,
                    funding_account_id,
                    linked_account_id,
                    active,
                    created_at
                FROM bills
                WHERE user_id = $1
                ORDER BY due_day ASC
            `,
            [
                TEMP_USER_ID
            ]
        )

        const savedBills = result.rows.map((bill) => ({
            ...bill,

            expected_amount: 
                bill.expected_amount === null
                ? null
                : Number(bill.expected_amount),

            minimum_payment:
                bill.minimum_payment === null
                    ? null
                    : Number(bill.minimum_payment),

            planned_payment:
                bill.planned_payment === null
                    ? null
                    : Number(bill.planned_payment)
        }))

        response.json(savedBills)
    } catch (error) {
        console.error("Failed to load bills", error)

        response.status(500).json({
            message: "Failed to load bills"
        })
    }
})

app.post("/api/bills", async (request, response) => {
    const {
        name,
        category,
        expectedAmount,
        minimumPayment,
        plannedPayment,
        dueDay,
        fundingAccountId,
        linkedAccountId,
        frequency = "monthly",
        anchorDate
    } = request.body

    const isMonthly = frequency === "monthly"

    const usesAnchorDate = 
        frequency === "weekly" ||
        frequency === "biweekly"

    const hasBillAmount = 
        expectedAmount != null ||
        minimumPayment != null ||
        plannedPayment != null

    if (
        !name ||
        !category ||
        !hasBillAmount ||
        (isMonthly && !dueDay) ||
        (usesAnchorDate && !anchorDate)
    ) {
        return response.status(400).json({
            message: "Name, category, expected amount, and due day are required"
        })
    }

    try {
        const result = await pool.query(
            `
                INSERT INTO bills (
                    user_id,
                    name,
                    category,
                    expected_amount,
                    minimum_payment,
                    planned_payment,
                    due_day,
                    frequency,
                    anchor_date,
                    funding_account_id,
                    linked_account_id
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                RETURNING
                    id,
                    name,
                    category,
                    expected_amount,
                    minimum_payment,
                    planned_payment,
                    due_day,
                    frequency,
                    anchor_date,
                    funding_account_id,
                    linked_account_id,
                    active,
                    created_at
            `,
            [
                TEMP_USER_ID,
                name,
                category,
                expectedAmount,
                minimumPayment ?? null,
                plannedPayment ?? null,
                dueDay ?? null,
                frequency,
                anchorDate ?? null,
                fundingAccountId ?? null,
                linkedAccountId ?? null
            ]
        )

        const savedBill = result.rows[0]

        response.status(201).json({
            ...savedBill,

            expected_amount: 
                savedBill.expected_amount === null
                    ? null
                    : Number(savedBill.expected_amount),

            minimum_payment:
                savedBill.minimum_payment === null
                    ? null
                    : Number(savedBill.minimum_payment),

            planned_payment:
                savedBill.planned_payment === null
                    ? null
                    : Number(savedBill.planned_payment)
        })
    } catch (error) {
        console.error("Failed to create bill:", error)

        response.status(500).json({
            message: "Failed to create bill"
        })
    }
})

app.put("/api/bills/:id", async (request, response) => {
    const billId = request.params.id
    
    const {
        name,
        category,
        expectedAmount,
        minimumPayment,
        plannedPayment,
        dueDay,
        fundingAccountId,
        linkedAccountId,
        frequency = "monthly",
        anchorDate
    } = request.body

    const isMonthly = frequency === "monthly"
    const usesAnchorDate = frequency === "weekly" || frequency === "biweekly"
    const hasBillAmount = 
        expectedAmount != null ||
        minimumPayment != null ||
        plannedPayment != null

    if (
        !name ||
        !category ||
        !hasBillAmount ||
        (!isMonthly && !anchorDate)
    ) {
        return response.status(400).json({
            message: "Name, category, amount, and recurrence information are required"
        })
    }

    try {
        const result = await pool.query(
            `
                UPDATE bills
                SET
                    name = $1,
                    category = $2,
                    expected_amount = $3,
                    minimum_payment = $4,
                    planned_payment = $5,
                    due_day = $6,
                    frequency = $7,
                    anchor_date = $8,
                    funding_account_id = $9,
                    linked_account_id = $10
                WHERE id = $11
                    AND user_id = $12
                RETURNING
                    id,
                    name,
                    category,
                    expected_amount,
                    minimum_payment,
                    planned_payment,
                    due_day,
                    frequency,
                    anchor_date,
                    funding_account_id,
                    linked_account_id,
                    active,
                    created_at
            `,
            [
                name,
                category,
                expectedAmount ?? null,
                minimumPayment ?? null,
                plannedPayment ?? null,
                dueDay ?? null,
                frequency,
                anchorDate ?? null,
                fundingAccountId ?? null,
                linkedAccountId ?? null,
                billId,
                TEMP_USER_ID
            ]
        )

        if (result.rows.length === 0) {
            return response.status(404).json({
                message: "Bill not found"
            })
        }

        const savedBill = result.rows[0]

        response.json({
            ...savedBill,

            expected_amount:
                savedBill.expected_amount === null
                    ? null
                    : Number(savedBill.expected_amount),

                minimum_payment:
                    savedBill.minimum_payment === null
                        ? null
                        : Number(savedBill.minimum_payment),

                planned_payment:
                    savedBill.planned_payment === null
                        ? null
                        : Number(savedBill.planned_payment)
        })
    } catch (error) {
        console.error("Failed to update bill:", error)

        response.status(500).json({
            message: "Failed to update bill"
        })
    }
})

app.put("/api/bills/:id/deactivate", async (request, response) => {
    const billId = request.params.id

    try {
        const result = await pool.query(
            `
                UPDATE bills
                SET active = false
                WHERE id = $1
                    AND user_id = $2
                RETURNING
                    id,
                    name,
                    category,
                    expected_amount,
                    minimum_payment,
                    planned_payment,
                    due_day,
                    frequency,
                    anchor_date,
                    funding_account_id,
                    linked_account_id,
                    active,
                    created_at
            `,
            [
                billId,
                TEMP_USER_ID
            ]
        )

        if (result.rows.length === 0) {
            return response.status(404).json({
                message: "Bill not found"
            })
        }

        const savedBill = result.rows[0]

        response.json({
            ...savedBill,

            expected_amount:
                savedBill.expected_amount === null
                    ? null
                    : Number(savedBill.expected_amount),

            minimum_payment:
                savedBill.minimum_payment === null
                    ? null
                    : Number(savedBill.minimum_payment),

            planned_payment:
                savedBill.planned_payment === null
                    ? null
                    : Number(savedBill.planned_payment)
        })
    } catch (error) {
        console.error("Failed to deactivate bill:", error)

        response.status(500).json({
            message: "Failed to deactivate bill"
        })
    }
})

app.put("/api/bills/:id/reactivate", async (request, response) => {
    const billId = request.params.id
    
    try {
        const result = await pool.query(
            `
                UPDATE bills
                SET active = true
                WHERE id = $1
                    AND user_id = $2
                RETURNING
                    id,
                    name,
                    category,
                    expected_amount,
                    minimum_payment,
                    planned_payment,
                    due_day,
                    frequency,
                    anchor_date,
                    funding_account_id,
                    linked_account_id,
                    active,
                    created_at
            `,
            [
                billId,
                TEMP_USER_ID
            ]
        )

        if (result.rows.length === 0) {
            return response.status(404).json({
                message: "Bill not found"
            })
        }

        const savedBill = result.rows[0]

        response.json({
            ...savedBill,

            expected_amount:
                savedBill.expected_amount === null  
                    ? null
                    : Number(savedBill.expected_amount),

                    minimum_payment:
                        savedBill.minimum_payment === null
                            ? null
                            : Number(savedBill.minimum_payment),
                    
                    planned_payment:
                        savedBill.planned_payment === null
                            ? null
                            : Number(savedBill.planned_payment)
        })
    } catch (error) {
        console.error("Failed to reactivate bill:", error)

        response.status(500).json({
            message: "Failed to reactivate bill"
        })
    }
})

app.get("/api/bill-payments", async (request, response) => {
    try {
        const result = await pool.query(
            `
                SELECT
                    id,
                    payment_group_id,
                    bill_id,
                    due_date::text AS due_date,
                    amount,
                    payment_date::text AS payment_date,
                    created_at
                FROM bill_payments
                WHERE user_id = $1
                ORDER BY bill_payments.payment_date DESC, created_at DESC
            `,
            [
                TEMP_USER_ID
            ]
        )

         const savedPayments = result.rows.map((payment) => ({
            ...payment,
            amount: Number(payment.amount)
        }))

        response.json(savedPayments)
    } catch (error) {
        console.error("Failed to load bill payments:", error)

        response.status(500).json({
            message: "Failed to load bill payments"
        })
    }
})

app.post("/api/bill-payments", async (request, response) => {
    const {
        paymentGroupId,
        billId,
        dueDate,
        amount,
        paymentDate,
        idempotencyKey
    } = request.body

    if (
        !paymentGroupId ||
        !billId ||
        !dueDate ||
        amount === undefined ||
        !paymentDate ||
        !idempotencyKey
    ) {
        return response.status(400).json({
            message: "Payment group, bill, due date, amount, payment date, and idempotency key are required"
        })
    }

    const paymentAmount = Number(amount)

    if (
        !Number.isFinite(paymentAmount) ||
        paymentAmount <= 0
    ) {
        return response.status(400).json({
            message: "Payment amount must be greater than zero"
        })
    }

    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

    if (!uuidPattern.test(idempotencyKey)) {
        return response.status(400).json({
            message: "A valid idempotency key is required"
        })
    }

    try {
        const billResult = await pool.query(
            `
                SELECT
                    name,
                    category,
                    funding_account_id,
                    linked_account_id
                FROM bills
                WHERE id = $1
                    AND user_id = $2
            `,
            [billId, TEMP_USER_ID]
        )

        if (billResult.rows.length === 0) {
            return response.status(404).json({
                message: "Bill not found"
            })
        }

        const bill = billResult.rows[0]

        if (!bill.funding_account_id) {
            return response.status(400).json({
                message: "This bill does not have a funding account assigned"
            })
        }

        const accountResult = await pool.query(
            `
                SELECT id, name, type
                FROM accounts
                WHERE id = $1
                    AND user_id = $2
            `,
            [bill.funding_account_id, TEMP_USER_ID]
        )

        if (accountResult.rows.length === 0) {
            return response.status(400).json({
                message: "The bill's funding account could not be found"
            })
        }

        const fundingAccount = accountResult.rows[0]

        let linkedAccount = null

        if (bill.linked_account_id) {
            const linkedAccountResult = await pool.query(
                `
                    SELECT id, name, type
                    FROM accounts
                    WHERE id = $1
                        AND user_id = $2
                `,
                [bill.linked_account_id, TEMP_USER_ID]
            )

            if (linkedAccountResult.rows.length === 0) {
                return response.status(400).json({
                    message: "The bill's linked account could not be found"
                })
            }

            linkedAccount = linkedAccountResult.rows[0]

            if (
                linkedAccount.type !== "credit_card" &&
                linkedAccount.type !== "loan"
            ) {
                return response.status(400).json({
                    message: "Linked accounts must be credit cards or loans"
                })
            }
        }

        if (
            fundingAccount.type !== "checking" &&
            fundingAccount.type !== "savings"
        ) {
            return response.status(400).json({
                message: "Bill payments must be funded from a checking or savings account"
            })
        }

        let result 

        const client = await pool.connect()

        try {
            await client.query("BEGIN")

            result = await client.query(
            `
                INSERT INTO bill_payments (
                    user_id,
                    payment_group_id,
                    bill_id,
                    due_date,
                    amount,
                    payment_date,
                    idempotency_key
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                RETURNING
                    id,
                    payment_group_id,
                    bill_id,
                    due_date::text AS due_date,
                    amount,
                    payment_date::text AS payment_date,
                    idempotency_key,
                    created_at
            `,
            [
                TEMP_USER_ID,
                paymentGroupId,
                billId,
                dueDate,
                amount,
                paymentDate,
                idempotencyKey
            ]
        )

            await client.query(
                `
                    INSERT INTO transactions (
                        user_id,
                        account_id,
                        description,
                        amount,
                        type,
                        category,
                        transaction_date,
                        bill_payments_id
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                `,
                [
                    TEMP_USER_ID,
                    fundingAccount.id,
                    bill.name,
                    paymentAmount,
                    "payment",
                    bill.category,
                    paymentDate,
                    result.rows[0].id
                ]
            )

            if (linkedAccount) {
                await client.query(
                    `
                        INSERT INTO transactions (
                            user_id,
                            account_id,
                            description,
                            amount,
                            type,
                            category,
                            transaction_date,
                            bill_payments_id
                        )
                        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                    `,
                    [
                        TEMP_USER_ID,
                        linkedAccount.id,
                        bill.name,
                        paymentAmount,
                        "payment",
                        bill.category,
                        paymentDate,
                        result.rows[0].id
                    ]
                )
            }

            await client.query("COMMIT")
        } catch (error) {
            await client.query("ROLLBACK")
            throw error
        } finally {
            client.release()
        }

        const savedPayment = {
            ...result.rows[0],
            amount: Number(result.rows[0].amount)
        }

        response.status(201).json(savedPayment)
    } catch (error) {
        if (
            error.code === "23505" &&
            error.constraint === "bill_payments_user_idempotency_key_idx"
        ) try {
            const existingResult = await pool.query(
                `
                    SELECT
                        id,
                        payment_group_id,
                        bill_id,
                        due_date::text AS due_date,
                        amount,
                        payment_date::text AS payment_date,
                        idempotency_key,
                        created_at
                    FROM bill_payments
                    WHERE user_id = $1
                        AND idempotency_key = $2
                `,
                [TEMP_USER_ID, idempotencyKey]
            )

            const existingPayment = existingResult.rows[0]

            if (!existingPayment) {
                return response.status(500).json({
                    message: "The original payment could not be found"
                })
            }

            const isSamePayment =
                existingPayment.payment_group_id === paymentGroupId &&
                existingPayment.bill_id === billId &&
                existingPayment.due_date === dueDate &&
                Number(existingPayment.amount) === paymentAmount &&
                existingPayment.payment_date === paymentDate
            
            if (!isSamePayment) {
                return response.status(409).json({
                    message: "This idempotency key belongs to a different payment"
                })
            }
                
            return response.status(200).json({
                ...existingPayment,
                amount: Number(existingPayment.amount)
            }) 
        } catch (lookupError) {
                console.error("Failed to retrieve existing bill payment:", lookupError)
                return response.status(500).json({
                    message: "Unable to verify the existing payment"
                })
            }

        console.error("Failed to create bill payment:", error)

        response.status(500).json({
            message: "Failed to create bill payment"
        })
    }
})

const validateDepositRules = (rules) => {
    if (!Array.isArray(rules) || rules.length === 0) {
        return "At least one deposit rule is required"
    }

    const accountIds = new Set()
    let remainderCount = 0
    let percentageTotal = 0

    for (const rule of rules) {
        if (!rule.accountId || accountIds.has(rule.accountId)) {
            return "Each deposit account must be unique"
        }

        accountIds.add(rule.accountId)

        if (!["fixed", "percentage", "remainder"].includes(rule.method)) {
            return "Invalid deposit distribution method"
        }

        if (rule.method === "remainder") {
            remainderCount += 1

            if (rule.value != null) {
                return "Remainder must not have a value"
            }
        } else {
            const value = Number(rule.value)

            if (rule.value == null || !Number.isFinite(value) || value <= 0) {
                return "Deposit amounts must be greater thant zero"
            }

            if (rule.method === "percentage") {
                percentageTotal += value
            }
        }
    }

    if (remainderCount !== 1) {
        return "Exactly one account must receive the remainder"
    }

    if (percentageTotal > 100) {
        return "Deposit percentages cannot exceed 100%"
    }

    return null
}

const validateIncomeDeductions = (deductions) => {
    if (!Array.isArray(deductions)) {
        return "Deductions must be an array"
    }

    const validCategories = [
        "insurance",
        "retirement",
        "tax",
        "other"
    ]

    const validMethods = [
        "fixed",
        "percentage"
    ]

    const validCalculationBases = Object.values(DEDUCTION_BASIS)
    const validRoundingMethods = Object.values(ROUNDING_METHOD)
    const validEarningTypes = Object.values(ADVANCED_EARNING_TYPES)

    for (const deduction of deductions) {
        if (
            !deduction ||
            typeof deduction.name !== "string" ||
            !deduction.name.trim()
        ) {
            return "Each deduction must have a name"
        }

        if (!validCategories.includes(deduction.category)) {
            return "Invalid deduction category"
        }

        if (!validMethods.includes(deduction.method)) {
            return "Invalid deduction method"
        }

        const value = Number(deduction.value)

        if (
            deduction.value === null ||
            deduction.value === undefined ||
            deduction.value === "" ||
            !Number.isFinite(value) ||
            value <= 0
        ) {
            return "Deduction amounts must be greater than zero"
        }

        if (
            deduction.method === "percentage" &&
            value > 100
        ) {
            return "Deduction percentage cannot exceed 100%"
        }

        const calculationBasis = deduction.calculation_basis ?? DEDUCTION_BASIS.GROSS_PAY
        const roundingMethod = deduction.rounding_method ?? ROUNDING_METHOD.NEAREST
        const excludedEarningTypes = deduction.excluded_earning_types ?? []

        if (!validCalculationBases.includes(calculationBasis)) {
            return "Invalid deduction calculation basis"
        }

        if (!validRoundingMethods.includes(roundingMethod)) {
            return "Invalid deduction rounding method"
        }

        if (
            !Array.isArray(excludedEarningTypes) ||
            excludedEarningTypes.some(
                type => !validEarningTypes.includes(type)
            )
        ) {
            return "Invalid excluded earning types"
        }

        if (
            excludedEarningTypes.length > 0 &&
            calculationBasis !== DEDUCTION_BASIS.ELIGIBLE_EARNINGS
        ) {
            return "Earnings exclusions require an eligible earnings calculation basis"
        }

        const validTaxTypes = [
            "federal_income",
            "state_income",
            "social_security",
            "medicare",
            "additional_medicare",
            "other_tax"
        ]

        const taxType = deduction.tax_type ?? null

        if (
            taxType !== null &&
            (
                deduction.category !== "tax" ||
                !validTaxTypes.includes(taxType)
            )
        ) {
            return "Invalid tax type for deduction"
        }

        const taxTreatmentFields = [
            "reduces_federal_taxable_wages",
            "reduces_state_taxable_wages",
            "reduces_fica_taxable_wages"
        ]

        for (const field of taxTreatmentFields) {
            const value = deduction[field]

            if (
                value !== undefined &&
                value !== null &&
                typeof value !== "boolean"
            ) {
                return `${field} must be true or false`
            }
        }
    }

    return null
}

app.post("/api/income-sources", async (request, response) => {
    const {
        name,
        payType,
        hourlyRate,
        overtimeMultiplier,
        frequency,
        anchorDate,
        payDay1,
        payDay2,
        depositAccountId
    } = request.body

    const validPayTypes = [
        "hourly",
        "salary",
        "fixed",
        "variable"
    ]

    const validFrequencies = [
        "weekly",
        "biweekly",
        "semimonthly",
        "monthly",
        "irregular"
    ]

    const usesAnchorDate =
        frequency === "weekly" ||
        frequency === "biweekly"

    const usesOnePayDay =
        frequency === "monthly"

    const usesTwoPayDays = 
        frequency === "semimonthly"

    if (
        !name ||
        !payType ||
        !validPayTypes.includes(payType) ||
        !validFrequencies.includes(frequency) ||
        (usesAnchorDate && !anchorDate) ||
        (usesOnePayDay && !payDay1) ||
        (usesTwoPayDays && (!payDay1 || !payDay2))
    ) {
        return response.status(400).json({
            message: "Invalid income source information"
        })
    }

    try {
        const result = await pool.query(
            `
                INSERT INTO income_sources (
                    user_id,
                    name,
                    pay_type,
                    frequency,
                    anchor_date,
                    pay_day_1,
                    pay_day_2,
                    deposit_account_id,
                    hourly_rate,
                    overtime_multiplier   
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                RETURNING
                    id,
                    name,
                    pay_type,
                    hourly_rate,
                    overtime_multiplier,
                    frequency,
                    anchor_date,
                    pay_day_1,
                    pay_day_2,
                    deposit_account_id,
                    active,
                    created_at
            `,
            [
                TEMP_USER_ID,
                name,
                payType,
                frequency,
                usesAnchorDate ? anchorDate : null,
                (usesOnePayDay || usesTwoPayDays) ? payDay1 : null,
                usesTwoPayDays ? payDay2 : null,
                depositAccountId ?? null,
                hourlyRate ?? null,
                overtimeMultiplier ?? 1.50
            ]
        )

        response.status(201).json(result.rows[0])
    } catch (error) {
        console.error("Failed to create income source:", error)

        response.status(500).json({
            message: "Failed to create income source"
        })
    }
})

app.get("/api/income-sources", async (request, response) => {
    try {
        const result = await pool.query(
            `
                SELECT
                    id,
                    name,
                    pay_type,
                    hourly_rate,
                    overtime_multiplier,
                    frequency,
                    anchor_date,
                    pay_day_1,
                    pay_day_2,
                    deposit_account_id,
                    active,
                    created_at
                FROM income_sources
                WHERE user_id = $1
                ORDER BY created_at ASC
            `,
            [
                TEMP_USER_ID
            ]
        )

        response.json(result.rows)
    } catch (error) {
        console.error("Failed to load income sources:", error)

        response.status(500).json({
            message: "Failed to load income sources"
        })
    }
})

app.get("/api/income-sources/:id/federal_withholding", async (request, response) => {
    const { id } = request.params

    try {
        const result = await pool.query(
            `
                SELECT
                    settings.income_source_id,
                    settings.filing_status,
                    settings.step2_checked,
                    settings.step3_credits,
                    settings.step4a_other_income,
                    settings.step4b_deductions,
                    settings.step4c_extra_withholding,
                    settings.exempt_from_withholding,
                    settings.updated_at
                FROM income_sources AS sources
                LEFT JOIN income_federal_withholding_settings AS settings
                    ON settings.income_source_id = sources.id
                WHERE sources.id = $1
                    AND sources.user_id = $2
            `,
            [id, TEMP_USER_ID]
        )

        if (result.rows.length === 0) {
            return response.status(404).json({
                message: "Income source not found"
            })
        }

        const settings = result.rows[0]

        response.json(
            settings.income_source_id ? settings : null
        )
    } catch (error) {
        console.error("Failed to load federal withholding settings:", error)

        response.status(500).json({
            message: "Failed to load federal withholding settings"
        })
    }
})

app.get("/api/income-sources/:id/federal-withholding", async (request, response) => {
    const { id } = request.params

    try {
        const result = await pool.query(
            `
                SELECT
                    settings.income_source_id,
                    settings.filing_status,
                    settings.step2_checked,
                    settings.step3_credits,
                    settings.step4a_other_income,
                    settings.step4b_deductions,
                    settings.step4c_extra_withholding,
                    settings.exempt_from_withholding,
                    settings.updated_at
                FROM income_sources AS sources
                LEFT JOIN income_federal_withholding_settings AS settings
                    ON settings.income_source_id = sources.id
                WHERE sources.id = $1
                    AND sources.user_id = $2
            `,
            [id, TEMP_USER_ID]
        )

        if (result.rows.length === 0) {
            return response.status(404).json({
                message: "Income source not found"
            })
        }

        const settings = result.rows[0]

        response.json(
            settings.income_source_id ? settings : null
        )
    } catch (error) {
        console.error("Failed to load federal withholding settings:", error)

        response.status(500).json({
            message: "Failed to load federal withholding settings"
        })
    }
})

app.put("/api/income-sources/:id/federal-withholding", async (request, response) => {
    const { id } = request.params

    const {
        filingStatus,
        step2Checked,
        step3Credits,
        step4aOtherIncome,
        step4bDeductions,
        step4cExtraWithholding,
        exemptFromWithholding
    } = request.body ?? {}

    const validStatuses = [
        "single_or_married_separately",
        "married_filing_jointly",
        "head_of_household"
    ]

    const amounts = [
        step3Credits,
        step4aOtherIncome,
        step4bDeductions,
        step4cExtraWithholding
    ]

    const validAmounts = amounts.every((amount) => {
        return (
            typeof amount === "number" &&
            Number.isFinite(amount) &&
            amount >= 0
        )
    })

    if (
        !validStatuses.includes(filingStatus) ||
        typeof step2Checked !== "boolean" ||
        typeof exemptFromWithholding !== "boolean" ||
        !validAmounts
    ) {
        return response.status(400).json({
            message: "Invalid federal withholding settings"
        })
    }

    try {
        const result = await pool.query(
            `
                INSERT INTO income_federal_withholding_settings (
                    income_source_id,
                    filing_status,
                    step2_checked,
                    step3_credits,
                    step4a_other_income,
                    step4b_deductions,
                    step4c_extra_withholding,
                    exempt_from_withholding
                )
                SELECT
                    sources.id, $3, $4, $5, $6, $7, $8, $9
                FROM income_sources AS sources
                WHERE sources.id = $1
                    AND sources.user_id = $2

                ON CONFLICT (income_source_id)
                DO UPDATE SET
                    filing_status = EXCLUDED.filing_status,
                    step2_checked = EXCLUDED.step2_checked,
                    step3_credits = EXCLUDED.step3_credits,
                    step4a_other_income = EXCLUDED.step4a_other_income,
                    step4b_deductions = EXCLUDED.step4b_deductions,
                    step4c_extra_withholding = EXCLUDED.step4c_extra_withholding,
                    exempt_from_withholding = EXCLUDED.exempt_from_withholding,
                    updated_at = NOW()
                
                RETURNING *
            `,
            [
                id,
                TEMP_USER_ID,
                filingStatus,
                step2Checked,
                step3Credits,
                step4aOtherIncome,
                step4bDeductions,
                step4cExtraWithholding,
                exemptFromWithholding
            ]
        )

        if (result.rows.length === 0) {
            return response.status(404).json({
                message: "Income source not found"
            })
        }

        response.json(result.rows[0])
    } catch (error) {
        console.error("Failed to save federal withholding settings:", error)

        response.status(500).json({
            message: "Failed to save federal withholding settings"
        })
    }
})

app.get("/api/income-sources/:id/missouri-withholding", async (request, response) => {
    const { id } = request.params

    try {
        const result = await pool.query(
            `
                SELECT
                    settings.income_source_id,
                    settings.filing_status,
                    settings.additional_withholding,
                    settings.reduced_withholding,
                    settings.exempt_from_withholding,
                    settings.updated_at
                FROM income_sources AS sources
                LEFT JOIN income_missouri_withholding_settings AS settings
                    ON settings.income_source_id = sources.id
                WHERE sources.id = $1
                    AND sources.user_id = $2
            `,
            [id, TEMP_USER_ID]
        )

        if (result.rows.length === 0) {
            return response.status(404).json({
                message: "Income source not found"
            })
        }

        const settings = result.rows[0]

        response.json(
            settings.income_source_id ? settings : null
        )
    } catch (error) {
        console.error("Failed to load Missouri withholding settings:", error)

        response.status(500).json({
            message: "Failed to load Missouri withholding settings"
        })
    }
})

app.put("/api/income-sources/:id/missouri-withholding", async (request, response) => {
    const { id } = request.params

    const {
        filingStatus,
        additionalWithholding,
        reducedWithholding,
        exemptFromWithholding
    } = request.body ?? {}

    const validStatuses = [
        "single",
        "married_spouse_works",
        "married_filing_separately",
        "married_spouse_does_not_work",
        "head_of_household"
    ]

    const isValidAmount = (amount) => {
        return (
            typeof amount === "number" &&
            Number.isFinite(amount) &&
            amount >= 0 &&
            amount <= 9999999999.99
        )
    }

    if (
        !validStatuses.includes(filingStatus) ||
        !isValidAmount(additionalWithholding) ||
        (
            reducedWithholding !== null &&
            !isValidAmount(reducedWithholding)
        ) ||
        typeof exemptFromWithholding !== "boolean"
    ) {
        return response.status(400).json({
            message: "Invalid Missouri withholding settings"
        })
    }

    if (
        additionalWithholding > 0 &&
        reducedWithholding !== null
    ) {
        return response.status(400).json({
            message: "Cannot combine additional and reduced Missouri withholding"
        })
    }

    try {
        const result = await pool.query(
            `
                INSERT INTO income_missouri_withholding_settings (
                    income_source_id,
                    filing_status,
                    additional_withholding,
                    reduced_withholding,
                    exempt_from_withholding
                )
                SELECT
                    sources.id, $3, $4, $5, $6
                FROM income_sources AS sources
                WHERE sources.id = $1
                    AND sources.user_id = $2

                ON CONFLICT (income_source_id)
                DO UPDATE SET
                    filing_status = EXCLUDED.filing_status,
                    additional_withholding = EXCLUDED.additional_withholding,
                    reduced_withholding = EXCLUDED.reduced_withholding,
                    exempt_from_withholding = EXCLUDED.exempt_from_withholding,
                    updated_at = NOW()

                RETURNING *
            `,
            [
                id,
                TEMP_USER_ID,
                filingStatus,
                additionalWithholding,
                reducedWithholding,
                exemptFromWithholding
            ]
        )

        if (result.rows.length === 0) {
            return response.status(404).json({
                message: "Income source not found"
            })
        }

        response.json(result.rows[0])
    } catch (error) {
        console.error("Failed to save Missouri withholding settings:", error)

        response.status(500).json({
            message: "Failed to save Missouri withholding settings"
        })
    }
})

app.get("/api/income-sources/:id/deposit-rules", async (request, response) => {
    const { id } = request.params

    try {
        const result = await pool.query(
            `
                SELECT
                    rules.id,
                    rules.income_source_id,
                    rules.account_id,
                    rules.method,
                    rules.value
                FROM income_deposit_rules AS rules
                JOIN income_sources AS sources
                    ON sources.id = rules.income_source_id
                WHERE rules.income_source_id = $1
                    AND sources.user_id = $2
                ORDER BY 
                    CASE rules.method
                        WHEN 'fixed' THEN 1
                        WHEN 'percentage' THEN 2
                        ELSE 3
                    END
            `,
            [id, TEMP_USER_ID]
        )

        response.json(result.rows)
    } catch (error) {
        console.error("Failed to load income deposit rules:", error)

        response.status(500).json({
            message: "Failed to load income deposit rules"
        })
    }
})

app.put("/api/income-sources/:id/deposit-rules", async (request, response) => {
    const { id } = request.params
    const { rules } = request.body

    const validationError = validateDepositRules(rules)

    if (validationError) {
        return response.status(400).json({
            message: validationError
        })
    }

    try {
        const result = await pool.query(
            `
                SELECT id
                FROM income_sources
                WHERE id = $1
                    AND user_id = $2
            `,
            [id, TEMP_USER_ID]
        )

        if (result.rows.length === 0) {
            return response.status(404).json({
                message: "Income source not found"
            })
        }

        const accountIds = rules.map((rule) => {
            return rule.accountId
        })

        const accountsResult = await pool.query(
            `
                SELECT id
                FROM accounts
                WHERE user_id = $1
                    AND type IN ('checking', 'savings')
                    AND id = ANY($2::uuid[])
            `,
            [TEMP_USER_ID, accountIds]
        )

        if (accountsResult.rows.length !== accountIds.length) {
            return response.status(400).json({
                message: "One or more deposit accounts are invalid"
            })
        }

        const client = await pool.connect()

        try {
            await client.query("BEGIN")

            await client.query(
                `
                    DELETE FROM income_deposit_rules
                    WHERE income_source_id = $1
                `,
                [id]
            )

            const savedRules = []

            for (const rule of rules) {
                const result = await client.query(
                    `
                        INSERT INTO income_deposit_rules (
                            income_source_id,
                            account_id,
                            method,
                            value
                        )
                        VALUES ($1, $2, $3, $4)
                        RETURNING *
                    `,
                    [
                        id,
                        rule.accountId,
                        rule.method,
                        rule.method === "remainder" ? null : rule.value
                    ]
                )

                savedRules.push(result.rows[0])
            }

            await client.query("COMMIT")

            return response.json(savedRules)
        } catch (error) {
            await client.query("ROLLBACK")
            throw error
        } finally {
            client.release()
        }
    } catch (error) {
        console.error("Failed to save deposit rules:", error)

        response.status(500).json({
            message: "Failed to save deposit rules"
        })
    }
})

app.put("/api/income-sources/:id", async (request, response) => {
    const { id } = request.params

    const {
        name,
        payType,
        hourlyRate,
        overtimeMultiplier,
        frequency,
        anchorDate,
        payDay1,
        payDay2,
        depositAccountId
    } = request.body

    const validPayTypes = ["hourly", "salary", "fixed", "variable"]

    const validFrequencies = [
        "weekly",
        "biweekly",
        "semimonthly",
        "monthly",
        "irregular"
    ]

    const usesAnchorDate = frequency === "weekly" || frequency === "biweekly"
    const usesPayDay1 = frequency === "monthly" || frequency === "semimonthly"
    const usesPayDay2 = frequency === "semimonthly"

    const validPayDay = (day) => {
        return Number.isInteger(day) && day >= 1 && day <= 31
    }

    if (
        !name?.trim() ||
        !validPayTypes.includes(payType) ||
        !validFrequencies.includes(frequency) ||
        (usesAnchorDate && !anchorDate) ||
        (usesPayDay1 && !validPayDay(payDay1)) ||
        (usesPayDay2 && (
            !validPayDay(payDay2) ||
            payDay1 === payDay2
        ))
    ) {
        return response.status(400).json({
            message: "Invalid income source information"
        })
    }

    try {
        const result = await pool.query(
            `
                UPDATE income_sources
                SET
                    name = $1,
                    pay_type = $2,
                    frequency = $3,
                    anchor_date = $4,
                    pay_day_1 = $5,
                    pay_day_2 = $6,
                    deposit_account_id = $7,
                    hourly_rate = $8,
                    overtime_multiplier = $9
                WHERE id = $10
                    AND user_id = $11
                RETURNING *
            `,
            [
                name.trim(),
                payType,
                frequency,
                usesAnchorDate ? anchorDate : null,
                usesPayDay1 ? payDay1 : null,
                usesPayDay2 ? payDay2 : null,
                depositAccountId || null,
                hourlyRate ?? null,
                overtimeMultiplier ?? 1.50,
                id,
                TEMP_USER_ID
            ]
        )

        if (result.rows.length === 0) {
            return response.status(404).json({
                message: "Income source not found"
            })
        }

        response.json(result.rows[0])
    } catch (error) {
        console.error("Failed to update income source:", error)

        response.status(500).json({
            message: "Failed to update income source"
        })
    }
})

app.put("/api/income-sources/:id/deactivate", async (request, response) => {
    const { id } = request.params

    try {
        const result = await pool.query(
            `
                UPDATE income_sources
                SET active = false
                WHERE id = $1
                    AND user_id = $2
                RETURNING *
            `,
            [id, TEMP_USER_ID]
        )

        if (result.rows.length === 0) {
            return response.status(404).json({
                message: "Income source not found"
            })
        }

        response.json(result.rows[0])
    } catch (error) {
        console.error("Failed to deactivate income source:", error)

        response.status(500).json({
            message: "Failed to deactivate income source"
        })
    }
})

app.put("/api/income-sources/:id/reactivate", async (request, response) => {
    const { id } = request.params

    try {
        const result = await pool.query(
            `
                UPDATE income_sources
                SET active = true
                WHERE id = $1
                    AND user_id = $2
                RETURNING *
            `,
            [id, TEMP_USER_ID]
        )

        if (result.rows.length === 0) {
            return response.status(404).json({
                message: "Income source not found"
            })
        }

        response.json(result.rows[0])
    } catch (error) {
        console.error("Failed to reactivate income source:", error)

        response.status(500).json({
            message: "Failed to reactivate income source"
        })
    }
})

app.get("/api/income-sources/:id/deductions", async (request, response) => {
    const { id } = request.params

    try {
        const result = await pool.query(
            `
                SELECT
                    deductions.id,
                    deductions.income_source_id,
                    deductions.name,
                    deductions.category,
                    deductions.method,
                    deductions.value,
                    deductions.active,
                    deductions.created_at,
                    deductions.reduces_federal_taxable_wages,
                    deductions.reduces_state_taxable_wages,
                    deductions.reduces_fica_taxable_wages,
                    deductions.tax_type
                FROM income_deductions AS deductions
                JOIN income_sources AS sources
                    ON sources.id = deductions.income_source_id
                WHERE deductions.income_source_id = $1
                    AND sources.user_id = $2
                ORDER BY deductions.created_at ASC
            `,
            [id, TEMP_USER_ID]
        )

        response.json(result.rows)
    } catch (error) {
        console.error("Failed to load income deductions:", error)

        response.status(500).json({
            message: "Failed to load income deductions"
        })
    }
})

app.put("/api/income-sources/:id/deductions", async (request, response) => {
    const { id } = request.params
    const { deductions } = request.body

    const validationError = validateIncomeDeductions(deductions)

    if (validationError) {
        return response.status(400).json({
            message: validationError
        })
    }

    try {
        const result = await pool.query(
            `
                SELECT id
                FROM income_sources
                WHERE id = $1
                    AND user_id = $2
            `,
            [id, TEMP_USER_ID]
        )

        if (result.rows.length === 0) {
            return response.status(404).json({
                message: "Income source not found"
            })
        }

        const client = await pool.connect()

        try {
            await client.query("BEGIN")

            await client.query(
                `
                    DELETE FROM income_deductions
                    WHERE income_source_id = $1
                `,
                [id]
            )

            const savedDeductions = []

            for (const deduction of deductions) {
                const insertResult = await client.query(
                    `
                        INSERT INTO income_deductions (
                            income_source_id,
                            name,
                            category,
                            method,
                            value,
                            reduces_federal_taxable_wages,
                            reduces_state_taxable_wages,
                            reduces_fica_taxable_wages,
                            tax_type
                        )
                        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                        RETURNING *
                    `,
                    [
                        id,
                        deduction.name.trim(),
                        deduction.category,
                        deduction.method,
                        deduction.value,
                        deduction.reduces_federal_taxable_wages ?? false,
                        deduction.reduces_state_taxable_wages ?? false,
                        deduction.reduces_fica_taxable_wages ?? false,
                        deduction.tax_type ?? null
                    ]
                )

                savedDeductions.push(insertResult.rows[0])
            }

            await client.query("COMMIT")

            return response.json(savedDeductions)

        } catch (error) {
            await client.query("ROLLBACK")
            throw error
        } finally {
            client.release()
        }
    } catch (error) {
        console.error("Failed to save income deductions:", error)

        response.status(500).json({
            message: "Failed to save income deductions"
        })
    }
})

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`)
})