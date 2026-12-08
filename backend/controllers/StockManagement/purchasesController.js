import db from "../../config/db.js";

/* =========================================================
   VALIDATE PURCHASE ITEMS
========================================================= */

const validatePurchaseItems = (items) => {
    if (!Array.isArray(items) || items.length === 0) {
        return "At least one purchase item is required";
    }

    for (const item of items) {
        if (
            !item.item_id ||
            !Number.isInteger(Number(item.item_id)) ||
            Number(item.item_id) <= 0
        ) {
            return "Invalid item ID";
        }

        if (
            item.quantity === undefined ||
            item.quantity === null ||
            item.quantity === "" ||
            !Number.isFinite(Number(item.quantity)) ||
            Number(item.quantity) <= 0
        ) {
            return "Quantity must be greater than zero";
        }

        if (
            item.unit_cost === undefined ||
            item.unit_cost === null ||
            item.unit_cost === "" ||
            !Number.isFinite(Number(item.unit_cost)) ||
            Number(item.unit_cost) < 0
        ) {
            return "Unit cost must be zero or greater";
        }
    }

    return null;
};


/* =========================================================
   VALIDATE PURCHASE HEADER
========================================================= */

const validatePurchaseHeader = (body) => {
    const {
        purchase_date,
        //supplier_name,
        discount = 0,
        discount_type = "amount",
    } = body;

    if (!purchase_date) {
        return "Purchase date is required";
    }

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(purchase_date) ||
        Number.isNaN(Date.parse(`${purchase_date}T00:00:00Z`)) ||
        new Date(`${purchase_date}T00:00:00Z`)
            .toISOString()
            .slice(0, 10) !== purchase_date
    ) {
        return "Invalid purchase date";
    }

    // if (
    //     typeof supplier_name !== "string" ||
    //     !supplier_name.trim()
    // ) {
    //     return "Supplier name is required";
    // }

    if (
        discount === null ||
        discount === "" ||
        !Number.isFinite(Number(discount)) ||
        Number(discount) < 0
    ) {
        return "Discount must be zero or greater";
    }

    if (!["percentage", "amount"].includes(discount_type)) {
        return "Discount type must be percentage or amount";
    }

    if (
        discount_type === "percentage" &&
        Number(discount) > 100
    ) {
        return "Percentage discount cannot exceed 100";
    }

    return null;
};


/* =========================================================
   VALIDATE ITEM IDS
========================================================= */

const validateItemIds = async (connection, items) => {
    const itemIds = [
        ...new Set(items.map((item) => Number(item.item_id))),
    ];

    const placeholders = itemIds.map(() => "?").join(", ");

    const [existingItems] = await connection.execute(
        `
            SELECT id
            FROM items_master
            WHERE id IN (${placeholders})
        `,
        itemIds
    );

    if (existingItems.length !== itemIds.length) {
        return "One or more selected items do not exist";
    }

    return null;
};


/* =========================================================
   INSERT PURCHASE ITEMS
========================================================= */

const insertPurchaseItems = async (
    connection,
    purchaseId,
    items
) => {
    for (const item of items) {
        await connection.execute(
            `
                INSERT INTO purchase_items (
                    purchase_id,
                    item_id,
                    quantity,
                    unit_cost
                )
                VALUES (?, ?, ?, ?)
            `,
            [
                purchaseId,
                Number(item.item_id),
                Number(item.quantity),
                Number(item.unit_cost),
            ]
        );
    }
};


/* =========================================================
   INSERT PURCHASE STOCK TRANSACTIONS
========================================================= */

const insertPurchaseStockTransactions = async (
    connection,
    purchaseId,
    items,
    purchaseDate
) => {
    for (const item of items) {
        await connection.execute(
            `
                INSERT INTO stock_transactions (
                    item_id,
                    transaction_date,
                    transaction_type,
                    reference_id,
                    quantity
                )
                VALUES (?, ?, 'PURCHASE', ?, ?)
            `,
            [
                Number(item.item_id),
                `${purchaseDate} 00:00:00`,
                purchaseId,
                Number(item.quantity),
            ]
        );
    }
};


/* =========================================================
   CALCULATE PURCHASE TOTALS
========================================================= */

