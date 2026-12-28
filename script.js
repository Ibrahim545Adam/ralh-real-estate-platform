// ========================================
// 1. SUPABASE CONNECTION
// ========================================

const SUPABASE_URL = "https://aiarngdiswveewbmeqab.supabase.co";

const SUPABASE_ANON_KEY =
    "sb_publishable_rvZpE-yFwhDPEA5OV1geLw_UXXziI76";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

console.log("RALH Supabase connection is ready!");

const ADMIN_UID = "43084720-6606-4da6-9330-0e238e8130b2";


// ========================================
// 2. HELPER FUNCTIONS
// ========================================

// Escape database text before displaying it as HTML.
function escapeAdminHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// Format property prices.
function formatPrice(price) {
    return Number(price).toLocaleString("en-GH");
}


// ========================================
// 3. PROPERTY BOOKING FORM
// ========================================

const bookingForm = document.getElementById("booking-form");

if (bookingForm) {
    bookingForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const submitButton = bookingForm.querySelector(
            'button[type="submit"]'
        );

        const originalButtonText = submitButton
            ? submitButton.textContent
            : "";

        const bookingData = {
            property_id: Number(
                document.getElementById("property-id").value
            ),
            customer_name: document
                .getElementById("customer-name").value.trim(),
            customer_phone: document
                .getElementById("customer-phone").value.trim(),
            customer_email: document
                .getElementById("customer-email").value.trim(),
            preferred_date: document
                .getElementById("viewing-date").value,
            preferred_time: document
                .getElementById("viewing-time").value
        };

        if (
            !bookingData.property_id ||
            !bookingData.customer_name ||
            !bookingData.customer_phone ||
            !bookingData.customer_email ||
            !bookingData.preferred_date ||
            !bookingData.preferred_time
        ) {
            alert("Please complete all booking fields.");
            return;
        }

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";
        }

        try {
            const { data, error } =
                await supabaseClient.functions.invoke(
                    "smart-processor",
                    { body: bookingData }
                );

            if (error) {
                console.error("Booking error:", error);

                let errorMessage =
                    "Unable to submit your request. Please try again.";

                try {
                    if (error.context) {
                        const response = error.context;

                        if (typeof response.json === "function") {
                            const errorData = await response.json();

                            if (errorData?.error) {
                                errorMessage = errorData.error;
                            }
                        }
                    }
                } catch (parseError) {
                    console.error("Could not read error response:", parseError);
                }

                alert(errorMessage);
                return;
            }

            alert(
                data?.message ||
                "Your viewing request has been submitted."
            );

            bookingForm.reset();

        } catch (error) {
            console.error("Unexpected booking error:", error);
            alert("Something went wrong. Please try again.");

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalButtonText;
            }
        }
    });
}


// ========================================
// 4. LOAD AND FILTER HOMEPAGE PROPERTIES
// ========================================

