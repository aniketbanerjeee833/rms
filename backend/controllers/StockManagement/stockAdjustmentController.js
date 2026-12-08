import db from "../../config/db.js";

/* =========================================================
   VALIDATE ADJUSTMENT HEADER
========================================================= */

const validateAdjustmentHeader = (body) => {
    const {
        adjustment_date,
        adjustment_type,
        adjustment_direction,
        item_id,
        quantity,
        reason,
        estimated_value = 0,
    } = body;

    if (
        typeof adjustment_date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(adjustment_date) ||
        Number.isNaN(Date.parse(adjustment_date))
    ) {
        return "A valid adjustment date is required";
    }

    if (!["WASTAGE", "ADJUSTMENT"].includes(adjustment_type)) {
        return "Adjustment type must be WASTAGE or ADJUSTMENT";
    }

    if (
        adjustment_type === "ADJUSTMENT" &&
        !["INCREASE", "DECREASE"].includes(adjustment_direction)
    ) {
        return "Adjustment direction must be INCREASE or DECREASE";
    }

    if (
        !Number.isInteger(Number(item_id)) ||
        Number(item_id) <= 0
    ) {
        return "Valid item ID is required";
    }

    if (
        quantity === undefined ||
        quantity === null ||
        quantity === "" ||
        !Number.isFinite(Number(quantity)) ||
        Number(quantity) <= 0
    ) {
        return "Quantity must be greater than zero";
    }

    if (
        typeof reason !== "string" ||
        !reason.trim()
    ) {
        return "Reason is required";
    }

    if (
        estimated_value === null ||
        estimated_value === "" ||
        !Number.isFinite(Number(estimated_value)) ||
        Number(estimated_value) < 0
    ) {
        return "Estimated value must be zero or greater";
    }

    return null;
};


/* =========================================================
   VALIDATE ITEM EXISTS
========================================================= */

const validateItem = async (connection, itemId) => {
    const [items] = await connection.execute(
        `
            SELECT id
            FROM items_master
            WHERE id = ?
            LIMIT 1
        `,
        [itemId]
    );

    return items.length > 0;
};


/* =========================================================
   INSERT STOCK TRANSACTION
========================================================= */

const insertAdjustmentTransaction = async (
    connection,
    adjustmentId,
    itemId,
    adjustmentDate,
    adjustmentType,
    adjustmentDirection,
    quantity,
    reason
) => {
    let transactionQuantity = Number(quantity);

    if (
        adjustmentType === "ADJUSTMENT" &&
        adjustmentDirection === "DECREASE"
    ) {
        transactionQuantity = -transactionQuantity;
    }

    await connection.execute(
        `
            INSERT INTO stock_transactions (
                item_id,
                transaction_date,
                transaction_type,
                reference_id,
                quantity,
                notes
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `,
        [
            Number(itemId),
            adjustmentDate.replace("T", " ").slice(0, 19),
            adjustmentType,
            Number(adjustmentId),
            transactionQuantity,
            reason.trim(),
        ]
    );
};


/* =========================================================
   ADD STOCK ADJUSTMENT
========================================================= */

const addStockAdjustment = async (req, res, next) => {
    let connection;

    try {
        const {
            adjustment_date,
            adjustment_type,
            adjustment_direction = null,
            item_id,
            quantity,
            reason,
            estimated_value = 0,
        } = req.body;

        const validationError = validateAdjustmentHeader(req.body);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError,
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const itemExists = await validateItem(connection, item_id);

        if (!itemExists) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Selected item does not exist",
            });
        }

        const direction =
            adjustment_type === "ADJUSTMENT"
                ? adjustment_direction
                : null;

        const [result] = await connection.execute(
            `
                INSERT INTO stock_adjustments (
                    adjustment_date,
                    item_id,
                    adjustment_type,
                    adjustment_direction,
                    quantity,
                    reason,
                    estimated_value
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `,
            [
                adjustment_date.replace("T", " ").slice(0, 19),
                Number(item_id),
                adjustment_type,
                direction,
                Number(quantity),
                reason.trim(),
                Number(estimated_value),
            ]
        );

        const adjustmentId = result.insertId;

        await insertAdjustmentTransaction(
            connection,
            adjustmentId,
            item_id,
            adjustment_date,
            adjustment_type,
            direction,
            quantity,
            reason
        );

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: "Stock adjustment added successfully",
            data: {
                id: adjustmentId,
                adjustment_date,
                item_id: Number(item_id),
                adjustment_type,
                adjustment_direction: direction,
                quantity: Number(quantity),
                reason: reason.trim(),
                estimated_value: Number(estimated_value),
            },
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        next(error);

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


/* =========================================================
   UPDATE STOCK ADJUSTMENT
========================================================= */