const calculatePurchaseTotals = async (
    connection,
    purchaseId,
    discount,
    discountType
) => {
    const [rows] = await connection.execute(
        `
            SELECT COALESCE(SUM(total), 0) AS subtotal
            FROM purchase_items
            WHERE purchase_id = ?
        `,
        [purchaseId]
    );

    const subtotal = Number(rows[0].subtotal);

    let discountAmount = 0;

    if (discountType === "percentage") {
        discountAmount = Number(
            ((subtotal * Number(discount)) / 100).toFixed(2)
        );
    } else {
        discountAmount = Number(Number(discount).toFixed(2));
    }

    if (discountAmount > subtotal) {
        throw new Error("Discount cannot exceed purchase subtotal");
    }

    const grandTotal = Number(
        (subtotal - discountAmount).toFixed(2)
    );

    await connection.execute(
        `
            UPDATE purchases
            SET
                subtotal = ?,
                discount_type = ?,
                discount = ?,
                grand_total = ?
            WHERE id = ?
        `,
        [
            subtotal,
            discountType,
            Number(discount),
            grandTotal,
            purchaseId,
        ]
    );

    return {
        subtotal,
        discount_type: discountType,
        discount: Number(discount),
        discount_amount: discountAmount,
        grand_total: grandTotal,
    };
};


/* =========================================================
   ADD PURCHASE
========================================================= */