async function loadProperties() {
    const propertyContainer =
        document.getElementById("property-container");

    if (!propertyContainer) return;

    const propertyType =
        document.getElementById("filter-type")?.value || "";

    const location =
        document.getElementById("filter-location")?.value.trim() || "";

    const budget =
        document.getElementById("filter-budget")?.value || "";

    propertyContainer.innerHTML = "<p>Loading properties...</p>";

    let query = supabaseClient
        .from("properties")
        .select("*")
        .eq("status", "available")
        .order("created_at", { ascending: false });

    if (propertyType) {
        query = query.eq("property_type", propertyType);
    }

    if (location) {
        query = query.ilike("location", `%${location}%`);
    }

    if (budget) {
        query = query.lte("price", Number(budget));
    }

    const { data: properties, error } = await query;

    if (error) {
        console.error("Error loading properties:", error);

        propertyContainer.innerHTML =
            "<p>Unable to load properties. Please try again later.</p>";

        return;
    }

    if (!properties || properties.length === 0) {
        // If the visitor selected rentals, check whether RALH has any
        // available rental listings at all (regardless of search filters).
        // This distinguishes "no rentals available" from a filter mismatch.
        const normalizedPropertyType = propertyType.trim().toLowerCase();
        const isRentalSearch = normalizedPropertyType.includes("rent");

        let noRentalsAvailable = false;

        if (isRentalSearch) {
            const { count: rentalCount, error: rentalCountError } = await supabaseClient
                .from("properties")
                .select("id", { count: "exact", head: true })
                .eq("status", "available")
                .eq("property_type", propertyType);

            if (rentalCountError) {
                console.error("Error checking rental availability:", rentalCountError);
            } else {
                noRentalsAvailable = rentalCount === 0;
            }
        }

        propertyContainer.innerHTML = noRentalsAvailable
            ? `
                <div class="property-empty-state">
                    <h3>No Rental Properties Available at the Moment</h3>
                    <p>There are currently no houses available for rent. RALH hopes to have rental properties available in the future, so please check back soon for new listings.</p>
                </div>
              `
            : `
                <div class="property-empty-state">
                    <h3>No Properties Match Your Search</h3>
                    <p>We couldn't find properties matching your search. Please try a different location or adjust your maximum budget.</p>
                </div>
              `;

        return;
    }

    propertyContainer.innerHTML = properties.map(property => `
        <a href="property.html?id=${property.id}" class="property-card">

            <img
                src="${escapeAdminHTML(
        property.main_image ||
        "https://placehold.co/600x400?text=RALH+Property"
    )}"
                alt="${escapeAdminHTML(property.title)}"
            >

            <div class="property-info">

                <span>${escapeAdminHTML(property.property_type)}</span>

                <h3>${escapeAdminHTML(property.title)}</h3>

                <p>Location: ${escapeAdminHTML(property.location)}</p>

                <h4>
                    Price: GH₵${formatPrice(property.price)}
                </h4>

            </div>

        </a>
    `).join("");
}


// Search button
const searchButton =
    document.getElementById("search-properties");

if (searchButton) {
    searchButton.addEventListener("click", loadProperties);
}


// Reset filters button
const resetButton =
    document.getElementById("reset-filters");

if (resetButton) {
    resetButton.addEventListener("click", function () {

        const typeFilter = document.getElementById("filter-type");
        const locationFilter = document.getElementById("filter-location");
        const budgetFilter = document.getElementById("filter-budget");

        if (typeFilter) typeFilter.value = "";
        if (locationFilter) locationFilter.value = "";
        if (budgetFilter) budgetFilter.value = "";

        loadProperties();
    });
}


// Category cards apply the matching property type filter.
document.querySelectorAll("[data-property-filter]").forEach(function (card) {
    card.addEventListener("click", function () {
        const typeFilter = document.getElementById("filter-type");
        if (!typeFilter) return;

        typeFilter.value = card.dataset.propertyFilter;
        loadProperties();

        const featuredSection = document.getElementById("featured");
        if (featuredSection) {
            featuredSection.scrollIntoView({ behavior: "smooth" });
        }
    });
});


// Load homepage properties
loadProperties();


// ========================================
// 5. LOAD SELECTED PROPERTY DETAILS
// ========================================

