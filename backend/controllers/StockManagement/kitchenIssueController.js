import db from "../../config/db.js";

/* =========================================================
   VALIDATE KITCHEN ISSUE HEADER
========================================================= */

const validateKitchenIssueHeader = (body) => {
    const {
        issue_date,
        Staff_Category_Id,
        issued_by,
        received_by,
    } = body;

    if (!issue_date) {
        return "Issue date is required";
    }

    if (
        Number.isNaN(Date.parse(issue_date)) ||
        typeof issue_date !== "string"
    ) {
        return "Invalid issue date";
    }

    if (
        typeof Staff_Category_Id !== "string" ||
        !Staff_Category_Id.trim()
    ) {
        return "Kitchen section is required";
    }

    if (
        typeof issued_by !== "string" ||
        !issued_by.trim()
    ) {
        return "Issued by is required";
    }

    if (
        typeof received_by !== "string" ||
        !received_by.trim()
    ) {
        return "Received by is required";
    }

    return null;
};


/* =========================================================
   VALIDATE KITCHEN ISSUE ITEMS
========================================================= */

const validateKitchenIssueItems = (items) => {
    if (!Array.isArray(items) || items.length === 0) {
        return "At least one raw material is required";
    }

    for (const item of items) {
        if (
            item.item_id === undefined ||
            item.item_id === null ||
            !/^[1-9]\d*$/.test(String(item.item_id))
        ) {
            return "Invalid raw material ID";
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
            typeof item.unit !== "string" ||
            !item.unit.trim()
        ) {
            return "Unit is required for every raw material";
        }
    }

    return null;
};


/* =========================================================
   VALIDATE KITCHEN SECTION
========================================================= */

const validateKitchenSection = async (
    connection,
    Staff_Category_Id
) => {
    const [categories] = await connection.execute(
        `
            SELECT Staff_Category_Id
            FROM kitchen_staff_categories
            WHERE Staff_Category_Id = ?
            LIMIT 1
        `,
        [Staff_Category_Id]
    );

    if (categories.length === 0) {
        return "Selected kitchen section does not exist";
    }

    return null;
};


/* =========================================================
   VALIDATE RAW MATERIAL IDS
========================================================= */

const validateItemIds = async (connection, items) => {
    const itemIds = [
        ...new Set(
            items.map((item) => Number(item.item_id))
        ),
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
        return "One or more selected raw materials do not exist";
    }

    return null;
};


/* =========================================================
   INSERT KITCHEN ISSUE ITEMS
========================================================= */

const insertKitchenIssueItems = async (
    connection,
    kitchenIssueId,
    items
) => {
    for (const item of items) {
        await connection.execute(
            `
                INSERT INTO kitchen_issue_stock_items (
                    kitchen_issue_id,
                    item_id,
                    quantity,
                    unit
                )
                VALUES (?, ?, ?, ?)
            `,
            [
                kitchenIssueId,
                Number(item.item_id),
                Number(item.quantity),
                item.unit.trim(),
            ]
        );
    }
};


/* =========================================================
   INSERT KITCHEN ISSUE STOCK TRANSACTIONS
========================================================= */

