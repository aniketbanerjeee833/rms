import db from "../../config/db.js";

const normalizeItemName = (name) => {
    return name
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase();
};

// GET ALL ITEMS

const getItems = async (req, res, next) => {
    try {
        const {
            search = "",
            category_id = "",
            cursor,
            namesOnly = "false",
        } = req.query;

        const isNamesOnly = namesOnly === "true";

        // Default 50 records; maximum 100 records per request
        const limit = Math.min(
            Math.max(parseInt(req.query.limit, 10) || 50, 1),
            100
        );

        // Validate cursor
        if (
            cursor !== undefined &&
            !/^[1-9]\d*$/.test(cursor)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid cursor",
            });
        }

        // Validate category ID
        if (
            category_id !== "" &&
            !/^[1-9]\d*$/.test(String(category_id))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID",
            });
        }

        // Select columns based on requested mode
        let sql = isNamesOnly
            ? `
                SELECT
                    im.id,
                    im.item_name
                FROM items_master im
                WHERE 1 = 1
            `
            : `
                SELECT
                    im.id,
                    im.item_code,
                    im.item_name,
                    im.category_id,
                    c.category_name AS category,
                    im.unit,
                    im.minimum_stock,
                    im.reorder_level,
                    im.target_stock,
                    im.preferred_supplier,
                    im.description,
                    im.created_at,
                    im.updated_at

                FROM items_master im

                LEFT JOIN item_master_category c
                    ON im.category_id = c.id

                WHERE 1 = 1
            `;

        const params = [];

        // Search across relevant item fields
        if (search.trim()) {
            if (isNamesOnly) {
                sql += `
                    AND im.item_name LIKE ?
                `;

                params.push(`%${search.trim()}%`);

            } else {
                sql += `
                    AND (
                        im.item_name LIKE ?
                      
                        OR c.category_name LIKE ?
                        OR im.preferred_supplier LIKE ?
                        OR im.unit LIKE ?
                       
                    )
                `;

                const searchValue = `%${search.trim()}%`;

                params.push(
                    searchValue,
                    searchValue,
                    searchValue,
                    searchValue,
                    searchValue,
                    searchValue
                );
            }
        }

        // Filter by category ID
        if (category_id !== "") {
            sql += `
                AND im.category_id = ?
            `;

            params.push(category_id);
        }

        // Cursor pagination
        if (cursor !== undefined) {
            sql += `
                AND im.id < ?
            `;

            params.push(cursor);
        }

        // Fetch one extra row to determine whether more records exist
        sql += `
            ORDER BY im.id DESC
            LIMIT ?
        `;

        params.push(limit + 1);

        const [items] = await db.execute(sql, params);

        const hasMore = items.length > limit;

        // Remove extra row
        if (hasMore) {
            items.pop();
        }

        const nextCursor =
            hasMore && items.length > 0
                ? String(items[items.length - 1].id)
                : null;

        return res.status(200).json({
            success: true,
            count: items.length,
            data: items,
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

// GET ALL ITEM MASTER CATEGORIES
const getItemMasterCategories = async (req, res, next) => {
    try {
        const {
            search = "",
            cursor,
            activeOnly = "true",
        } = req.query;

        // Default 50 records; maximum 100
        const limit = Math.min(
            Math.max(parseInt(req.query.limit, 10) || 50, 1),
            100
        );

        // Validate cursor
        if (
            cursor !== undefined &&
            !/^[1-9]\d*$/.test(cursor)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid cursor",
            });
        }

        let sql = `
            SELECT
                id,
                category_name,
                is_active,
                created_at,
                updated_at
            FROM item_master_category
            WHERE 1 = 1
        `;

        const params = [];

        // Search category name
        if (search.trim()) {
            sql += ` AND category_name LIKE ?`;
            params.push(`%${search.trim()}%`);
        }

        // Only active categories for dropdown
        if (activeOnly === "true") {
            sql += ` AND is_active = 1`;
        }

        // Cursor pagination
        if (cursor !== undefined) {
            sql += ` AND id < ?`;
            params.push(cursor);
        }

        sql += `
            ORDER BY id DESC
            LIMIT ?
        `;

        params.push(limit + 1);

        const [categories] = await db.execute(sql, params);

        const hasMore = categories.length > limit;

        if (hasMore) {
            categories.pop();
        }

        const nextCursor =
            hasMore && categories.length > 0
                ? String(categories[categories.length - 1].id)
                : null;

        return res.status(200).json({
            success: true,
            count: categories.length,
            data: categories,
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








// GET ITEM BY ID
const getItemById = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID",
            });
        }

        const [items] = await db.execute(
            `
                SELECT
                    id,
                    item_code,
                    item_name,
                    category,
                    unit,
                    minimum_stock,
                    reorder_level,
                    target_stock,
                    preferred_supplier,
                    description,
                    created_at,
                    updated_at
                FROM items_master
                WHERE id = ?
                LIMIT 1
            `,
            [id]
        );

        if (items.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Item not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: items[0],
        });

    } catch (error) {
        next(error);
    }
};