async function loadPropertyDetails() {
    const titleElement =
        document.getElementById("property-title");

    // Only run on the property details page.
    if (!titleElement) return;

    const params = new URLSearchParams(window.location.search);
    const propertyId = params.get("id");

    if (!propertyId || !/^\d+$/.test(propertyId)) {
        titleElement.textContent = "Property not found";
        return;
    }

    const { data: property, error } = await supabaseClient
        .from("properties")
        .select("*")
        .eq("id", Number(propertyId))
        .eq("status", "available")
        .maybeSingle();

    if (error || !property) {
        console.error("Property loading error:", error);
        titleElement.textContent = "Property not found";
        return;
    }

    // Display property information.
    titleElement.textContent = property.title;

    const locationElement =
        document.getElementById("property-location");

    const descriptionElement =
        document.getElementById("property-description");

    const typeElement =
        document.getElementById("property-type");

    const priceElement =
        document.getElementById("property-price");

    const bedroomsElement =
        document.getElementById("property-bedrooms");

    const bathroomsElement =
        document.getElementById("property-bathrooms");

    const landSizeElement =
        document.getElementById("property-land-size");

    if (locationElement) {
        locationElement.textContent = property.location;
    }

    if (descriptionElement) {
        descriptionElement.textContent =
            property.description || "Description not yet provided.";
    }

    if (typeElement) {
        typeElement.textContent =
            "Property Type: " + property.property_type;
    }

    if (priceElement) {
        priceElement.textContent =
            "Price: GH₵" + formatPrice(property.price);
    }

    if (bedroomsElement) {
        bedroomsElement.textContent =
            "Bedrooms: " + (property.bedrooms ?? "Not specified");
    }

    if (bathroomsElement) {
        bathroomsElement.textContent =
            "Bathrooms: " + (property.bathrooms ?? "Not specified");
    }

    if (landSizeElement) {
        landSizeElement.textContent =
            "Land Size: " + (property.land_size || "Not specified");
    }

    // Prepare a WhatsApp message that identifies this exact property.
    const whatsappContact = document.getElementById("contact-ralh-whatsapp");
    if (whatsappContact) {
        const message = `Hello RALH, I am interested in this property: ${property.title} (${property.location}). Please share more details.`;
        whatsappContact.href = `https://wa.me/233532847622?text=${encodeURIComponent(message)}`;
    }

    // Update booking property ID.
    const propertyIdInput =
        document.getElementById("property-id");

    if (propertyIdInput) {
        propertyIdInput.value = property.id;
    }

    // Display main property image.
    const mainImage =
        document.getElementById("main-property-image");

    if (mainImage && property.main_image) {
        mainImage.src = property.main_image;
        mainImage.alt = property.title;
    }

    // Load additional property images.
    const { data: images, error: imageError } =
        await supabaseClient
            .from("property_images")
            .select("image_url, display_order")
            .eq("property_id", property.id)
            .order("display_order", { ascending: true });

    if (imageError) {
        console.error("Gallery loading error:", imageError);
        return;
    }

    const secondImage =
        document.getElementById("second-property-image");

    const thirdImage =
        document.getElementById("third-property-image");

    if (secondImage) {
        if (images && images[0]) {
            secondImage.src = images[0].image_url;
            secondImage.alt = property.title;
        } else {
            secondImage.hidden = true;
        }
    }

    if (thirdImage) {
        if (images && images[1]) {
            thirdImage.src = images[1].image_url;
            thirdImage.alt = property.title;
        } else {
            thirdImage.hidden = true;
        }
    }
}


// Run property details loader.
loadPropertyDetails();


// ========================================
// 6. FULL-SCREEN PROPERTY IMAGE VIEWER
// ========================================

const lightbox =
    document.getElementById("image-lightbox");

const lightboxImage =
    document.getElementById("lightbox-image");

const closeLightbox =
    document.getElementById("lightbox-close");

const galleryImages = [
    document.getElementById("main-property-image"),
    document.getElementById("second-property-image"),
    document.getElementById("third-property-image")
];

if (lightbox && lightboxImage && closeLightbox) {

    // Open image viewer.
    galleryImages.forEach(function (image) {

        if (!image) return;

        image.addEventListener("click", function () {
            if (!image.src) return;

            lightboxImage.src = image.src;
            lightbox.classList.add("active");
        });
    });

    // Close with X button.
    closeLightbox.addEventListener("click", function () {
        lightbox.classList.remove("active");
    });

    // Close when clicking background.
    lightbox.addEventListener("click", function (event) {
        if (event.target === lightbox) {
            lightbox.classList.remove("active");
        }
    });

    // Close with Escape key.
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            lightbox.classList.remove("active");
        }
    });
}


// ========================================
// 7. RALH ADMIN LOGIN
// ========================================

const adminLoginForm =
    document.getElementById("admin-login-form");

if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email =
            document.getElementById("admin-email").value.trim();

        const password =
            document.getElementById("admin-password").value;

        const message =
            document.getElementById("login-message");

        const submitButton =
            adminLoginForm.querySelector('button[type="submit"]');

        if (message) {
            message.textContent = "Checking login details...";
        }

        if (submitButton) {
            submitButton.disabled = true;
        }

        try {
            const { data, error } =
                await supabaseClient.auth.signInWithPassword({
                    email: email,
                    password: password
                });

            if (error) {
                console.error("Admin login error:", error);

                if (message) {
                    message.textContent =
                        "Login failed. Check your email and password.";
                }

                return;
            }

            // Check administrator account.
            if (!data.user || data.user.id !== ADMIN_UID) {
                await supabaseClient.auth.signOut();

                if (message) {
                    message.textContent =
                        "Access denied. This account is not the RALH administrator.";
                }

                return;
            }

            if (message) {
                message.textContent = "Login successful!";
            }

            window.location.href = "admin-dashboard.html";

        } catch (error) {
            console.error("Unexpected login error:", error);

            if (message) {
                message.textContent =
                    "Something went wrong. Please try again.";
            }

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
            }
        }
    });
}