const insertKitchenIssueStockTransactions = async (
    connection,
    kitchenIssueId,
    items,
    issueDate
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
                VALUES (?, ?, 'KITCHEN_ISSUE', ?, ?)
            `,
            [
                Number(item.item_id),
                issueDate,
                kitchenIssueId,
                Number(item.quantity),
            ]
        );
    }
};


/* =========================================================
   ADD KITCHEN ISSUE STOCK
========================================================= */

const addKitchenIssueStock = async (req, res, next) => {
    let connection;

    try {
        const {
            issue_date,
            Staff_Category_Id,
            issued_by,
            received_by,
            purpose_notes = null,
            remarks = null,
            items,
        } = req.body;

        // Validate header
        const headerError = validateKitchenIssueHeader(req.body);

        if (headerError) {
            return res.status(400).json({
                success: false,
                message: headerError,
            });
        }

        // Validate items
        const itemsError = validateKitchenIssueItems(items);

        if (itemsError) {
            return res.status(400).json({
                success: false,
                message: itemsError,
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Validate kitchen section
        const sectionError = await validateKitchenSection(
            connection,
            Staff_Category_Id.trim()
        );

        if (sectionError) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: sectionError,
            });
        }

        // Validate raw materials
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

        // Insert main kitchen issue record
        const [result] = await connection.execute(
            `
                INSERT INTO kitchen_issue_stock (
                    issue_date,
                    Staff_Category_Id,
                    issued_by,
                    received_by,
                    purpose_notes,
                    remarks
                )
                VALUES (?, ?, ?, ?, ?, ?)
            `,
            [
                issue_date,
                Staff_Category_Id.trim(),
                issued_by.trim(),
                received_by.trim(),
                purpose_notes?.trim?.() || null,
                remarks?.trim?.() || null,
            ]
        );

        const kitchenIssueId = result.insertId;

        // Insert issue item rows
        await insertKitchenIssueItems(
            connection,
            kitchenIssueId,
            items
        );

        // Record stock movements
        await insertKitchenIssueStockTransactions(
            connection,
            kitchenIssueId,
            items,
            issue_date
        );

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: "Kitchen issue recorded successfully",
            data: {
                id: kitchenIssueId,
                issue_date,
                Staff_Category_Id: Staff_Category_Id.trim(),
                issued_by: issued_by.trim(),
                received_by: received_by.trim(),
                purpose_notes,
                remarks,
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
   UPDATE KITCHEN ISSUE STOCK
========================================================= */

const updateKitchenIssueStock = async (req, res, next) => {
    let connection;

    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid kitchen issue ID",
            });
        }

        const {
            issue_date,
            Staff_Category_Id,
            issued_by,
            received_by,
            purpose_notes = null,
            remarks = null,
            items,
        } = req.body;

        // Validate header
        const headerError = validateKitchenIssueHeader(req.body);

        if (headerError) {
            return res.status(400).json({
                success: false,
                message: headerError,
            });
        }

        // Validate items
        const itemsError = validateKitchenIssueItems(items);

        if (itemsError) {
            return res.status(400).json({
                success: false,
                message: itemsError,
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Check issue exists and lock its row
        const [existingIssues] = await connection.execute(
            `
                SELECT id
                FROM kitchen_issue_stock
                WHERE id = ?
                FOR UPDATE
            `,
            [id]
        );

        if (existingIssues.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Kitchen issue not found",
            });
        }

        // Validate kitchen section
        const sectionError = await validateKitchenSection(
            connection,
            Staff_Category_Id.trim()
        );

        if (sectionError) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: sectionError,
            });
        }

        // Validate raw materials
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

        // Update main issue record
        await connection.execute(
            `
                UPDATE kitchen_issue_stock
                SET
                    issue_date = ?,
                    Staff_Category_Id = ?,
                    issued_by = ?,
                    received_by = ?,
                    purpose_notes = ?,
                    remarks = ?
                WHERE id = ?
            `,
            [
                issue_date,
                Staff_Category_Id.trim(),
                issued_by.trim(),
                received_by.trim(),
                purpose_notes?.trim?.() || null,
                remarks?.trim?.() || null,
                Number(id),
            ]
        );

        // Remove previous stock transactions for this issue
        await connection.execute(
            `
                DELETE FROM stock_transactions
                WHERE transaction_type = 'KITCHEN_ISSUE'
                  AND reference_id = ?
            `,
            [Number(id)]
        );

        // Remove existing issue item rows
        await connection.execute(
            `
                DELETE FROM kitchen_issue_stock_items
                WHERE kitchen_issue_id = ?
            `,
            [Number(id)]
        );

        // Insert updated item rows
        await insertKitchenIssueItems(
            connection,
            Number(id),
            items
        );

        // Record updated stock transactions
        await insertKitchenIssueStockTransactions(
            connection,
            Number(id),
            items,
            issue_date
        );

        await connection.commit();

        return res.status(200).json({
            success: true,
            message: "Kitchen issue updated successfully",
            data: {
                id: Number(id),
                issue_date,
                Staff_Category_Id: Staff_Category_Id.trim(),
                issued_by: issued_by.trim(),
                received_by: received_by.trim(),
                purpose_notes,
                remarks,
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
   GET ALL KITCHEN ISSUES
   CURSOR PAGINATION
========================================================= */

const getKitchenIssueStocks = async (req, res, next) => {
    try {
        const {
            cursor,
            search = "",
            Staff_Category_Id = "",
            start_date = "",
            end_date = "",
        } = req.query;

        // Default 50 records; maximum 100
        const limit = Math.min(
            Math.max(
                Number.parseInt(req.query.limit, 10) || 50,
                1
            ),
            100
        );

        // Validate cursor
        if (
            cursor !== undefined &&
            !/^[1-9]\d*$/.test(String(cursor))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid cursor",
            });
        }

        const conditions = [];
        const params = [];

        // Cursor pagination
        if (cursor !== undefined) {
            conditions.push("kis.id < ?");
            params.push(Number(cursor));
        }

        // Search by issue ID, issued by, or received by
        if (search.trim()) {
            conditions.push(`
                (
                    CAST(kis.id AS CHAR) LIKE ?
                    OR kis.issued_by LIKE ?
                    OR kis.received_by LIKE ?
                    OR ksc.Category_Names LIKE ?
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

        // Filter by kitchen section
        if (Staff_Category_Id.trim()) {
            conditions.push("kis.Staff_Category_Id = ?");
            params.push(Staff_Category_Id.trim());
        }

        // Filter by start date
        if (start_date) {
            if (
                !/^\d{4}-\d{2}-\d{2}$/.test(start_date) ||
                Number.isNaN(Date.parse(`${start_date}T00:00:00Z`)) ||
                new Date(`${start_date}T00:00:00Z`)
                    .toISOString()
                    .slice(0, 10) !== start_date
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid start date",
                });
            }

            conditions.push("kis.issue_date >= ?");
            params.push(`${start_date} 00:00:00`);
        }

        // Filter by end date (inclusive)
        if (end_date) {
            if (
                !/^\d{4}-\d{2}-\d{2}$/.test(end_date) ||
                Number.isNaN(Date.parse(`${end_date}T00:00:00Z`)) ||
                new Date(`${end_date}T00:00:00Z`)
                    .toISOString()
                    .slice(0, 10) !== end_date
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid end date",
                });
            }

            conditions.push("kis.issue_date < DATE_ADD(?, INTERVAL 1 DAY)");
            params.push(`${end_date} 00:00:00`);
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const [rows] = await db.execute(
            `
                SELECT
                    kis.id,
                    kis.issue_date,
                    kis.Staff_Category_Id,
                    ksc.Category_Names AS kitchen_section,
                    kis.issued_by,
                    kis.received_by,
                    kis.purpose_notes,
                    kis.remarks,
                    kis.created_at,
                    kis.updated_at,
                    COUNT(kisi.id) AS item_count
                FROM kitchen_issue_stock kis
                INNER JOIN kitchen_staff_categories ksc
                    ON ksc.Staff_Category_Id = kis.Staff_Category_Id
                LEFT JOIN kitchen_issue_stock_items kisi
                    ON kisi.kitchen_issue_id = kis.id
                ${whereClause}
                GROUP BY
                    kis.id,
                    kis.issue_date,
                    kis.Staff_Category_Id,
                    ksc.Category_Names,
                    kis.issued_by,
                    kis.received_by,
                    kis.purpose_notes,
                    kis.remarks,
                    kis.created_at,
                    kis.updated_at
                ORDER BY kis.id DESC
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
   GET KITCHEN ISSUE BY ID
========================================================= */

const getKitchenIssueStockById = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid kitchen issue ID",
            });
        }

        // Fetch issue header
        const [issues] = await db.execute(
            `
                SELECT
                    kis.id,
                    kis.issue_date,
                    kis.Staff_Category_Id,
                    ksc.Category_Names AS kitchen_section,
                    kis.issued_by,
                    kis.received_by,
                    kis.purpose_notes,
                    kis.remarks,
                    kis.created_at,
                    kis.updated_at
                FROM kitchen_issue_stock kis
                INNER JOIN kitchen_staff_categories ksc
                    ON ksc.Staff_Category_Id = kis.Staff_Category_Id
                WHERE kis.id = ?
                LIMIT 1
            `,
            [id]
        );

        if (issues.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Kitchen issue not found",
            });
        }

        // Fetch issue items
        const [items] = await db.execute(
            `
                SELECT
                    kisi.id,
                    kisi.item_id,
                    im.item_code,
                    im.item_name,
                    im.category,
                    kisi.quantity,
                    kisi.unit,
                    kisi.created_at
                FROM kitchen_issue_stock_items kisi
                INNER JOIN items_master im
                    ON im.id = kisi.item_id
                WHERE kisi.kitchen_issue_id = ?
                ORDER BY kisi.id ASC
            `,
            [id]
        );

        return res.status(200).json({
            success: true,
            data: {
                ...issues[0],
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
    addKitchenIssueStock,
    updateKitchenIssueStock,
    getKitchenIssueStocks,
    getKitchenIssueStockById,
};