const updateStockAdjustment = async (req, res, next) => {
    let connection;

    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid stock adjustment ID",
            });
        }

        const {
            adjustment_date,
            adjustment_type,
            adjustment_direction = null,
            item_id,
            quantity,
            reason,
            estimated_value = 0,
        } = req.body;

        const validationError = validateAdjustmentHeader(req.body);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError,
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [existing] = await connection.execute(
            `
                SELECT id
                FROM stock_adjustments
                WHERE id = ?
                FOR UPDATE
            `,
            [id]
        );

        if (existing.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Stock adjustment not found",
            });
        }

        const itemExists = await validateItem(connection, item_id);

        if (!itemExists) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Selected item does not exist",
            });
        }

        const direction =
            adjustment_type === "ADJUSTMENT"
                ? adjustment_direction
                : null;

        await connection.execute(
            `
                UPDATE stock_adjustments
                SET
                    adjustment_date = ?,
                    item_id = ?,
                    adjustment_type = ?,
                    adjustment_direction = ?,
                    quantity = ?,
                    reason = ?,
                    estimated_value = ?
                WHERE id = ?
            `,
            [
                adjustment_date.replace("T", " ").slice(0, 19),
                Number(item_id),
                adjustment_type,
                direction,
                Number(quantity),
                reason.trim(),
                Number(estimated_value),
                Number(id),
            ]
        );

        // Remove the old ledger entry for this adjustment.
        await connection.execute(
            `
                DELETE FROM stock_transactions
                WHERE reference_id = ?
                  AND transaction_type IN ('WASTAGE', 'ADJUSTMENT')
            `,
            [Number(id)]
        );

        // Insert the corrected ledger entry.
        await insertAdjustmentTransaction(
            connection,
            Number(id),
            item_id,
            adjustment_date,
            adjustment_type,
            direction,
            quantity,
            reason
        );

        await connection.commit();

        return res.status(200).json({
            success: true,
            message: "Stock adjustment updated successfully",
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        next(error);

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


/* =========================================================
   GET ALL STOCK ADJUSTMENTS — CURSOR PAGINATION
========================================================= */

const getStockAdjustments = async (req, res, next) => {
    try {
        const {
            cursor,
            search = "",
            adjustment_type = "",
            start_date = "",
            end_date = "",
        } = req.query;

        const limit = Math.min(
            Math.max(Number.parseInt(req.query.limit, 10) || 50, 1),
            100
        );

        if (
            cursor !== undefined &&
            !/^[1-9]\d*$/.test(String(cursor))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid cursor",
            });
        }

        if (
            adjustment_type &&
            !["WASTAGE", "ADJUSTMENT"].includes(adjustment_type)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid adjustment type",
            });
        }

        const conditions = [];
        const params = [];

        if (cursor !== undefined) {
            conditions.push("sa.id < ?");
            params.push(Number(cursor));
        }

        if (search.trim()) {
            conditions.push(`
                (
                    CAST(sa.id AS CHAR) LIKE ?
                    OR im.item_name LIKE ?
                    OR im.item_code LIKE ?
                    OR sa.reason LIKE ?
                )
            `);

            const searchValue = `%${search.trim()}%`;

            params.push(
                searchValue,
                searchValue,
                searchValue,
                searchValue
            );
        }

        if (adjustment_type) {
            conditions.push("sa.adjustment_type = ?");
            params.push(adjustment_type);
        }

        const isValidDate = (date) => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                return false;
            }

            const parsed = new Date(`${date}T00:00:00.000Z`);

            return (
                !Number.isNaN(parsed.getTime()) &&
                parsed.toISOString().slice(0, 10) === date
            );
        };

        if (start_date) {
            if (!isValidDate(start_date)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid start date",
                });
            }

            conditions.push("sa.adjustment_date >= ?");
            params.push(`${start_date} 00:00:00`);
        }

        if (end_date) {
            if (!isValidDate(end_date)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid end date",
                });
            }

            conditions.push(
                "sa.adjustment_date < DATE_ADD(?, INTERVAL 1 DAY)"
            );
            params.push(`${end_date} 00:00:00`);
        }

        if (
            start_date &&
            end_date &&
            start_date > end_date
        ) {
            return res.status(400).json({
                success: false,
                message: "Start date cannot be after end date",
            });
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const [rows] = await db.execute(
            `
                SELECT
                    sa.id,
                    sa.adjustment_date,
                    sa.item_id,
                    im.item_code,
                    im.item_name,
                    im.category,
                    sa.adjustment_type,
                    sa.adjustment_direction,
                    sa.quantity,
                    im.unit,
                    sa.reason,
                    sa.estimated_value,
                    sa.created_at,
                    sa.updated_at
                FROM stock_adjustments sa
                INNER JOIN items_master im
                    ON im.id = sa.item_id
                ${whereClause}
                ORDER BY sa.id DESC
                LIMIT ?
            `,
            [...params, limit + 1]
        );

        const hasMore = rows.length > limit;

        if (hasMore) {
            rows.pop();
        }

        const nextCursor =
            hasMore && rows.length > 0
                ? String(rows[rows.length - 1].id)
                : null;

        return res.status(200).json({
            success: true,
            count: rows.length,
            data: rows,
            pagination: {
                limit,
                nextCursor,
                hasMore,
            },
        });

    } catch (error) {
        next(error);
    }
};


/* =========================================================
   GET STOCK ADJUSTMENT BY ID
========================================================= */

const getStockAdjustmentById = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid stock adjustment ID",
            });
        }

        const [rows] = await db.execute(
            `
                SELECT
                    sa.id,
                    sa.adjustment_date,
                    sa.item_id,
                    im.item_code,
                    im.item_name,
                    im.category,
                    im.unit,
                    sa.adjustment_type,
                    sa.adjustment_direction,
                    sa.quantity,
                    sa.reason,
                    sa.estimated_value,
                    sa.created_at,
                    sa.updated_at
                FROM stock_adjustments sa
                INNER JOIN items_master im
                    ON im.id = sa.item_id
                WHERE sa.id = ?
                LIMIT 1
            `,
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Stock adjustment not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: rows[0],
        });

    } catch (error) {
        next(error);
    }
};


/* =========================================================
   EXPORT CONTROLLERS
========================================================= */

export {
    addStockAdjustment,
    updateStockAdjustment,
    getStockAdjustments,
    getStockAdjustmentById,
};