// ========================================
// 8. RALH ADMIN DASHBOARD
// ========================================

async function loadAdminDashboard() {
    const propertiesContainer =
        document.getElementById("admin-properties");

    // Only run on the admin dashboard.
    if (!propertiesContainer) return;

    // Verify logged-in administrator.
    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    if (
        userError ||
        !userData.user ||
        userData.user.id !== ADMIN_UID
    ) {
        await supabaseClient.auth.signOut();
        window.location.href = "admin-login.html";
        return;
    }

    // Load properties.
    propertiesContainer.textContent = "Loading properties...";

    const { data: properties, error: propertyError } =
        await supabaseClient
            .from("properties")
            .select("*")
            .order("created_at", { ascending: false });

    if (propertyError) {
        console.error("Property loading error:", propertyError);

        propertiesContainer.textContent =
            "Could not load properties.";

        return;
    }

    if (!properties || properties.length === 0) {
        propertiesContainer.textContent = "No properties found.";

    } else {
        propertiesContainer.innerHTML = properties.map(property => `
            <div class="admin-property-card">

                <h3>${escapeAdminHTML(property.title)}</h3>

                <p>
                    Type: ${escapeAdminHTML(property.property_type)}
                </p>

                <p>
                    Location: ${escapeAdminHTML(property.location)}
                </p>

                <p>
                    Price: GH₵${formatPrice(property.price)}
                </p>

                <p>
                    Status: ${escapeAdminHTML(property.status || "available")}
                </p>

                <button
                    class="edit-property"
                    data-id="${property.id}">
                    Edit
                </button>

                <button
                    class="delete-property"
                    data-id="${property.id}">
                    Delete
                </button>

            </div>
        `).join("");
    }


    // ========================================
    // LOAD VIEWING REQUESTS
    // ========================================

    const bookingsContainer =
        document.getElementById("admin-bookings");

    if (bookingsContainer) {
        bookingsContainer.textContent = "Loading bookings...";

        const { data: bookings, error: bookingError } =
            await supabaseClient
                .from("bookings")
                .select("*")
                .order("created_at", { ascending: false });

        if (bookingError) {
            console.error("Booking loading error:", bookingError);

            bookingsContainer.textContent =
                "Could not load bookings.";

        } else if (!bookings || bookings.length === 0) {
            bookingsContainer.textContent =
                "No viewing requests yet.";

        } else {
            const propertyNames = {};

            properties.forEach(property => {
                propertyNames[property.id] = property.title;
            });

            bookingsContainer.innerHTML = bookings.map(booking => `
                <div class="admin-booking-card">

                    <h3>
                        ${escapeAdminHTML(
                propertyNames[booking.property_id] || "Property"
            )}
                    </h3>

                    <p>
                        Customer: ${escapeAdminHTML(booking.customer_name)}
                    </p>

                    <p>
                        Phone: ${escapeAdminHTML(booking.customer_phone)}
                    </p>

                    <p>
                        Email: ${escapeAdminHTML(booking.customer_email)}
                    </p>

                    <p>
                        Preferred date:
                        ${escapeAdminHTML(booking.preferred_date)}
                    </p>

                    <p>
                        Preferred time:
                        ${escapeAdminHTML(booking.preferred_time)}
                    </p>

                    <p>
                        Status:
                        <strong>${escapeAdminHTML(booking.status)}</strong>
                    </p>

                    ${booking.status === "pending" ? `
                        <button
                            class="booking-status-button"
                            data-id="${booking.id}"
                            data-status="confirmed">
                            Confirm
                        </button>

                        <button
                            class="booking-status-button"
                            data-id="${booking.id}"
                            data-status="declined">
                            Decline
                        </button>
                    ` : ""}

                </div>
            `).join("");
        }
    }
}


// ========================================
// 9. LOGOUT
// ========================================

const logoutButton =
    document.getElementById("admin-logout");

if (logoutButton) {
    logoutButton.addEventListener("click", async function () {

        const { error } =
            await supabaseClient.auth.signOut();

        if (error) {
            alert("Logout failed. Please try again.");
            console.error(error);
            return;
        }

        window.location.href = "admin-login.html";
    });
}


