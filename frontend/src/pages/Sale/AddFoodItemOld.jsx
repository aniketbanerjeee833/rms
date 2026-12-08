import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { itemApi, useAddCategoryMutation, useGetAllCategoriesQuery } from "../../redux/api/itemApi";
import { useRef } from "react";
import { useEffect } from "react";

import { toast } from "react-toastify";

import { useDispatch } from "react-redux";




import { foodFormSchema } from "../../schema/foodFormSchema";
import { useAddFoodItemMutation } from "../../redux/api/foodItemApi";


export default function AddFoodItem() {

    const dispatch = useDispatch();
    const TAX_RATES = {
        "GST0": 0,
        "GST0.25": 0.25,
        "GST3": 3,
        "GST5": 5,
        "GST12": 12,
        "GST18": 18,
        "GST28": 28,
        "GST40": 40,

        "IGST0": 0,
        "IGST0.25": 0.25,
        "IGST3": 3,
        "IGST5": 5,
        "IGST12": 12,
        "IGST18": 18,
        "IGST28": 28,
        "IGST40": 40,
    };

    const categoryRefs = useRef([]); // store refs for category dropdowns
    const itemRefs = useRef([]);     // store refs for item dropdowns


    const navigate = useNavigate();
    // const { data: parties } = useGetAllPartiesQuery();
    //const { data: items } = useGetAllNewItemsQuery();
    //console.log(items, "items");
    const { data: categories } = useGetAllCategoriesQuery()
    //const [open, setOpen] = useState(false);
    //const[categoryOpen,setCategoryOpen] = useState(false);
    const [showModal, setShowModal] = useState(false);
    //const[selected,setSelected] = useState([]);
    //const [partySearch, setPartySearch] = useState("");
    const [newCategory, setNewCategory] = useState("");
    //const [generateImageFromText] = useGenerateImageFromTextMutation();

    //const dropdownRef=useRef(null);
    //const[search,setSearch] = useState("");
    //const [showPartyModal, setShowPartyModal] = useState(false);
    // const[showGSTIN,setShowGSTIN]=useState("");
    // const[chequeNumber,setChequeNumber]=useState(false);
    // const[neftNumber,setNeftNumber]=useState(false);
    // const [paymentType, setPaymentType] = useState("")
    const [addCategory] = useAddCategoryMutation();
    //const { data: latestInvoiceNumber } = useGetLatestNewSaleInvoiceNumberQuery();
    // const [showGSTIN, setShowGSTIN] = useState("");
    //console.log(latestInvoiceNumber, "latestInvoiceNumber");
    const [addFoodItem, { isLoading: isAddingFoodItem }] = useAddFoodItemMutation();
    // const itemUnits = {

    //     "pcs": "Pcs",
    //     "plates": "Plates",
    //     "btl": "Bottle",

    // }

    const handleAddCategory = async () => {

        if (newCategory.trim() === "") {
            return
        }
        else if (newCategory.trim() !== "") {
            try {
                // ✅ Call backend
                const res = await addCategory({
                    body: { Item_Category: newCategory.trim() },
                });

                // Some RTK Query wrappers put the response under `.data`
                const data = res?.data || res;
                console.log("Add Category Response:", data);
                if (data?.success) {
                    const addedCat = newCategory.trim();

                    // ✅ Auto-select the new category (single value)
                    // setSelected(addedCat);
                    setValue("Item_Category", addedCat); // directly set single category

                    // ✅ Refresh cache
                    dispatch(itemApi.util.invalidateTags(["Category"]));

                    // ✅ Reset modal & input
                    setShowModal(false);
                    setNewCategory("");
                    // setOpen(true);
                } else {
                    console.warn("⚠️ Category not added. Response:", data);
                }
            } catch (err) {
                console.error("❌ Error adding category:", err);
            }
        }
    };

    const [rows, setRows] = useState([
        {
            CategoryOpen: false, categorySearch: "", preview: null, isGeneratingImage: false
        }
    ]);
    // const [addNewSale, { isLoading: isAddingSale }] = useAddNewSaleMutation();
    // const[addPurchase,{isLoading:isAddingPurchase}]=useAddPurchaseMutation();
    // helper to update a field in a specific row
    const handleRowChange = (index, field, value) => {
        setRows((prev) => {
            const updated = [...prev];
            updated[index] = {
                ...updated[index],
                [field]: value,
            };
            return updated;
        });
    };
    useEffect(() => {
        const handleClickOutside = (event) => {
            setRows((prev) =>
                prev.map((row, idx) => {
                    const catRef = categoryRefs.current[idx];
                    const itemRef = itemRefs.current[idx];

                    const clickedInsideCategory =
                        catRef && catRef.contains(event.target);
                    const clickedInsideItem =
                        itemRef && itemRef.contains(event.target);

                    // if clicked outside both → close
                    if (!clickedInsideCategory && !clickedInsideItem) {
                        return { ...row, CategoryOpen: false, itemOpen: false };
                    }

                    return row;
                })
            );
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);



    const {
        register,
        control,
        handleSubmit,
        setValue,
        watch,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(foodFormSchema),
        defaultValues: {
            items: [
                {
                    Item_Name: "",
                    Item_Image: "",
                    Item_Category: "",
                    DineIn_Item_Price: "",
                    Takeaway_Item_Price: "",
                    // Item_Quantity: "1",
                    Tax_Type: "None",
                    Tax_Amount: "0.00",
                    Amount: "0.00",
                },
            ],
        },
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: "items",
    });



    const handleAddRow = () => {
        setRows((prev) => [
            ...prev.map((row) => ({
                ...row,
                CategoryOpen: false,

                //   itemOpen: false
            })),
            {
                //   itemSearch: "",
                //   itemOpen: false,
                CategoryOpen: false,
                categorySearch: "",

            },
        ]);

        append({
            Item_Name: "",
            Item_Image: "",
            Item_Category: "",
            DineIn_Item_Price: "",
            Takeaway_Item_Price: "",
            Tax_Type: "None",
            Tax_Amount: "0.00",
            Amount: "0.00",
            // Item_Price: "",
            // Item_Quantity: "1",
        });
    };


    const handleDeleteRow = (i) => {
        setRows((prev) => prev.filter((_, idx) => idx !== i)); // remove UI state
        remove(i); // remove from form
    };

    //const itemsValues = watch("items");   // watch all item rows
    //const totalPaid = watch("Total_Paid"); // watch Total_Paid
    //const num = (v) => (v === undefined || v === null || v === "" ? 0 : Number(v));

    // const calculateRowAmount = (row, index, itemsValues) => {
    //     const price = num(row.Item_Price);
    //     const qty = Math.max(1, num(row.Item_Quantity)); // default 1
    //     const subtotal = price * qty;

    //     // discount
    //     // let disc = num(row.Discount_On_Sale_Price);
    //     // if ((row.Discount_Type_On_Sale_Price || "Percentage") === "Percentage") {
    //     //     disc = (subtotal * disc) / 100;
    //     // }
    //     // const afterDiscount = Math.max(0, subtotal - disc);

    //     // tax
    //     const taxPercent = TAX_RATES[row.Tax_Type] ?? 0;
    //     const taxAmount = (subtotal * taxPercent) / 100;

    //     const finalAmount = subtotal + taxAmount;

    //     // ✅ Recalculate total with current row updated
    //     //let totalAmount = 0;
    //     // itemsValues?.forEach((r, i) => {
    //     //     if (i === index) {
    //     //         // use updated values for current row
    //     //         //totalAmount += parseFloat(finalAmount || 0);
    //     //     } else {
    //     //         //totalAmount += parseFloat(r.Amount || 0);
    //     //     }
    //     // });

    //     return {
    //         ...row,
    //         Item_Quantity: String(qty),
    //         Tax_Amount: taxAmount.toFixed(2),
    //         Amount: finalAmount.toFixed(2),
    //         //Total_Amount: totalAmount.toFixed(2), // ✅ correct grand total

    //     };
    // };





    const itemsValues = watch("items"); // watch all rows
    const formValues = watch();

    const handleSelect = (rowIndex, categoryName) => {
        setRows((prev) => {
            const updated = [...prev];
            updated[rowIndex] = {
                ...updated[rowIndex],
                Item_Category: categoryName,
                CategoryOpen: false,
                isExistingItem: false,   // user-typed, so still editable
            };
            return updated;
        });

        setValue(`items.${rowIndex}.Item_Category`, categoryName, { shouldValidate: true });
    };







    const onSubmit = async (data) => {
        console.log("Form Data (from RHF):", data);

        if (!data.items || data.items.length === 0) {
            toast.error("Please add at least one item before saving.");
            return;
        }

        // Remove empty rows
        const cleanedItems = data.items.filter(
            (it) => it.Item_Name && it.Item_Name.trim() !== ""
        );

        if (cleanedItems.length === 0) {
            toast.error("Please add at least one valid item with a name.");
            return;
        }

        // Check duplicate names
        const seen = new Set();
        for (const item of cleanedItems) {
            const name = item.Item_Name.trim().toLowerCase();
            if (seen.has(name)) {
                toast.error(`Duplicate item: ${item.Item_Name}`);
                return;
            }
            seen.add(name);
        }

        // Ensure tax fields exist (auto values)
        const itemsSafe = cleanedItems.map((item) => ({
            ...item,
            Tax_Type: item.Tax_Type || "None",
            Tax_Amount: item.Tax_Amount || "0.00",
            Amount: item.Amount || "0.00",
        }));

        // ------------------------------
        // 🚀 Build FormData for multer
        // ------------------------------
        const formData = new FormData();

        // Add JSON items
        formData.append("items", JSON.stringify({ items: itemsSafe }));

        //Add images (skip only if empty)
        //     itemsSafe.forEach((item) => {
        //     const file = item.Item_Image?.[0]; // FileList → File

        //     if (file instanceof File) {
        //         formData.append("images", file);
        //     }
        // });
        itemsSafe.forEach((item) => {
            if (item.Item_Image instanceof File) {
                formData.append("images", item.Item_Image);
            }
        });
        console.log("📦 Final FormData Prepared", formData);

        try {
            const res = await addFoodItem(formData).unwrap();

            if (!res?.success) {
                toast.error(res.message || "Failed to add Food Items");
                return;
            }

            toast.success("Food Items added successfully!");
            navigate("/new/all-new-food-items");

        } catch (error) {
            console.error("Submission Error:", error);
            toast.error(error?.data?.message || "Failed to add food items");
        }
    };
    //const [activeRow, setActiveRow] = useState(null);
    // const base64ToFile = (base64, filename) => {
    //   const arr = base64.split(",");
    //   const mime = arr[0].match(/:(.*?);/)[1]; // image/png
    //   const bstr = atob(arr[1]);
    //   let n = bstr.length;
    //   const u8arr = new Uint8Array(n);

    //   while (n--) {
    //     u8arr[n] = bstr.charCodeAt(n);
    //   }

    //   return new File([u8arr], filename, { type: mime });
    // };

    //const debounceRef = useRef(null);
    console.log("Items Values Changed:", itemsValues);
    //  useEffect(() => {
    //   itemsValues.forEach((item, index) => {
    //     if (!item?.Item_Name) return;

    //     // clear previous timer
    //     if (debounceRef.current) {
    //       clearTimeout(debounceRef.current);
    //     }

    //     debounceRef.current = setTimeout(async () => {
    //       try {
    //         // 🔥 Call your API
    //         const res = await generateImageFromText(item.Item_Name).unwrap();

    //         // set image in form
    //         // setValue(`items.${index}.Item_Image`, res.image, {
    //         //   shouldValidate: true,
    //         // });
    //         const file = base64ToFile(
    //   res.image,
    //   `${item.Item_Name.replace(/\s+/g, "_")}.png`
    // );

    // setValue(`items.${index}.Item_Image`, file, {
    //   shouldValidate: true,
    // });


    //         // set preview
    //         setRows((prev) => {
    //           const updated = [...prev];
    //           updated[index] = {
    //             ...updated[index],
    //             preview: res.image,
    //           };
    //           return updated;
    //         });

    //       } catch (err) {
    //         console.error("Image generation failed", err);
    //       }
    //     }, 1000); // ⏱️ 2 seconds delay
    //   });

    //   return () => clearTimeout(debounceRef.current);
    // }, [itemsValues]);
    // useEffect(() => {
    //   if (activeRow === null) return;

    //   const item = itemsValues[activeRow];
    //   if (!item?.Item_Name?.trim()) return;

    //   // ✅ prevent regenerating if already exists
    //   if (item.Item_Image) return;

    //   // clear previous debounce
    //   if (debounceRef.current) {
    //     clearTimeout(debounceRef.current);
    //   }

    //   debounceRef.current = setTimeout(async () => {
    //     try {
    //       // 🔥 Backend call
    //       const res = await generateImageFromText(item.Item_Name).unwrap();

    //       // convert base64 → File
    //       const file = base64ToFile(
    //         res.image,
    //         `${item.Item_Name.replace(/\s+/g, "_")}.png`
    //       );

    //       setValue(`items.${activeRow}.Item_Image`, file, {
    //         shouldValidate: true,
    //       });

    //       // preview
    //       setRows((prev) => {
    //         const updated = [...prev];
    //         updated[activeRow] = {
    //           ...updated[activeRow],
    //           preview: res.image,
    //         };
    //         return updated;
    //       });

    //     } catch (err) {
    //       console.error("Image generation failed", err);
    //     }
    //   }, 1000);

    //   return () => clearTimeout(debounceRef.current);
    // }, [itemsValues, activeRow]);
    // const base64ToFile = (base64, filename) => {
    //     const arr = base64.split(",");
    //     const mime = arr[0].match(/:(.*?);/)[1];
    //     const bstr = atob(arr[1]);
    //     let n = bstr.length;
    //     const u8arr = new Uint8Array(n);
    //     while (n--) u8arr[n] = bstr.charCodeAt(n);
    //     return new File([u8arr], filename, { type: mime });
    // };
    // const debounceRefs = useRef([]);
    console.log("Items Values Changed:", itemsValues);
    // useEffect(() => {
    //     itemsValues.forEach((item, index) => {
    //         const name = item?.Item_Name?.trim();

    //         // Skip rows with no name or already have a manually uploaded image
    //         if (!name) return;

    //         // If user already uploaded a real File, skip generation
    //         if (item.Item_Image instanceof File) return;

    //         // Clear previous timer for this row
    //         if (debounceRefs.current[index]) {
    //             clearTimeout(debounceRefs.current[index]);
    //         }

    //         // Set new timer
    //         debounceRefs.current[index] = setTimeout(async () => {
    //             // Mark row as generating
    //             setRows((prev) => {
    //                 const updated = [...prev];
    //                 if (updated[index]) updated[index] = { ...updated[index], isGeneratingImage: true };
    //                 return updated;
    //             });

    //             try {
    //                 const res = await generateImageFromText(name).unwrap();

    //                 if (!res?.image) throw new Error("No image returned");

    //                 // Convert base64 → File so multer can handle it on submit
    //                 const file = base64ToFile(
    //                     res.image,
    //                     `${name.replace(/\s+/g, "_")}.png`
    //                 );

    //                 setValue(`items.${index}.Item_Image`, file, { shouldValidate: true });

    //                 // Update preview
    //                 setRows((prev) => {
    //                     const updated = [...prev];
    //                     if (updated[index]) {
    //                         updated[index] = {
    //                             ...updated[index],
    //                             preview: res.image,
    //                             isGeneratingImage: false,
    //                         };
    //                     }
    //                     return updated;
    //                 });

    //             } catch (err) {
    //                 console.error(`❌ Image generation failed for row ${index}:`, err.message);
    //                 setRows((prev) => {
    //                     const updated = [...prev];
    //                     if (updated[index]) updated[index] = { ...updated[index], isGeneratingImage: false };
    //                     return updated;
    //                 });
    //             }
    //         }, 2500); // ⏱ 2.5 seconds after user stops typing
    //     });

    //     // Cleanup on unmount
    //     return () => {
    //         debounceRefs.current.forEach((t) => clearTimeout(t));
    //     };
    //     // eslint-disable-next-line react-hooks/exhaustive-deps
    // }, [itemsValues.map((r) => r.Item_Name).join("|")]);

    console.log("Current form values:", formValues);
    console.log("Form errors:", errors);



    return (
        <>


            {/* <div className="sb2-2-2">
                <ul>
                    <li>
                        {/* <NavLink to="/">
                                <i className="fa fa-home mr-2" aria-hidden="true"></i>
                                Dashboard
                            </NavLink> 
                        <NavLink style={{ display: "flex", flexDirection: "row" }}
                            to="/home"

                        >
                            <LayoutDashboard size={20} style={{ marginRight: '8px' }} />
                        
                            Dashboard
                        </NavLink>
                    </li>

                </ul>
            </div> */}

            {/* Main Content */}
            {/* <div className="sb2-2-3" >
                <div className="row" style={{ margin: "0px" }}>
                    <div className="col-md-12">
                         <div style={{ padding: "20px" }} */}
            {/* // <div className="sb2-2-3" >
            //     <div className="row" style={{ margin: "0px" }}>
            //         <div className="col-md-12">
            //             <div style={{ padding: "20px" }}

            //                > */}
            <div
                //style={{  }} 
                className="flex flex-col bg-white p-6 ">
                <div style={{ marginTop: "20px" }}
                    className="inn-title w-full px-2 py-3">

                    <div className="flex flex-col 
                                sm:flex-row justify-between items-start 
                                sm:items-center w-full  mt-10  sm:mt-0">

                        {/* LEFT HEADER */}
                        <div className="w-full sm:w-auto">
                            <h4 className="text-xl sm:text-2xl font-bold mb-1 mt-4 sm:mb-0 sm:-mt-0 ">Add Food Item</h4>
                            {/* <p className="text-gray-500 mb-2 sm:mb-4">
        Add new sale details
      </p> */}
                        </div>

                        {/* RIGHT BUTTON SECTION */}
                        <div className="
      w-full sm:w-auto 
      flex flex-wrap sm:flex-nowrap 
      justify-start sm:justify-end 
      gap-3
    ">
                            <button
                                type="button"
                                onClick={() => navigate("/new/all-new-food-items")}
                                className="text-white font-bold py-2 px-4 rounded"
                                style={{ backgroundColor: "black" }}
                            >
                                Back
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate("/new/all-new-food-items")}
                                className="text-white py-2 px-4 rounded"
                                style={{ backgroundColor: "#ff0000" }}
                            >
                                All Food Items
                            </button>
                        </div>

                    </div>
                </div>
                <div
                    style={{ padding: "0", backgroundColor: "#f1f1f19d" }}
                    className="flex min-w-[500px] overflow-x-auto">
                    <form
                        onSubmit={handleSubmit(onSubmit)}>







                        <div className="table-responsive table-desi">
                            <table className="table table-hover">
                                <thead>
                                    <tr>

                                        <th>Sl.No</th>
                                        <th>Category</th>
                                        <th>Name</th>
                                        <th>Image</th>
                                        {/* <th>Qty</th> */}
                                        {/* <th>Unit</th> */}
                                        <th>Price/Unit</th>
                                        {/* <th>Discount</th> */}
                                        <th>Tax</th>
                                        <th>Tax Amount</th>
                                        <th>Amount</th>
                                    </tr>
                                </thead>
                                <tbody style={{ maxHeight: "10rem", overflowY: "scroll" }}>
                                    {fields.map((field, i) => (
                                        <tr key={field.id}>
                                            {/* Action + Serial Number */}
                                            <td style={{ padding: "0px", textAlign: "center", verticalAlign: "middle" }}>
                                                <div
                                                    className="flex align-center justify-center text-center gap-2"
                                                    style={{ whiteSpace: "nowrap" }}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteRow(i)}
                                                        style={{
                                                            background: "transparent",
                                                            border: "none",
                                                            color: "red",
                                                            cursor: "pointer",
                                                        }}
                                                    >
                                                        🗑
                                                    </button>
                                                    <span>{i + 1}</span>
                                                </div>
                                            </td>

                                            <td
                                                style={{ padding: "0px", width: "20%", position: "relative" }}>

                                                <div ref={(el) => (categoryRefs.current[i] = el)}>


                                                    <input
                                                        type="text"
                                                        value={rows[i]?.categorySearch || watch(`items.${i}.Item_Category`) || ""}
                                                        style={{ marginBottom: "0px" }}
                                                        onClick={() => {
                                                            if (!rows[i]?.isExistingItem) {
                                                                setRows((prev) =>
                                                                    prev.map((row, idx) => ({
                                                                        ...row,
                                                                        CategoryOpen: idx === i ? !row.CategoryOpen : false,
                                                                    }))
                                                                );
                                                            }
                                                        }}
                                                        onChange={(e) => {
                                                            const value = e.target.value;
                                                            handleRowChange(i, "categorySearch", value);
                                                            setValue(`items.${i}.Item_Category`, value);

                                                            // ✅ If user clears or types new item → unlock
                                                            if (!rows[i]?.isExistingItem) {
                                                                handleRowChange(i, "isExistingItem", false);
                                                            }
                                                        }}
                                                        onBlur={() => {
                                                            const typedValue = rows[i]?.categorySearch || "";
                                                            const exists = categories?.some(
                                                                (cat) =>
                                                                    cat.Item_Category.toLowerCase() === typedValue.toLowerCase()
                                                            );

                                                            if (!exists) {
                                                                // reset if category doesn't exist
                                                                handleRowChange(i, "categorySearch", "");
                                                                setValue(`items.${i}.Item_Category`, "");
                                                            }
                                                        }}
                                                        placeholder="Category"
                                                        className="w-full outline-none border-b-2 text-gray-900"
                                                        readOnly={rows[i]?.isExistingItem} // 🔒 lock if item exists
                                                    />
                                                    {errors?.items?.[i]?.Item_Category && (
                                                        <p className="text-red-500 text-xs mt-1">
                                                            {errors.items[i].Item_Category.message}
                                                        </p>
                                                    )}



                                                    {/* Dropdown List */}
                                                    {rows[i]?.CategoryOpen && !rows[i]?.isExistingItem && (
                                                        <div
                                                            className="
                                                                    absolute z-20 
                                                                    mt-1 w-full bg-white border 
                                                                    border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                                                            {/* Add Category Option */}
                                                            <span
                                                                onClick={() => {
                                                                    setShowModal(true);
                                                                    handleRowChange(i, "CategoryOpen", false);
                                                                }}
                                                                className="block px-3 py-2 text-[#ff0000] font-medium hover:bg-gray-100 cursor-pointer"
                                                            >
                                                                + Add Category
                                                            </span>

                                                            {categories
                                                                ?.filter((cat) =>
                                                                    cat.Item_Category.toLowerCase().includes(
                                                                        (rows[i]?.categorySearch || "").toLowerCase()
                                                                    )
                                                                )
                                                                .map((cat, idx) => (
                                                                    <div
                                                                        key={idx}
                                                                        onClick={() => {
                                                                            handleSelect(i, cat.Item_Category);
                                                                            handleRowChange(i, "categorySearch", cat.Item_Category);
                                                                        }}
                                                                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                                                                    >
                                                                        {cat.Item_Category}
                                                                    </div>
                                                                ))}

                                                            {categories?.filter((cat) =>
                                                                cat.Item_Category.toLowerCase().includes(
                                                                    (rows[i]?.categorySearch || "").toLowerCase()
                                                                )
                                                            ).length === 0 && (
                                                                    <p className="px-3 py-2 text-gray-500">No categories found</p>
                                                                )}
                                                        </div>
                                                    )}
                                                </div>
                                                {/* Hidden input for react-hook-form */}
                                                {/* <input type="hidden" {...register("Item_Category")} value={selected || ""} /> */}

                                                {/* Modal */}
                                                {showModal && (
                                                    // <div className="fixed inset-0 flex items-center justify-center 
                                                    //               bg-black bg-opacity-40 backdrop-blur-sm z-30">
                                                    <div
                                                        style={{
                                                            position: "fixed",
                                                            inset: 0,
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "center",
                                                            backgroundColor: "rgba(0,0,0,0.4)", // ✅ transparent dark
                                                            backdropFilter: "blur(4px)",        // ✅ hazy blur
                                                            zIndex: 30
                                                        }}>
                                                        {/* // <div className="fixed inset-0 flex items-center justify-center bg-gray-800  z-30"> */}
                                                        <div className="bg-white p-6 rounded-lg shadow-lg w-96 relative">
                                                            {/* Close Button (top-right) */}
                                                            <button
                                                                type="button"
                                                                style={{ backgroundColor: "transparent" }}
                                                                onClick={() => setShowModal(false)}
                                                                className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
                                                            >
                                                                ✕
                                                            </button>

                                                            <h4 className="text-lg font-semibold mb-4">Add New Category</h4>
                                                            <input
                                                                type="text"
                                                                value={newCategory}
                                                                onChange={(e) => setNewCategory(e.target.value)}
                                                                className="w-full border border-gray-300 rounded-md p-2 mb-4 focus:outline-none focus:ring-2 focus:ring-[#ff0000]"
                                                                placeholder="Enter category name"
                                                            />
                                                            <div className="flex justify-end gap-3">
                                                                <button
                                                                    type="button"
                                                                    style={{ backgroundColor: "lightgray" }}
                                                                    onClick={() => setShowModal(false)}
                                                                    className="px-4 py-2 rounded-md bg-gray-200 hover:bg-gray-300 text-gray-700"
                                                                >
                                                                    Cancel
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={handleAddCategory}
                                                                    style={{ backgroundColor: "#ff0000" }}
                                                                    className="px-4 py-2 rounded-md bg-[#ff0000] text-white hover:bg-[#5c52d4]"
                                                                >
                                                                    Add
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </td>

                                            {/* Item Dropdown */}
                                            <td
                                                style={{ padding: "0px", width: "20%", position: "relative" }}
                                            >
                                                <div ref={(el) => (itemRefs.current[i] = el)}> {/* ✅ attach ref */}
                                                    <input
                                                        type="text"

                                                        {...register(`items.${i}.Item_Name`)}
                                                        // onChange={(e) => {
                                                        //     const typedValue = e.target.value;
                                                        //     // handleRowChange(i, "itemSearch", typedValue);
                                                        //     handleRowChange(i, "CategoryOpen", false);

                                                        //     // setValue(`items.${i}.Item_Name`, typedValue);
                                                        //     // handleRowChange(i, "isHSNLocked", false);
                                                        //     // handleRowChange(i, "isExistingItem", false);
                                                        //     // handleRowChange(i, "isUnitLocked", false);
                                                        //     // ✅ If typed value doesn’t match any existing item → unlock category
                                                        //     // const exists = items?.items?.some(
                                                        //     //     (it) => it.Item_Name.trim().toLowerCase() === typedValue.toLowerCase()
                                                        //     // );
                                                        //     // handleRowChange(i, "isExistingItem", exists); 
                                                        // }}

                                                        placeholder="Item Name"
                                                        className="w-full outline-none border-b-2 text-gray-900"
                                                    />
                                                    {/* RHF error */}
                                                    {errors?.items?.[i]?.Item_Name && (
                                                        <p className="text-red-500 text-xs mt-1">
                                                            {errors?.items?.[i]?.Item_Name?.message}
                                                        </p>
                                                    )}



                                                </div>
                                            </td>

                                            {/*Item_Image */}
                                            {/* <td style={{ padding: "0px", width: "15%" }}>
                                                <div className="flex items-center gap-2">
                                                    {/* Preview Box 
                                                    <div className="w-20 h-20 border rounded overflow-hidden flex items-center justify-center bg-gray-50">
                                                        {rows[i]?.preview ? (
                                                            <img
                                                                src={rows[i].preview}
                                                                alt="preview"
                                                                className="object-cover w-full h-full"
                                                            />
                                                        ) : (
                                                            <span className="text-gray-400 text-xs">No Image</span>
                                                        )}
                                                    </div>

                                                    
                                                    <div className="w-28">
                                                        <input style={{ color: "grey" }}
                                                            type="file"
                                                            accept="image/*"

                                                            onChange={(e) => {
                                                                const file = e.target.files[0];
                                                                if (file) {
                                                                    setValue(`items.${i}.Item_Image`, file || null, {
                                                                        shouldValidate: true,
                                                                    });

                                                                    // preview
                                                                    setRows((prev) => {
                                                                        const updated = [...prev];
                                                                        updated[i] = {
                                                                            ...updated[i],
                                                                            preview: URL.createObjectURL(file),
                                                                        };
                                                                        return updated;
                                                                    });
                                                                }
                                                            }}
                                                            className="w-full text-sm"
                                                        />
                                                    </div>


                                                </div>

                                                {/* Error 
                                                {errors?.items?.[i]?.Item_Image && (
                                                    <p className="text-red-500 text-xs mt-1">
                                                        {errors.items[i].Item_Image.message}
                                                    </p>
                                                )}
                                            </td> */}
                                                <td style={{ padding: "0px", width: "15%" }}>
                                                <div className="flex items-center gap-2">
                                                    {/* Preview Box */}
                                                    <div className="w-20
                                                     h-20 border rounded overflow-hidden
                                                      flex items-center justify-center bg-gray-50 relative">
                                                        {rows[i]?.isGeneratingImage && (
                                                            <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-10">
                                                                <div className="w-5 h-5 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                                                            </div>
                                                        )}
                                                        {rows[i]?.preview ? (
                                                            <img
                                                                src={rows[i].preview}
                                                                alt="preview"
                                                                className="object-cover w-full h-full"
                                                            />
                                                        ) : (
                                                            <span className="text-gray-400 text-xs">
                                                                {rows[i]?.isGeneratingImage ? "Generating..." : "No Image"}
                                                            </span>
                                                            // <span className="text-gray-400 text-xs">No Image</span>
                                                        )}
                                                    </div>

                                                    {/* File Input */}
                                                    <div className="w-28">
                                                        <input style={{ color: "grey" }}
                                                            type="file"
                                                            accept="image/*"

                                                            onChange={(e) => {
                                                                const file = e.target.files[0];
                                                                if (file) {
                                                                    setValue(`items.${i}.Item_Image`, file || null, {
                                                                        shouldValidate: true,
                                                                    });

                                                                    // preview
                                                                    setRows((prev) => {
                                                                        const updated = [...prev];
                                                                        updated[i] = {
                                                                            ...updated[i],
                                                                            preview: URL.createObjectURL(file),
                                                                        };
                                                                        return updated;
                                                                    });
                                                                }
                                                            }}
                                                            className="w-full text-sm"
                                                        />
                                                    </div>


                                                </div>

                                                {/* Error */}
                                                {errors?.items?.[i]?.Item_Image && (
                                                    <p className="text-red-500 text-xs mt-1">
                                                        {errors.items[i].Item_Image.message}
                                                    </p>
                                                )}
                                            </td>


                                            {/* <td style={{ padding: "0px",width:"5%" }}>
                                                            <input
                                                                type="text"
                                                                className="form-control"
                                                                style={{ width: "100%" }}
                                                                value={watch(`items.${i}.Item_Quantity`)?.toString() || ""}
                                                                {...register(`items.${i}.Item_Quantity`)}
                                                                onChange={(e) => {
                                                                    let value = e.target.value.replace(/[^0-9]/g, "");
                                                                  

                                                                   // if (!itemsValues[i]?.Item_Name?.trim()) return;

                                                                    // ✅ Clamp value
                                                                    // let num = parseInt(value, 10);

                                                                    // if (isNaN(num) || num < 0) {
                                                                    //     num = 0; // reset to 0
                                                                    // }
                                                                   if (value === "") {
                                                     setValue(`items.${i}.Item_Quantity`, "", { shouldValidate: true });
                                                                                return;
                                                                                                }

                                                                    // ✅ Update only via RHF
                                                                    setValue(`items.${i}.Item_Quantity`, value, { shouldValidate: true });

                                                                    // ✅ Recalculate row + totals
                                                                    

                                                                    
                                                                }}
                                                                placeholder="Qty"
                                                            />
                                                            {errors?.items?.[i]?.Item_Quantity && (
                                                                <p className="text-red-500 text-xs mt-1">
                                                                    {errors.items[i].Item_Quantity.message}
                                                                </p>
                                                            )}
                                                        </td> */}

                                            {/* Unit */}
                                            {/* <td style={{ padding: "0px",width:"10%" }}>
                                                            <Controller
                                                                control={control}
                                                                name={`items.${i}.Item_Unit`}
                                                                render={({ field }) => (
                                                                    <select
                                                                        {...field}
                                                                        className="form-select "
                                                                        style={{ width: "100%", fontSize: "12px", marginLeft: "0px" }}
                                                                        disabled={rows[i]?.isUnitLocked} // ✅ lock only if item is from dropdown
                                                                        onChange={(e) => {
                                                                            const value = e.target.value;
                                                                             field.onChange(value);   
                                                                            handleRowChange(i, "Item_Unit", value);
                                                                            setValue(`items.${i}.Item_Unit`, value);
                                                                        }}
                                                                    >
                                                                        <option value="">Select</option>
                                                                        {Object.entries(itemUnits).map(([key, value]) => (
                                                                            <option key={key} value={key}>
                                                                                {`${value} (${key})`}
                                                                            </option>
                                                                        ))}
                                                                    </select>
                                                                )}
                                                            />
                                                            {errors?.items?.[i]?.Item_Unit && (
                                                                <p className="text-red-500 text-xs mt-1">
                                                                    {errors.items[i].Item_Unit.message}
                                                                </p>
                                                            )}
                                                        </td> */}

                                            {/*  Price */}
                                            <td
                                                style={{ padding: "0px", width: "25%" }}>
                                                {/* <div className="d-flex align-items-center">
                                                                <input
                                                                    type="text"
                                                                    className="form-control"
                                                                    style={{ width: "100%", marginBottom: "0px" }}
                                                                    {...register(`items.${i}.Item_Price`)}
                                                                    onChange={(e) => {
                                                                        let val = e.target.value;

                                                                        
                                                                        val = val.replace(/[^0-9.]/g, "");

                                                                        
                                                                        const parts = val.split(".");
                                                                        if (parts.length > 2) {
                                                                            val = parts[0] + "." + parts.slice(1).join(""); // collapse extra dots
                                                                        }

                                                                        // ✅ limit to 2 decimal places
                                                                        if (val.includes(".")) {
                                                                            const [int, dec] = val.split(".");
                                                                            val = int + "." + dec.slice(0, 2);
                                                                        }

                                                                        e.target.value = val;

                                                                        if (!itemsValues[i]?.Item_Name || itemsValues[i]?.Item_Name.trim() === "") {
                                                                            return;
                                                                        }

                                                                        const { Tax_Amount, Amount,Total_Amount } = calculateRowAmount({
                                                                          ...itemsValues[i],
                                                                          Item_Price: val,
                                                                        });
                                                                       
                                                                            setValue(`items.${i}.Tax_Amount`, Tax_Amount);
                                                                            setValue(`items.${i}.Amount`, Amount);
                                                                            

                                                                        
                                                                    }}

                                                                    placeholder="Price"
                                                                />

                                                            </div> */}
                                                <div
                                                    className="flex gap-2">
                                                    <div className="input-field col s6">
                                                        <span className="active">
                                                            Dine In Price


                                                        </span>
                                                        <div className="d-flex align-items-center">
                                                            <input
                                                                type="text"
                                                                className="form-control"
                                                                style={{ width: "100%", marginBottom: "0px" }}
                                                                {...register(`items.${i}.DineIn_Item_Price`)}
                                                                onChange={(e) => {
                                                                    let val = e.target.value.replace(/[^0-9.]/g, "");

                                                                    const parts = val.split(".");
                                                                    if (parts.length > 2) val = parts[0] + "." + parts.slice(1).join("");
                                                                    if (val.includes(".")) {
                                                                        const [int, dec] = val.split(".");
                                                                        val = int + "." + dec.slice(0, 2);
                                                                    }

                                                                    e.target.value = val;

                                                                    setValue(`items.${i}.DineIn_Item_Price`, val, {
                                                                        shouldValidate: true,
                                                                        shouldDirty: true,
                                                                    });

                                                                }}

                                                                placeholder="Dine In Price"
                                                            />
                                                        </div>
                                                        {errors?.DineIn_Item_Price && (
                                                            <p className="text-red-500 text-xs mt-1">
                                                                {errors.DineIn_Item_Price.message}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div className="input-field col s6">
                                                        <span className="active">
                                                            Takeaway Price


                                                        </span>
                                                        <div className="d-flex align-items-center">
                                                            <input
                                                                type="text"
                                                                className="form-control"
                                                                style={{ width: "100%", marginBottom: "0px" }}
                                                                {...register(`items.${i}.Takeaway_Item_Price`)}
                                                                onChange={(e) => {
                                                                    let val = e.target.value.replace(/[^0-9.]/g, "");

                                                                    const parts = val.split(".");
                                                                    if (parts.length > 2) val = parts[0] + "." + parts.slice(1).join("");
                                                                    if (val.includes(".")) {
                                                                        const [int, dec] = val.split(".");
                                                                        val = int + "." + dec.slice(0, 2);
                                                                    }

                                                                    e.target.value = val;

                                                                    // 🔥 use current form values
                                                                    //const currentQty = watch("Item_Quantity");
                                                                    //const currentTax = watch("Tax_Type");

                                                                    // const { Tax_Amount, Amount } = calculateRowAmount({
                                                                    //     Item_Price: val,
                                                                    //     Item_Quantity: currentQty,
                                                                    //     Tax_Type: currentTax,
                                                                    // });
                                                                    //setValue("Item_Price", val, { shouldValidate: true });
                                                                    //setValue("Tax_Amount", Tax_Amount, { shouldValidate: true });
                                                                    //setValue("Amount", Amount, { shouldValidate: true });
                                                                    setValue(`items.${i}.Takeaway_Item_Price`, val, {
                                                                        shouldValidate: true,
                                                                        shouldDirty: true,
                                                                    });

                                                                }}
                                                                placeholder="Takeaway Price"
                                                            />


                                                        </div>
                                                        {errors?.Takeaway_Item_Price && (
                                                            <p className="text-red-500 text-xs mt-1">
                                                                {errors.Takeaway_Item_Price.message}
                                                            </p>
                                                        )}
                                                    </div>

                                                </div>
                                                {/* {errors?.items?.[i]?.Item_Price && (
                                                                <p className="text-red-500 text-xs mt-1">
                                                                    {errors.items[i].Item_Price.message}
                                                                </p>
                                                            )} */}
                                            </td>



                                            <td style={{ padding: "0px", width: "10%" }}>
                                                <Controller
                                                    control={control}
                                                    name={`items.${i}.Tax_Type`}
                                                    render={({ field }) => (
                                                        <select
                                                            {...field}
                                                            className="form-select"
                                                            style={{ width: "100%", fontSize: "12px", marginBottom: "0px" }}
                                                            onChange={(e) => {
                                                                field.onChange(e); // ✅ update RHF value

                                                                // const { Tax_Amount, Amount,Total_Amount } = calculateRowAmount({
                                                                //   ...itemsValues[i],
                                                                //   Tax_Type: e.target.value,
                                                                // });
                                                                // const { Tax_Amount, Amount, Total_Amount } =
                                                                // calculateRowAmount(
                                                                //     { ...itemsValues[i], Tax_Type: e.target.value },
                                                                //     i,
                                                                //     itemsValues
                                                                // );

                                                                //setValue(`items.${i}.Tax_Amount`, Tax_Amount);
                                                                //setValue(`items.${i}.Amount`, Amount);
                                                                // setValue("Total_Amount", Total_Amount);

                                                            }}
                                                        >
                                                            <option value="None">None</option>
                                                            <option value="GST0">GST @0%</option>
                                                            <option value="IGST0">IGST @0%</option>
                                                            <option value="GST0.25">GST @0.25%</option>
                                                            <option value="IGST0.25">IGST @0.25%</option>
                                                            <option value="GST3">GST @3%</option>
                                                            <option value="IGST3">IGST @3%</option>
                                                            <option value="GST5">GST @5%</option>
                                                            <option value="IGST5">IGST @5%</option>
                                                            <option value="GST12">GST @12%</option>
                                                            <option value="IGST12">IGST @12%</option>
                                                            <option value="GST18">GST @18%</option>
                                                            <option value="IGST18">IGST @18%</option>
                                                            <option value="GST28">GST @28%</option>
                                                            <option value="IGST28">IGST @28%</option>
                                                            <option value="GST40">GST @40%</option>
                                                            <option value="IGST40">IGST @40%</option>
                                                        </select>
                                                    )}
                                                />
                                            </td>

                                            {/* Tax Amount */}
                                            <td style={{ width: "8%" }}>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    style={{ backgroundColor: "transparent" }}
                                                    {...register(`items.${i}.Tax_Amount`)}
                                                    readOnly
                                                />
                                            </td>

                                            {/* Amount */}
                                            <td style={{ width: "8%" }}>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    style={{ backgroundColor: "transparent" }}
                                                    {...register(`items.${i}.Amount`)}
                                                    readOnly
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>


                            </table>

                            <div className="grid grid-cols-2 px-2 sm:grid-cols-2  gap-4 w-full sale-wrapper">
                                {/* Add Row Button */}
                                <div className="flex flex-col px-2 w-full sm:w-64 sale-left">
                                    <button
                                        type="button"
                                        onClick={handleAddRow}
                                        className=" text-white font-bold py-1 px-2 sm:px-2 py-2 md:px-2 w-1/2"
                                        style={{ backgroundColor: "#ff0000" }}
                                    >
                                        + Add Row
                                    </button>

                                    
                                </div>
                              
                                <div className="flex justify-end gap-4">
                                    <button
                                        type="button"

                                        onClick={() => navigate("/new/all-new-food-items")}
                                        className=" text-white font-bold py-2 px-4 rounded"
                                        style={{ backgroundColor: "black" }}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={formValues.errorCount > 0 || isAddingFoodItem}
                                        className=" text-white font-bold py-2 px-4 rounded"
                                        style={{ backgroundColor: "#ff0000" }}
                                    >
                                        {isAddingFoodItem ? "Saving..." : "Save"}
                                    </button>
                                </div>
                            </div>
                        </div>

                    </form>

                </div>
            </div>

            {/* </div>
                    </div>
                </div>
            </div> */}

            <style>
                {`
  /*  screens between 1000px and 640px */
  @media (max-width: 1000px) and (min-width: 641px) {

    /* Keep sale-wrapper horizontal but avoid tight spacing */
    .sale-wrapper{
      flex-direction: row !important;
      gap: 10px !important;
    }

    /* Left section slightly wider */
    .sale-left {
      width: 45% !important;
    }

    /* Right section slightly narrower */
    .sale-right {
      width: 55% !important;
      margin-left: 0 !important;
      margin-right: 0 !important;
    }

    /* Inputs must not stretch too much */
    .sale-right > div > input {
      width: 80% !important;
    }

    /* Select dropdowns also */
    .state-of-supply-class > select {
      width: 80% !important;
    }

    /* Party, Invoice, GSTIN fields */
    .party-class,
    .invoice-number-class,
    .gstin-class,
    .invoice-date-class,
    .state-of-supply-class {
      width: 100% !important;
    }
  }

@media (max-width: 640px) {

  /* Make Party + GSTIN stack vertically */
  .heading-wrapper {
    flex-direction: column !important;
    gap: 16px !important;
    width: 100% !important;
  }

  /* Fix Party container */
  .party-class {
    width: 100% !important;
  }

  /* Make Party input full width */
  .party-class input {
    width: 100% !important;
  }

  /* Dropdown fix so it does NOT go off-screen */
  // .party-class .absolute {
  //   width: 100% !important;
  //   left: 0 !important;
  // }

  /* GSTIN block full width */
  .gstin-class {
    width: 100% !important;
    justify-content: flex-start !important;
  }

  /* GSTIN input also full width */
  .gstin-class input {
    width: 80% !important;
  }
  .party-class input {
    width: 80% !important;
  }
}

  /* below 640px */
  @media (max-width: 640px) {

  .party-class{
     width: 95% !important;
  }
    .invoice-number-class,
    .gstin-class,
    .invoice-date-class,
    .state-of-supply-class {
      width: 100% !important;
    }

    .state-of-supply-class > select {
      width: 100% !important;
    }

    .sale-wrapper {
      flex-direction: column !important;
      gap: 20px !important;
    }

    .sale-left {
      width: 100% !important;
    }

    .sale-right {
      width: 100% !important;
      margin-left: 0 !important;
      margin-right: 0 !important;
    }

    .sale-right > div {
      width: 100% !important;
    }

    .sale-right > div > input {
      width: 100% !important;
    }

    .sale-input {
      width: 100% !important;
    }

    .sale-checkbox-label {
      padding-left: 30px !important;
    }
  }
`}
            </style>
        </>
    );
}
