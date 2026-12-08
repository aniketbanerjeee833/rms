import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";

import {
  itemApi,
  useAddCategoryMutation,
  useGetAllCategoriesQuery,
} from "../../redux/api/itemApi";
import {
  foodItemApi,
  useEditSingleFoodItemMutation,
} from "../../redux/api/foodItemApi";
import { foodFormSchema } from "../../schema/foodFormSchema";

const cleanMoney = (value) => {
  let val = String(value ?? "").replace(/[^0-9.]/g, "");
  const parts = val.split(".");
  if (parts.length > 2) val = `${parts[0]}.${parts.slice(1).join("")}`;
  if (val.includes(".")) {
    const [integer, decimal] = val.split(".");
    val = `${integer}.${decimal.slice(0, 2)}`;
  }
  return val;
};

const TAX_OPTIONS = [
  ["None", "None"],
  ["GST0", "GST @0%"], ["IGST0", "IGST @0%"],
  ["GST0.25", "GST @0.25%"], ["IGST0.25", "IGST @0.25%"],
  ["GST3", "GST @3%"], ["IGST3", "IGST @3%"],
  ["GST5", "GST @5%"], ["IGST5", "IGST @5%"],
  ["GST12", "GST @12%"], ["IGST12", "IGST @12%"],
  ["GST18", "GST @18%"], ["IGST18", "IGST @18%"],
  ["GST28", "GST @28%"], ["IGST28", "IGST @28%"],
  ["GST40", "GST @40%"], ["IGST40", "IGST @40%"],
];