// ========================================
// 10. OPEN AND CLOSE NEW-PROPERTY FORM
// ========================================

const showPropertyFormButton =
    document.getElementById("show-property-form");

const propertyFormContainer =
    document.getElementById("property-form-container");

if (showPropertyFormButton && propertyFormContainer) {
    showPropertyFormButton.addEventListener("click", function () {
        propertyFormContainer.hidden =
            !propertyFormContainer.hidden;
    });
}

// ========================================
// PROPERTY IMAGE PREVIEW
// ========================================

const propertyPhotosInput =
    document.getElementById("property-photos");

const propertyImagePreview =
    document.getElementById("property-image-preview");

if (propertyPhotosInput && propertyImagePreview) {
    propertyPhotosInput.addEventListener("change", function () {
        propertyImagePreview.innerHTML = "";

        const files = Array.from(this.files || []);

        if (files.length > 10) {
            alert("You can select a maximum of 10 photos.");
            this.value = "";
            return;
        }

        files.forEach(file => {
            if (!file.type.startsWith("image/")) return;

            const image = document.createElement("img");
            image.src = URL.createObjectURL(file);
            image.alt = "Selected property photo";

            propertyImagePreview.appendChild(image);
        });
    });
}

// ========================================
// UPLOAD PROPERTY PHOTOS TO SUPABASE
// ========================================

// Compress uploaded photos in the browser before sending them to storage.
async function compressPropertyPhoto(file) {
    const imageBitmap = await createImageBitmap(file);
    const maxDimension = 1600;
    const scale = Math.min(1, maxDimension / Math.max(imageBitmap.width, imageBitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(imageBitmap.width * scale);
    canvas.height = Math.round(imageBitmap.height * scale);
    const context = canvas.getContext("2d");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(imageBitmap, 0, 0, canvas.width, canvas.height);
    imageBitmap.close();

    let quality = 0.82;
    let blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", quality));
    while (blob && blob.size > 200 * 1024 && quality > 0.35) {
        quality -= 0.08;
        blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", quality));
    }
    if (!blob) throw new Error("Could not process one of the selected photos.");
    return blob;
}

async function uploadPropertyPhotos(propertyId, files) {
    const uploadedPaths = [];
    const uploadedUrls = [];

    try {
        for (const [index, file] of files.entries()) {
            if (!file.type.startsWith("image/")) {
                throw new Error("Only image files are allowed.");
            }

            if (file.size > 5 * 1024 * 1024) {
                throw new Error("Each photo must be 5MB or smaller.");
            }

            if (!file.type.startsWith("image/")) {
                throw new Error("Please select valid image files.");
            }

            const compressedPhoto = await compressPropertyPhoto(file);
            const safeName = `${Date.now()}-${index}.webp`;
            const filePath = `${propertyId}/${safeName}`;

            const { error: uploadError } =
                await supabaseClient.storage
                    .from("ralh-property-images")
                    .upload(filePath, compressedPhoto, {
                        contentType: "image/webp",
                        upsert: false
                    });

            if (uploadError) throw uploadError;

            uploadedPaths.push(filePath);

            const { data } = supabaseClient.storage
                .from("ralh-property-images")
                .getPublicUrl(filePath);

            uploadedUrls.push(data.publicUrl);
        }

        if (uploadedUrls.length > 0) {
            const { error: mainImageError } =
                await supabaseClient
                    .from("properties")
                    .update({ main_image: uploadedUrls[0] })
                    .eq("id", propertyId);

            if (mainImageError) throw mainImageError;
        }

        if (uploadedUrls.length > 1) {
            const galleryRecords = uploadedUrls.slice(1).map(
                (url, index) => ({
                    property_id: propertyId,
                    image_url: url,
                    display_order: index + 1
                })
            );

            const { error: galleryError } =
                await supabaseClient
                    .from("property_images")
                    .insert(galleryRecords);

            if (galleryError) throw galleryError;
        }

        return uploadedUrls;

    } catch (error) {
        // Remove uploaded files if saving the photos fails.
        if (uploadedPaths.length > 0) {
            await supabaseClient.storage
                .from("ralh-property-images")
                .remove(uploadedPaths);
        }

        throw error;
    }
}

// ========================================
// 11. ADD NEW PROPERTY WITH PHOTOS
// ========================================

const addPropertyForm =
    document.getElementById("add-property-form");

if (addPropertyForm) {
    addPropertyForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const submitButton =
            addPropertyForm.querySelector('button[type="submit"]');

        const files = Array.from(
            document.getElementById("property-photos")?.files || []
        );

        if (files.length > 10) {
            alert("Select a maximum of 10 photos.");
            return;
        }

        const title =
            document.getElementById("property-title").value.trim();

        const propertyType =
            document.getElementById("property-type").value;

        const location =
            document.getElementById("property-location").value.trim();

        const priceValue =
            document.getElementById("property-price").value;

        const description =
            document.getElementById("property-description").value.trim();

        const bedroomsValue =
            document.getElementById("property-bedrooms").value;

        const bathroomsValue =
            document.getElementById("property-bathrooms").value;

        const landSize =
            document.getElementById("property-land-size").value.trim();

        const price = Number(priceValue);

        if (
            !title ||
            !propertyType ||
            !location ||
            priceValue === "" ||
            !Number.isFinite(price) ||
            price < 0
        ) {
            alert("Please enter valid property details.");
            return;
        }

        const propertyData = {
            title,
            property_type: propertyType,
            location,
            price,
            description,
            bedrooms: bedroomsValue ? Number(bedroomsValue) : null,
            bathrooms: bathroomsValue ? Number(bathroomsValue) : null,
            land_size: landSize || null,
            status: "available",
            is_featured: false
        };

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Saving property...";
        }

        let propertyId = null;

        try {
            const { data: property, error } =
                await supabaseClient
                    .from("properties")
                    .insert([propertyData])
                    .select()
                    .single();

            if (error) throw error;

            propertyId = property.id;

            if (files.length > 0) {
                submitButton.textContent = "Uploading photos...";

                await uploadPropertyPhotos(propertyId, files);
            }

            alert("Property and photos saved successfully!");

            addPropertyForm.reset();

            if (propertyImagePreview) {
                propertyImagePreview.innerHTML = "";
            }

            if (propertyFormContainer) {
                propertyFormContainer.hidden = true;
            }

            await loadAdminDashboard();

        } catch (error) {
            console.error("Property saving error:", error);

            // Remove the property if its photo upload failed.
            if (propertyId !== null) {
                await supabaseClient
                    .from("properties")
                    .delete()
                    .eq("id", propertyId);
            }

            alert(
                error.message ||
                "Could not save the property. Please try again."
            );

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Save Property";
            }
        }
    });
}