// ADD ITEM
const addItem = async (req, res, next) => {
    let connection;

    try {
        let {
            item_name,
            category,
            unit,
            minimum_stock = 0,
            reorder_level = 0,
            target_stock = 0,
            preferred_supplier = "",
            description = "",
        } = req.body;

        item_name = item_name?.trim();
        category = category?.trim();
        unit = unit?.trim();
         preferred_supplier = preferred_supplier?.trim() || null;
        description = description?.trim() || null;

        if (!item_name || !category || !unit) {
            return res.status(400).json({
                success: false,
                message: "Item name, category and unit are required",
            });
        }

        if (category.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Category cannot exceed 100 characters",
            });
        }

        const numericFields = {
            minimum_stock,
            reorder_level,
            target_stock,
        };

        for (const [field, value] of Object.entries(numericFields)) {
            if (
                value === "" ||
                value === null ||
                !Number.isFinite(Number(value)) ||
                Number(value) < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: `${field} must be a non-negative number`,
                });
            }
        }

        connection = await db.getConnection();
        await connection.beginTransaction();
         // CHECK FOR DUPLICATE ITEM NAME
        const normalizedName = normalizeItemName(item_name);

        const [duplicateItems] = await connection.execute(
            `
        SELECT id
        FROM items_master
        WHERE LOWER(
            REGEXP_REPLACE(TRIM(item_name), '[[:space:]]+', ' ')
        ) = ?
        LIMIT 1
    `,
            [normalizedName]
        );

        if (duplicateItems.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: "An item with this name already exists.",
            });
        }

        // 1. Find existing category or create a new one.
        // Unique constraint prevents duplicate category names.
        await connection.execute(
            `
                INSERT INTO item_master_category (
                    category_name
                )
                VALUES (?)
                ON DUPLICATE KEY UPDATE
                    id = LAST_INSERT_ID(id)
            `,
            [category]
        );

        // Get category ID
        const [categoryRows] = await connection.execute(
            `
                SELECT id, category_name
                FROM item_master_category
                WHERE category_name = ?
                
                LIMIT 1
            `,
            [category]
        );

        if (categoryRows.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Category is  unavailable",
            });
        }

        const categoryId = categoryRows[0].id;

        // 2. Insert item
        const [result] = await connection.execute(
            `
                INSERT INTO items_master (
                    item_name,
                    category_id,
                    unit,
                    minimum_stock,
                    reorder_level,
                    target_stock,
                    description
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `,
            [
                item_name,
                categoryId,
                unit,
                minimum_stock,
                reorder_level,
                target_stock,
                description,
            ]
        );

        const itemId = result.insertId;

        // 3. Generate item code
        const itemCode = `RM${String(itemId).padStart(4, "0")}`;

        await connection.execute(
            `
                UPDATE items_master
                SET item_code = ?
                WHERE id = ?
            `,
            [itemCode, itemId]
        );

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: "Item added successfully",
            data: {
                id: itemId,
                item_code: itemCode,
                item_name,
                category_id: categoryId,
                category: categoryRows[0].category_name,
                unit,
                minimum_stock,
                reorder_level,
                target_stock,
                description,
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

// UPDATE ITEM

const updateItem = async (req, res, next) => {
    let connection;

    try {
        const { id } = req.params;

        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID",
            });
        }

        let {
            item_name,
            category,
            unit,
            minimum_stock,
            reorder_level,
            target_stock,
            preferred_supplier = "",
            description = "",
        } = req.body;

        item_name = item_name?.trim();
        category = category?.trim().replace(/\s+/g, " ");
        unit = unit?.trim();
          preferred_supplier = preferred_supplier?.trim() || null;
        description = description?.trim() || null;

        if (!item_name || !category || !unit) {
            return res.status(400).json({
                success: false,
                message: "Item name, category and unit are required",
            });
        }

        const numericFields = {
            minimum_stock,
            reorder_level,
            target_stock,
        };

        for (const [field, value] of Object.entries(numericFields)) {
            if (
                value === undefined ||
                value === null ||
                value === "" ||
                !Number.isFinite(Number(value)) ||
                Number(value) < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: `${field} must be a non-negative number`,
                });
            }
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        // Check whether the item exists
        const [existingItems] = await connection.execute(
            `
                SELECT id
                FROM items_master
                WHERE id = ?
                FOR UPDATE
            `,
            [id]
        );

        if (existingItems.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Item not found",
            });
        }
         const normalizedName = normalizeItemName(item_name);

        const [duplicateItems] = await connection.execute(
            `
        SELECT id
        FROM items_master
        WHERE LOWER(
            REGEXP_REPLACE(TRIM(item_name), '[[:space:]]+', ' ')
        ) = ?
        AND id != ?
        LIMIT 1
    `,
            [normalizedName, id]
        );

        if (duplicateItems.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: "An item with this name already exists.",
            });
        }


        // Find the category or create it if it doesn't exist
        await connection.execute(
            `
                INSERT INTO item_master_category (category_name)
                VALUES (?)
                ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)
            `,
            [category]
        );

        // Get the category ID
        const [categoryRows] = await connection.execute(
            `
                SELECT id, category_name, is_active
                FROM item_master_category
                WHERE category_name = ?
                LIMIT 1
            `,
            [category]
        );

        if (categoryRows.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Unable to find or create category",
            });
        }

        const selectedCategory = categoryRows[0];

        // Do not allow assigning an inactive category
        if (!selectedCategory.is_active) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "This category is inactive. Please select another category.",
            });
        }

        // Update item
        // item_code remains unchanged
        await connection.execute(
            `
                UPDATE items_master
                SET
                    item_name = ?,
                    category_id = ?,
                    unit = ?,
                    minimum_stock = ?,
                    reorder_level = ?,
                    target_stock = ?,
                    description = ?
                WHERE id = ?
            `,
            [
                item_name,
                selectedCategory.id,
                unit,
                minimum_stock,
                reorder_level,
                target_stock,
                description,
                id,
            ]
        );

        await connection.commit();

        return res.status(200).json({
            success: true,
            message: "Item updated successfully",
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
const deleteItem = async (req, res, next) => {
    try {
        const { id } = req.params;

        // Validate item ID
        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID",
            });
        }

        // Delete item
        const [result] = await db.execute(
            `
                DELETE FROM items_master
                WHERE id = ?
            `,
            [id]
        );

        // Check whether the item existed
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Item not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Item deleted successfully",
        });

    } catch (error) {
        // Handle foreign key constraint
        if (
            error.code === "ER_ROW_IS_REFERENCED_2" ||
            error.errno === 1451
        ) {
            return res.status(409).json({
                success: false,
                message: "This item cannot be deleted because it is already used in other records.",
            });
        }

        next(error);
    }
};

// EXPORT CONTROLLERS
export {
    getItems,
    getItemMasterCategories,
    getItemById,
    addItem,
    updateItem,
    deleteItem,
};