const addPurchase = async (req, res, next) => {
    let connection;

    try {
        const {
            purchase_date,
            supplier_name,
            discount = 0,
            discount_type = "amount",
            received_by = null,
            notes = null,
            items,
        } = req.body;

        // Validate header
        const headerError = validatePurchaseHeader(req.body);

        if (headerError) {
            return res.status(400).json({
                success: false,
                message: headerError,
            });
        }

        // Validate items
        const itemsError = validatePurchaseItems(items);

        if (itemsError) {
            return res.status(400).json({
                success: false,
                message: itemsError,
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Verify selected items exist
        const itemError = await validateItemIds(
            connection,
            items
        );

        if (itemError) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: itemError,
            });
        }

        // Insert purchase header
        const [result] = await connection.execute(
            `
                INSERT INTO purchases (
                    purchase_date,
                    supplier_name,
                    subtotal,
                    discount_type,
                    discount,
                    grand_total,
                    received_by,
                    notes
                )
                VALUES (?, ?, 0, ?, ?, 0, ?, ?)
            `,
            [
                purchase_date,
                supplier_name.trim(),
                discount_type,
                Number(discount),
                received_by?.trim?.() || null,
                notes?.trim?.() || null,
            ]
        );

        const purchaseId = result.insertId;

        // Insert purchase items
        await insertPurchaseItems(
            connection,
            purchaseId,
            items
        );

        // Record purchased quantities in stock
        await insertPurchaseStockTransactions(
            connection,
            purchaseId,
            items,
            purchase_date
        );

        // Calculate totals
        const totals = await calculatePurchaseTotals(
            connection,
            purchaseId,
            discount,
            discount_type
        );

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: "Purchase added successfully",
            data: {
                id: purchaseId,
                purchase_date,
                supplier_name: supplier_name.trim(),
                ...totals,
                received_by,
                notes,
                items,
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
   UPDATE PURCHASE
========================================================= */

const updatePurchase = async (req, res, next) => {
    let connection;

    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid purchase ID",
            });
        }

        const {
            purchase_date,
            supplier_name,
            discount = 0,
            discount_type = "amount",
            received_by = null,
            notes = null,
            items,
        } = req.body;

        // Validate header
        const headerError = validatePurchaseHeader(req.body);

        if (headerError) {
            return res.status(400).json({
                success: false,
                message: headerError,
            });
        }

        // Validate items
        const itemsError = validatePurchaseItems(items);

        if (itemsError) {
            return res.status(400).json({
                success: false,
                message: itemsError,
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Check purchase exists and lock its row
        const [purchases] = await connection.execute(
            `
                SELECT id
                FROM purchases
                WHERE id = ?
                FOR UPDATE
            `,
            [id]
        );

        if (purchases.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Purchase not found",
            });
        }

        // Verify selected items exist
        const itemError = await validateItemIds(
            connection,
            items
        );

        if (itemError) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: itemError,
            });
        }

        // Update purchase header
        await connection.execute(
            `
                UPDATE purchases
                SET
                    purchase_date = ?,
                    supplier_name = ?,
                    discount_type = ?,
                    discount = ?,
                    received_by = ?,
                    notes = ?
                WHERE id = ?
            `,
            [
                purchase_date,
                supplier_name.trim(),
                discount_type,
                Number(discount),
                received_by?.trim?.() || null,
                notes?.trim?.() || null,
                id,
            ]
        );

        // Delete old stock transactions for this purchase
        await connection.execute(
            `
                DELETE FROM stock_transactions
                WHERE transaction_type = 'PURCHASE'
                  AND reference_id = ?
            `,
            [Number(id)]
        );

        // Delete existing purchase items
        await connection.execute(
            `
                DELETE FROM purchase_items
                WHERE purchase_id = ?
            `,
            [id]
        );

        // Insert updated purchase items
        await insertPurchaseItems(
            connection,
            Number(id),
            items
        );

        // Record updated stock transactions
        await insertPurchaseStockTransactions(
            connection,
            Number(id),
            items,
            purchase_date
        );

        // Recalculate totals
        const totals = await calculatePurchaseTotals(
            connection,
            Number(id),
            discount,
            discount_type
        );

        await connection.commit();

        return res.status(200).json({
            success: true,
            message: "Purchase updated successfully",
            data: {
                id: Number(id),
                purchase_date,
                supplier_name: supplier_name.trim(),
                ...totals,
                received_by,
                notes,
                items,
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
   GET PURCHASES (CURSOR PAGINATION)
========================================================= */

const getPurchases = async (req, res, next) => {
    try {
        const {
            cursor = null,
            limit = 10,
            search = "",
        } = req.query;

        const pageSize = Math.min(
            Math.max(Number.parseInt(limit, 10) || 10, 1),
            100
        );

        const conditions = [];
        const params = [];

        if (cursor !== null && cursor !== "") {
            if (!/^[1-9]\d*$/.test(String(cursor))) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid cursor",
                });
            }

            conditions.push("p.id < ?");
            params.push(Number(cursor));
        }

        if (search.trim()) {
            conditions.push(
                "(p.supplier_name LIKE ? OR CAST(p.id AS CHAR) LIKE ?)"
            );

            params.push(
                `%${search.trim()}%`,
                `%${search.trim()}%`
            );
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const [rows] = await db.execute(
            `
                SELECT
                    p.id,
                    p.purchase_date,
                    p.supplier_name,
                    p.subtotal,
                    p.discount_type,
                    p.discount,
                    p.grand_total,
                    p.received_by,
                    p.notes,
                    p.created_at,
                    p.updated_at,
                    COUNT(pi.id) AS item_count
                FROM purchases p
                LEFT JOIN purchase_items pi
                    ON pi.purchase_id = p.id
                ${whereClause}
                GROUP BY
                    p.id,
                    p.purchase_date,
                    p.supplier_name,
                    p.subtotal,
                    p.discount_type,
                    p.discount,
                    p.grand_total,
                    p.received_by,
                    p.notes,
                    p.created_at,
                    p.updated_at
                ORDER BY p.id DESC
                LIMIT ?
            `,
            [...params, pageSize + 1]
        );

        const hasMore = rows.length > pageSize;
        const data = hasMore
            ? rows.slice(0, pageSize)
            : rows;

        const nextCursor = hasMore
            ? data[data.length - 1].id
            : null;

        return res.status(200).json({
            success: true,
            data,
            pagination: {
                limit: pageSize,
                hasMore,
                nextCursor,
            },
        });

    } catch (error) {
        next(error);
    }
};


/* =========================================================
   GET PURCHASE BY ID
========================================================= */

const getPurchaseById = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid purchase ID",
            });
        }

        const [purchases] = await db.execute(
            `
                SELECT
                    id,
                    purchase_date,
                    supplier_name,
                    subtotal,
                    discount_type,
                    discount,
                    grand_total,
                    received_by,
                    notes,
                    created_at,
                    updated_at
                FROM purchases
                WHERE id = ?
            `,
            [id]
        );

        if (purchases.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Purchase not found",
            });
        }

        const [items] = await db.execute(
            `
                SELECT
                    pi.id,
                    pi.item_id,
                    im.item_name,
                    im.category,
                    im.unit,
                    pi.quantity,
                    pi.unit_cost,
                    pi.total
                FROM purchase_items pi
                INNER JOIN items_master im
                    ON im.id = pi.item_id
                WHERE pi.purchase_id = ?
                ORDER BY pi.id ASC
            `,
            [id]
        );

        return res.status(200).json({
            success: true,
            data: {
                ...purchases[0],
                items,
            },
        });

    } catch (error) {
        next(error);
    }
};


/* =========================================================
   EXPORT CONTROLLERS
========================================================= */

export {
    addPurchase,
    updatePurchase,
    getPurchases,
    getPurchaseById,
};