// ========================================
// 12. EDIT AND DELETE PROPERTIES
// ========================================

const adminProperties =
    document.getElementById("admin-properties");

if (adminProperties) {
    adminProperties.addEventListener("click", async function (event) {

        const editButton =
            event.target.closest(".edit-property");

        const deleteButton =
            event.target.closest(".delete-property");


        // EDIT PROPERTY
        if (editButton) {
            const id = editButton.dataset.id;

            const { data: property, error } =
                await supabaseClient
                    .from("properties")
                    .select("*")
                    .eq("id", id)
                    .single();

            if (error || !property) {
                console.error("Property loading error:", error);
                alert("Could not load this property.");
                return;
            }

            const title =
                prompt("Property title:", property.title);

            if (title === null) return;

            const location =
                prompt("Location:", property.location);

            if (location === null) return;

            const price =
                prompt("Price in GH₵:", property.price);

            if (price === null) return;

            const description =
                prompt("Description:", property.description || "");

            if (description === null) return;

            if (
                !title.trim() ||
                !location.trim() ||
                !price.trim() ||
                !Number.isFinite(Number(price)) ||
                Number(price) < 0
            ) {
                alert("Enter a valid title, location and price.");
                return;
            }

            const { error: updateError } =
                await supabaseClient
                    .from("properties")
                    .update({
                        title: title.trim(),
                        location: location.trim(),
                        price: Number(price),
                        description: description.trim()
                    })
                    .eq("id", id);

            if (updateError) {
                console.error("Property update error:", updateError);
                alert("Property update failed.");

            } else {
                alert("Property updated successfully!");
                await loadAdminDashboard();
            }

            return;
        }


        // DELETE PROPERTY
        if (deleteButton) {
            const id = deleteButton.dataset.id;

            const confirmed = confirm(
                "Are you sure you want to delete this property?"
            );

            if (!confirmed) return;

            const { error } = await supabaseClient
                .from("properties")
                .delete()
                .eq("id", id);

            if (error) {
                console.error("Property delete error:", error);
                alert("Could not delete property.");

            } else {
                alert("Property deleted successfully!");
                await loadAdminDashboard();
            }
        }
    });
}