export default function EditFoodItemModal({ onClose, foodItem, editingFoodItem }) {
  const dispatch = useDispatch();
  const categoryRef = useRef(null);
  const { data: categories } = useGetAllCategoriesQuery();
  const [categorySearch, setCategorySearch] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [preview, setPreview] = useState(null);
  const [addCategory] = useAddCategoryMutation();
  const [editFoodItem, { isLoading: isAddingFoodItem }] = useEditSingleFoodItemMutation();

  const {
    register,
    control,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(foodFormSchema),
    defaultValues: {
      Item_Name: "",
      Item_Category: "",
      Tax_Type: "None",
      DineIn_Item_Price: "",
      DineIn_Tax_Amount: "0.00",
      DineIn_Amount: "0.00",
      Takeaway_Item_Price: "",
      Takeaway_Tax_Amount: "0.00",
      Takeaway_Amount: "0.00",
      Item_Image: undefined,
    },
  });

  // Tax is calculated from the selected GST/IGST rate and added to the base price.
  const getTaxRate = (taxType) => {
    if (!taxType || taxType === "None") return 0;
    const match = String(taxType).match(/^(?:GST|IGST)(\d+(?:\.\d+)?)$/);
    return match ? Number(match[1]) : 0;
  };

  const calculateAmounts = (price, taxType) => {
    const basePrice = Number(price) || 0;
    const taxRate = getTaxRate(taxType);
    const taxAmount = Number(((basePrice * taxRate) / 100).toFixed(2));
    const finalAmount = Number((basePrice + taxAmount).toFixed(2));
    return {
      taxAmount: taxAmount.toFixed(2),
      finalAmount: finalAmount.toFixed(2),
    };
  };

  const recalculateBothOrderTypes = (taxType, dineInPrice, takeawayPrice) => {
    const dineIn = calculateAmounts(dineInPrice, taxType);
    const takeaway = calculateAmounts(takeawayPrice, taxType);

    setValue("DineIn_Tax_Amount", dineIn.taxAmount, { shouldValidate: true });
    setValue("DineIn_Amount", dineIn.finalAmount, { shouldValidate: true });
    setValue("Takeaway_Tax_Amount", takeaway.taxAmount, { shouldValidate: true });
    setValue("Takeaway_Amount", takeaway.finalAmount, { shouldValidate: true });
  };

  const handlePriceChange = (fieldName, value) => {
    const cleanValue = cleanMoney(value);
    setValue(fieldName, cleanValue, {
      shouldValidate: true,
      shouldDirty: true,
    });

    const current = watch();
    const dineInPrice = fieldName === "DineIn_Item_Price"
      ? cleanValue
      : current.DineIn_Item_Price;
    const takeawayPrice = fieldName === "Takeaway_Item_Price"
      ? cleanValue
      : current.Takeaway_Item_Price;

    recalculateBothOrderTypes(current.Tax_Type, dineInPrice, takeawayPrice);
  };

  useEffect(() => {
    if (!foodItem) return;
    const initialTaxType = foodItem.Tax_Type ?? "None";
    const initialDineInPrice = foodItem.DineIn_Item_Price ?? "";
    const initialTakeawayPrice = foodItem.Takeaway_Item_Price ?? "";
    const initialDineInAmounts = calculateAmounts(initialDineInPrice, initialTaxType);
    const initialTakeawayAmounts = calculateAmounts(initialTakeawayPrice, initialTaxType);

    reset({
      Item_Name: foodItem.Item_Name ?? "",
      Item_Category: foodItem.Item_Category ?? "",
      Tax_Type: initialTaxType,
      DineIn_Item_Price: initialDineInPrice,
      DineIn_Tax_Amount: initialDineInAmounts.taxAmount,
      DineIn_Amount: initialDineInAmounts.finalAmount,
      Takeaway_Item_Price: initialTakeawayPrice,
      Takeaway_Tax_Amount: initialTakeawayAmounts.taxAmount,
      Takeaway_Amount: initialTakeawayAmounts.finalAmount,
      Item_Image: undefined,
    });
    setPreview(
      foodItem.Item_Image
        ? `http://192.168.1.45:4000/uploads/food-item/${foodItem.Item_Image}`
        : null
    );
  }, [foodItem, reset]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (categoryRef.current && !categoryRef.current.contains(event.target)) {
        setCategoryOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleAddCategory = async () => {
    const categoryName = newCategory.trim();
    if (!categoryName) return;
    try {
      const response = await addCategory({
        body: { Item_Category: categoryName },
      }).unwrap();
      if (response?.success) {
        setValue("Item_Category", categoryName, { shouldDirty: true });
        setCategorySearch(categoryName);
        dispatch(itemApi.util.invalidateTags(["Category"]));
        setShowModal(false);
        setNewCategory("");
        toast.success("Category added successfully");
      } else {
        toast.error(response?.message || "Unable to add category");
      }
    } catch (error) {
      toast.error(error?.data?.message || "Unable to add category");
    }
  };

  const handleEdit = async () => {
    const data = watch();
    if (!data.Item_Name?.trim()) {
      toast.error("Item Name is required");
      return;
    }
    if (!data.Item_Category?.trim()) {
      toast.error("Category is required");
      return;
    }

    const formData = new FormData();
    formData.append("Item_Name", data.Item_Name.trim());
    formData.append("Item_Category", data.Item_Category.trim());
    formData.append("Tax_Type", data.Tax_Type || "None");
    formData.append("DineIn_Item_Price", data.DineIn_Item_Price ?? "");
    formData.append("DineIn_Tax_Amount", data.DineIn_Tax_Amount ?? "0.00");
    formData.append("DineIn_Amount", data.DineIn_Amount ?? "0.00");
    formData.append("Takeaway_Item_Price", data.Takeaway_Item_Price ?? "");
    formData.append("Takeaway_Tax_Amount", data.Takeaway_Tax_Amount ?? "0.00");
    formData.append("Takeaway_Amount", data.Takeaway_Amount ?? "0.00");

    if (typeof File !== "undefined" && data.Item_Image instanceof File) {
      formData.append("Item_Image", data.Item_Image);
    }

    try {
      const response = await editFoodItem({
        Item_Id: foodItem.Item_Id,
        formData,
      }).unwrap();
      if (response?.success) {
        toast.success("Food Item updated successfully");
        dispatch(foodItemApi.util.invalidateTags(["Food-Item"]));
        onClose();
      } else {
        toast.error(response?.message || "Food Item update failed");
      }
    } catch (error) {
      console.error("Edit Error:", error);
      toast.error(error?.data?.message || "Failed to update food item");
    }
  };

  const renderPriceInput = (name, placeholder, editable = false) => (
    <input
      type="text"
      inputMode="decimal"
      className="form-control"
      style={{
        width: "100%",
        marginBottom: "0px",
        backgroundColor: editable ? "#fff" : "#f3f4f6",
        cursor: editable ? "text" : "not-allowed",
      }}
      value={watch(name) ?? ""}
      onChange={editable ? (e) => handlePriceChange(name, e.target.value) : undefined}
      placeholder={placeholder}
      readOnly={!editingFoodItem || !editable}
    />
  );

  return (
    <>
   <div
  style={{
    position: "fixed",
    
    inset: "4rem 0 0 0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.3)",
    backdropFilter: "blur(4px)",
    zIndex: 50,
    padding: "1rem",
    overflowY: "auto",
    boxSizing: "border-box",
  }}

      >
      <div
  className="bg-white w-full max-w-2xl rounded-lg shadow-lg p-8"
  style={{
    maxHeight: "calc(100vh - 6rem)",
    overflowY: "auto",
    overscrollBehavior: "contain",
  }}
>
          <div className="flex justify-between items-center mb-3" style={{ paddingBottom: "4px" }}>
            <h4 className="text-lg font-semibold text-gray-900">
              {editingFoodItem ? "Edit Food Item" : "View Food Item"}
            </h4>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
              style={{ backgroundColor: "transparent", height: "30px", width: "30px", fontSize: "20px" }}
            >
              ✕
            </button>
          </div>

          <div>
            {/* Top three columns - using the same Materialize/input-field structure */}
            <div className="row" style={{ marginBottom: "6px" }}>
              <div className="input-field col s12 m4" ref={categoryRef} style={{ position: "relative" }}>
                <span className="active">Category</span>
                <input
                  type="text"
                  className="form-control"
                  style={{ width: "100%", marginBottom: "0px" }}
                  value={watch("Item_Category") || ""}
                  onClick={() => editingFoodItem && setCategoryOpen(true)}
                  onChange={(e) => {
                    setValue("Item_Category", e.target.value, { shouldDirty: true });
                    setCategorySearch(e.target.value);
                    setCategoryOpen(true);
                  }}
                  onBlur={() => {
                    const typedValue = watch("Item_Category") || "";
                    const exists = categories?.some(
                      (cat) => cat.Item_Category?.toLowerCase() === typedValue.toLowerCase()
                    );
                    if (typedValue && !exists) setValue("Item_Category", "");
                  }}
                  placeholder="Category"
                  readOnly={!editingFoodItem}
                />
                {errors?.Item_Category && <p className="text-red-500 text-xs mt-1">{errors.Item_Category.message}</p>}

                {categoryOpen && editingFoodItem && (
                  <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                    <span
                      onClick={() => { setShowModal(true); setCategoryOpen(false); }}
                      className="block px-3 py-2 text-[#ff0000] font-medium hover:bg-gray-100 cursor-pointer"
                    >
                      + Add Category
                    </span>
                    {categories
                      ?.filter((cat) => cat.Item_Category?.toLowerCase().includes((categorySearch || "").toLowerCase()))
                      .map((cat) => (
                        <div
                          key={cat.Item_Category}
                          onClick={() => {
                            setValue("Item_Category", cat.Item_Category, { shouldDirty: true });
                            setCategorySearch(cat.Item_Category);
                            setCategoryOpen(false);
                          }}
                          className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                        >
                          {cat.Item_Category}
                        </div>
                      ))}
                    {categories?.filter((cat) => cat.Item_Category?.toLowerCase().includes((categorySearch || "").toLowerCase())).length === 0 && (
                      <p className="px-3 py-2 text-gray-500">No categories found</p>
                    )}
                  </div>
                )}
              </div>

              <div className="input-field col s12 m4">
                <span className="active">Item Name</span>
                <input
                  type="text"
                  className="form-control"
                  style={{ width: "100%", marginBottom: "0px" }}
                  {...register("Item_Name")}
                  placeholder="Item Name"
                  readOnly={!editingFoodItem}
                />
                {errors?.Item_Name && <p className="text-red-500 text-xs mt-1">{errors.Item_Name.message}</p>}
              </div>

              <div className="input-field col s12 m4">
                <span className="active">Item Image</span>
                <div className="d-flex align-items-center" style={{ gap: "12px" }}>
                  <div className="w-16 h-16 border rounded overflow-hidden flex items-center justify-center bg-gray-50">
                    {preview ? (
                      <img src={preview} alt="preview" className="object-cover w-full h-full" />
                    ) : (
                      <span className="text-gray-400 text-xs">No Image</span>
                    )}
                  </div>
                  {editingFoodItem && (
                    <input
                      type="file"
                      accept="image/*"
                      className="form-control"
                      style={{ maxWidth: "180px", marginBottom: "0px" }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setValue("Item_Image", file, { shouldValidate: true, shouldDirty: true });
                        setPreview(URL.createObjectURL(file));
                      }}
                    />
                  )}
                </div>
                {errors?.Item_Image && <p className="text-red-500 text-xs mt-1">{errors.Item_Image.message}</p>}
              </div>
            </div>

            {showModal && (
              <div style={{ position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.4)", backdropFilter: "blur(4px)", zIndex: 60 }}>
                <div className="bg-white p-6 rounded-lg shadow-lg w-96 relative">
                  <button type="button" onClick={() => setShowModal(false)} className="absolute top-2 right-2 text-gray-500" style={{ backgroundColor: "transparent" }}>✕</button>
                  <h4 className="text-lg font-semibold mb-4">Add New Category</h4>
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="form-control"
                    style={{ width: "100%", marginBottom: "16px" }}
                    placeholder="Enter category name"
                  />
                  <div className="flex justify-end gap-3">
                    <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded" style={{ backgroundColor: "lightgray" }}>Cancel</button>
                    <button type="button" onClick={handleAddCategory} className="px-4 py-2 rounded text-white" style={{ backgroundColor: "#ff0000" }}>Add</button>
                  </div>
                </div>
              </div>
            )}

            {/* Shared tax type */}
            <div className="row" style={{ marginBottom: "6px" }}>
              <div className="input-field col s12 m4">
                <span className="active">Tax Type</span>
                <Controller
                  control={control}
                  name="Tax_Type"
                  render={({ field }) => (
                    <select
                      {...field}
                      onChange={(e) => {
                        const nextTaxType = e.target.value;
                        field.onChange(nextTaxType);
                        const current = watch();
                        recalculateBothOrderTypes(
                          nextTaxType,
                          current.DineIn_Item_Price,
                          current.Takeaway_Item_Price
                        );
                      }}
                      className="form-select"
                      style={{ width: "100%", fontSize: "12px", marginBottom: "0px" }}
                      disabled={!editingFoodItem}
                    >
                      {TAX_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  )}
                />
              </div>
            </div>

            {/* Responsive order-type pricing: stacked on mobile, two columns on desktop */}
            <div className="row" style={{ marginTop: "4px", marginBottom: "4px" }}>
              <div className="col s12">
                <h6 style={{ fontWeight: 600, marginBottom: "8px" }}>Order Type Pricing</h6>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <section className="min-w-0 rounded-lg border border-gray-200 bg-white p-3">
                    <h6 className="font-semibold mb-3">Dine-In</h6>
                    <div className="mb-2 last:mb-0">
                      <label>Dine-In Price</label>
                      {renderPriceInput("DineIn_Item_Price", "Dine-In Price", true)}
                    </div>
                    <div className="mb-2 last:mb-0">
                      <label>Tax Amount</label>
                      {renderPriceInput("DineIn_Tax_Amount", "Tax Amount")}
                    </div>
                    <div className="mb-2 last:mb-0">
                      <label>Final Amount</label>
                      {renderPriceInput("DineIn_Amount", "Final Amount")}
                    </div>
                  </section>

                  <section className="min-w-0 rounded-lg border border-gray-200 bg-white p-3">
                    <h6 className="font-semibold mb-3">Takeaway</h6>
                    <div className="mb-2 last:mb-0">
                      <label>Takeaway Price</label>
                      {renderPriceInput("Takeaway_Item_Price", "Takeaway Price", true)}
                    </div>
                    <div className="mb-2 last:mb-0">
                      <label>Tax Amount</label>
                      {renderPriceInput("Takeaway_Tax_Amount", "Tax Amount")}
                    </div>
                    <div className="mb-2 last:mb-0">
                      <label>Final Amount</label>
                      {renderPriceInput("Takeaway_Amount", "Final Amount")}
                    </div>
                  </section>
                </div>
                
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-4" style={{ marginTop: "10px" }}>
            <button type="button" onClick={onClose} className="text-white font-bold py-2 px-4 rounded" style={{ backgroundColor: "black" }}>
              Cancel
            </button>
            {editingFoodItem && (
              <button
                type="button"
                disabled={isAddingFoodItem}
                onClick={handleEdit}
                className="text-white font-bold py-2 px-4 rounded"
                style={{ backgroundColor: "#ff0000", opacity: isAddingFoodItem ? 0.6 : 1 }}
              >
                {isAddingFoodItem ? "Saving..." : "Save"}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