// ========================================
// 13. CONFIRM OR DECLINE BOOKINGS
// ========================================

const adminBookings =
    document.getElementById("admin-bookings");

if (adminBookings) {
    adminBookings.addEventListener("click", async function (event) {

        const button =
            event.target.closest(".booking-status-button");

        if (!button) return;

        const bookingId = button.dataset.id;
        const newStatus = button.dataset.status;

        if (!["confirmed", "declined"].includes(newStatus)) return;

        const action = newStatus === "confirmed" ? "confirm" : "decline";
        if (!confirm(`Are you sure you want to ${action} this request?`)) return;

        button.disabled = true;

        // Get the customer's details before changing the booking status.
        const { data: booking, error: fetchError } = await supabaseClient
            .from("bookings")
            .select("customer_name, customer_phone, preferred_date, preferred_time")
            .eq("id", bookingId)
            .single();

        if (fetchError || !booking) {
            console.error("Booking details error:", fetchError);
            alert("Could not retrieve the customer's booking details. No changes were made.");
            button.disabled = false;
            return;
        }

        const { error } = await supabaseClient
            .from("bookings")
            .update({ status: newStatus })
            .eq("id", bookingId);

        if (error) {
            console.error("Booking update error:", error);
            alert("Could not update the booking. Please try again.");
            button.disabled = false;
            return;
        }

        // Normalize common Ghanaian phone formats for WhatsApp.
        let whatsappNumber = String(booking.customer_phone || "")
            .replace(/[^0-9]/g, "");

        if (whatsappNumber.startsWith("0")) {
            whatsappNumber = "233" + whatsappNumber.slice(1);
        } else if (whatsappNumber.length === 9) {
            whatsappNumber = "233" + whatsappNumber;
        }

        const customerName = booking.customer_name || "Customer";
        const viewingDate = booking.preferred_date || "the requested date";
        const viewingTime = booking.preferred_time || "the requested time";

        const message = newStatus === "confirmed"
            ? `Hello ${customerName}, your property viewing request with RALH has been confirmed.\n\nViewing date: ${viewingDate}\nViewing time: ${viewingTime}\n\nWe look forward to meeting you. Thank you for choosing Rich Affordable And Luxury Homes.`
            : `Hello ${customerName}, regarding your property viewing request with RALH, unfortunately we are unable to accommodate your requested appointment for ${viewingDate} at ${viewingTime}. Please contact us so we can discuss an alternative arrangement. Thank you for your understanding.`;

        const validPhone = whatsappNumber.length >= 11 && whatsappNumber.length <= 15;
        const whatsappUrl = validPhone
            ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
            : null;

        // Refresh the dashboard, then display a real link the admin can click.
        // This avoids browsers blocking a popup opened after an asynchronous request.
        await loadAdminDashboard();

        if (!validPhone) {
            alert(`Booking ${newStatus} successfully, but the customer's phone number does not appear to be valid. Please contact the customer manually.`);
            return;
        }

        const notice = document.createElement("div");
        notice.className = "ralh-whatsapp-notice";
        notice.style.cssText = "margin: 12px 0; padding: 14px; border: 1px solid #25D366; border-radius: 8px; background: #f0fff5; color: #173b25;";

        const noticeText = document.createElement("p");
        noticeText.textContent = `Booking ${newStatus} successfully. Click below to open WhatsApp with the customer's message ready. You must press Send in WhatsApp.`;

        const whatsappLink = document.createElement("a");
        whatsappLink.href = whatsappUrl;
        whatsappLink.target = "_blank";
        whatsappLink.rel = "noopener noreferrer";
        whatsappLink.textContent = "Open WhatsApp message";
        whatsappLink.style.cssText = "display: inline-block; padding: 10px 16px; border-radius: 6px; background: #25D366; color: #ffffff; text-decoration: none; font-weight: 600;";

        notice.append(noticeText, whatsappLink);
        adminBookings.prepend(notice);
    });
}


// ========================================
// 14. START ADMIN DASHBOARD
// ========================================

loadAdminDashboard();