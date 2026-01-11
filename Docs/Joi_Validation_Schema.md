# Chapter 4: Joi Validation Schema

Welcome back, future Wanderlust developer! In our [previous chapter](03_express_routes__api_endpoints__.md), we learned about **Express Routes**, which act like the map and traffic controllers for our application, directing user requests to the right places. Now, imagine a user wants to add a new listing on Wanderlust. They fill out a form and click "submit." What if they accidentally type "one hundred dollars" instead of `100` for the price? Or leave the title completely blank?

This is where **Joi Validation Schema** comes in! Think of Joi as the **quality control officer** or a **bouncer** at the entrance of our data system. Its job is to meticulously check all incoming data to ensure it meets our predefined standards before it's allowed to enter and potentially corrupt our database.

### What Problem Does Joi Validation Solve?

Imagine you're trying to add a new, beautiful vacation home to Wanderlust. You fill out a form with details like title, description, and price. But what if:

- You forget to add a title?
- You accidentally type `abc` in the price field instead of a number?
- You enter a negative number for the price (which doesn't make sense!)?

Without proper checks, this "bad" or "invalid" data could sneak into our database. This can lead to:

- **Bugs and Crashes**: Our application might break when it tries to display an empty title or perform calculations on text instead of numbers.
- **Inconsistent Data**: Our database becomes a mess with unreliable information.
- **Poor User Experience**: Users might see weird results or errors.

**Joi Validation Schema solves this by:**

1.  **Defining Rules**: We create a "rulebook" (the Joi schema) that specifies exactly what kind of data is acceptable for each field (e.g., "title must be a string and is required," "price must be a positive number").
2.  **Intercepting Data**: Before the data reaches our database or even our main business logic, Joi intercepts it.
3.  **Checking Against Rules**: It checks the incoming data against its rulebook.
4.  **Providing Feedback**: If the data breaks any rule, Joi immediately catches it, prevents the bad data from going further, and provides clear error messages. If the data is good, it lets it pass through.

**Our Goal**: By the end of this chapter, you'll understand how Joi Validation Schemas act as a guardian for our Wanderlust data, ensuring that only high-quality, valid information makes it into our system.

### Our First Use Case: Validating a New Listing

Let's focus on our primary scenario: a user wants to add a new listing. We need to make sure the data they provide for this new listing is correct and complete _before_ we try to save it using our [Mongoose Models (Data Schema)](02_mongoose_models__data_schema__.md).

For a new listing, we'd want to check things like:

- Is the `title` present and a string?
- Is the `description` present and a string?
- Is the `price` a number, required, and not less than zero?

Joi helps us set up these exact checks.

### Breaking Down Joi Validation

Joi is a powerful JavaScript library, not directly tied to Express or Mongoose, but it works perfectly with them. It helps us define what valid data _looks like_.

#### 1. Defining the Joi Schema: The Rulebook (`schema.js`)

The core of Joi validation is defining a **schema**. This schema is an object that describes the expected structure and rules for our data.

We define our Joi schemas in a separate file, typically named `schema.js`, to keep our code organized.

Let's look at the `listingSchema` from `schema.js`:

```javascript
// File: schema.js (simplified)

const Joi = require("joi"); // Import the Joi library

module.exports.listingSchema = Joi.object({
	// This defines a schema for an object
	listing: Joi.object({
		// We expect an object called 'listing'
		title: Joi.string().required(), // 'title' must be a string and is required
		description: Joi.string().required(),
		location: Joi.string().required(),
		country: Joi.string().required(),
		price: Joi.number().required().min(0), // 'price' must be a number, required, and at least 0
		image: Joi.string().allow("", null), // 'image' is a string, can be empty or null (optional)
	}).required(), // The 'listing' object itself is required
});
```

**Explanation**:

- `const Joi = require("joi");`: We first import the Joi library, which gives us all the tools to create schemas.
- `module.exports.listingSchema = Joi.object({...});`: This exports our schema so other files can use it. We're defining a schema for an object.
- `listing: Joi.object({...}).required()`: Our incoming data will often be wrapped inside a parent object named `listing` (e.g., `{ listing: { title: "...", price: ... } }`). This line ensures that this `listing` object _itself_ must exist.
- `title: Joi.string().required()`: This is a rule for the `title` field. It says:
  - `Joi.string()`: The value for `title` must be a string (text).
  - `.required()`: This field cannot be empty; it _must_ be provided.
- `price: Joi.number().required().min(0)`: This sets multiple rules for `price`:
  - `Joi.number()`: It must be a number.
  - `.required()`: It cannot be empty.
  - `.min(0)`: The number must be 0 or greater (no negative prices!).
- `image: Joi.string().allow("", null)`: This says the `image` field should be a string, but it's optional, so an empty string `""` or `null` is allowed.

We have a similar schema for reviews:

```javascript
// File: schema.js (continued, simplified)

module.exports.reviewSchema = Joi.object({
	review: Joi.object({
		rating: Joi.number().required().min(1).max(5), // Rating must be a number from 1 to 5, and required
		comment: Joi.string().required(), // Comment must be a string and required
	}).required(),
});
```

**Explanation**:

- `rating: Joi.number().required().min(1).max(5)`: This ensures a review `rating` is a number between 1 and 5 (inclusive) and is mandatory.

#### 2. The Validation Middleware: Putting Joi to Work (`middleware.js`)

Now that we have our rulebooks (schemas), how do we actually _use_ them to check incoming data? We do this using **middleware**. Middleware functions run between receiving a request and sending a response, allowing us to perform operations like validation.

Our validation middleware is located in `middleware.js`:

```javascript
// File: middleware.js (simplified)

const ExpressError = require("./utils/ExpressError.js"); // Custom error class
const { listingSchema, reviewSchema } = require("./schema.js"); // Our Joi schemas!

module.exports.validateListing = (req, res, next) => {
	// Joi checks the 'req.body' (the data submitted from the form)
	let { error } = listingSchema.validate(req.body);

	// console.log(req.body); // You can uncomment this to see what data comes in

	if (error) {
		// If Joi finds ANY errors
		// Extract a nice error message from Joi's error details
		let errMsg = error.details.map((el) => el.message).join(", ");
		// Throw a special error that our main error handler (in app.js) will catch
		throw new ExpressError(400, errMsg);
	} else {
		next(); // If NO errors, move on to the next middleware or route handler
	}
};

// We have a similar middleware for reviews:
module.exports.validateReview = (req, res, next) => {
	// First, a quick check to ensure 'review' data exists
	if (!req.body.review) {
		throw new ExpressError(400, "Review data is missing!");
	}
	let { error } = reviewSchema.validate(req.body);
	if (error) {
		let errMsg = error.details.map((el) => el.message).join(", ");
		throw new ExpressError(400, errMsg);
	} else {
		next();
	}
};
```

**Explanation**:

- `const { listingSchema, reviewSchema } = require("./schema.js");`: We import our Joi schemas so we can use them here.
- `module.exports.validateListing = (req, res, next) => { ... };`: This defines a middleware function called `validateListing`. It takes `req` (the request), `res` (the response), and `next` (a function to call to move to the next step).
- `let { error } = listingSchema.validate(req.body);`: This is the crucial line!
  - `req.body` contains the data that was submitted from a form (e.g., when you create a new listing). Our [Express Application Core (app.js)](01_express_application_core__app_js__.md) includes middleware like `app.use(express.urlencoded({ extended: true }));` to parse this data and put it into `req.body`.
  - `listingSchema.validate(req.body)`: Joi takes the `req.body` and checks it against all the rules defined in `listingSchema`.
  - If there are validation errors, `error` will contain an object with details about _what_ went wrong. If there are no errors, `error` will be `undefined`.
- `if (error) { ... throw new ExpressError(...) ... }`: If `error` exists, it means the data is invalid. We then construct a user-friendly error message from Joi's details and `throw` an `ExpressError`. This special error is caught by our global [Error Handling Utilities](08_error_handling_utilities_.md) in `app.js`, which then displays a nice error page to the user.
- `else { next(); }`: If there are no errors (`error` is `undefined`), the `next()` function is called, telling Express to proceed to the _next_ middleware or the final route handler.

#### 3. Integrating Validation into Routes: The Checkpoint

Finally, we need to tell our [Express Routes (API Endpoints)](03_express_routes__api_endpoints__.md) when to run these validation checks. We do this by inserting our `validateListing` (or `validateReview`) middleware directly into the route handler chain.

Let's see this in `routes/listing.js` for creating and updating listings, and in `routes/review.js` for creating reviews.

```javascript
// File: routes/listing.js (snippet)

const express = require("express");
const router = express.Router();
// ... other imports ...
const { isLoggedIn, isOwner, validateListing } = require("../middleware.js"); // Import our validation middleware
// ...

router.route("/").get(/* ... show all listings ... */).post(
	isLoggedIn, // First, check if user is logged in
	upload.single("listing[image]"), // Then, process any image upload
	validateListing, // <-- HERE! Run the Joi validation
	wrapAsync(listingController.createListing) // If all good, then create the listing
);

router
	.route("/:id")
	// ... show listing ...
	.put(
		isLoggedIn,
		isOwner,
		upload.single("listing[image]"),
		validateListing, // <-- HERE! Also validate updates
		wrapAsync(listingController.updateListing)
	);
// ... delete listing ...

// ... other routes ...
```

**Explanation**:

- `validateListing` is placed _before_ `listingController.createListing` (and `updateListing`). This is crucial! It means the data will be validated _before_ our controller tries to do anything with it (like saving it to the database).
- If `validateListing` finds errors, it will `throw new ExpressError`, which stops the request right there, preventing the `createListing` (or `updateListing`) function from even running.
- If `validateListing` passes, `next()` is called, and the `wrapAsync(listingController.createListing)` function then executes, knowing that the data it's receiving is clean and valid.

Similarly, for reviews:

```javascript
// File: routes/review.js (snippet)

const express = require("express");
const router = express.Router({ mergeParams: true });
// ... other imports ...
const {
	validateReview,
	isLoggedIn,
	isReviewOwner,
} = require("../middleware.js"); // Import validation
// ...

// POST route for reviews
router.post(
	"/",
	isLoggedIn, // Check if logged in
	validateReview, // <-- HERE! Validate the review data
	wrapAsync(reviewController.createReview)
);

// ... delete review route ...
```

Here, `validateReview` runs _before_ `reviewController.createReview` to ensure the review data (rating, comment) is valid.

### How It All Works Together: A Data's Journey Through Validation

Let's trace what happens when a user submits a form to create a new listing on Wanderlust:

```mermaid
sequenceDiagram
    participant Browser
    participant ExpressRouter as routes/listing.js
    participant ValidateMiddleware as middleware.js (validateListing)
    participant JoiSchema as schema.js (listingSchema)
    participant ListingController as Controllers (createListing)
    participant MongoDB as Database

    Browser->>ExpressRouter: POST /listings (form data in req.body)
    ExpressRouter->>ValidateMiddleware: Call validateListing(req, res, next)
    ValidateMiddleware->>JoiSchema: listingSchema.validate(req.body)

    alt Data is VALID
        JoiSchema-->>ValidateMiddleware: No error
        ValidateMiddleware->>ExpressRouter: Calls next()
        ExpressRouter->>ListingController: Call createListing()
        ListingController->>MongoDB: Save new listing
        MongoDB-->>ListingController: Success!
        ListingController-->>Browser: Redirect/Success Message
    else Data is INVALID
        JoiSchema-->>ValidateMiddleware: Returns error details
        ValidateMiddleware->>ValidateMiddleware: Creates ExpressError from Joi error
        ValidateMiddleware->>ExpressRouter: Throws ExpressError
        ExpressRouter->>Browser: Renders Error Page (via app.js error handler)
    end
```

**Step-by-step**:

1.  **User Submits Form**: The user fills out the "Create New Listing" form and clicks submit. The browser sends a `POST` request to `/listings` with the form data in `req.body`.
2.  **Express Route Receives**: Our `routes/listing.js` file receives this request.
3.  **`validateListing` Middleware Runs**: The `validateListing` middleware (imported from `middleware.js`) is the _next_ function in the chain for `POST /listings`.
4.  **Joi Checks Data**: Inside `validateListing`, `listingSchema.validate(req.body)` is called. Joi takes the `req.body` data and compares it against all the rules we defined in `listingSchema` in `schema.js`.
5.  **Scenario A: Data is VALID**:
    - Joi finds no issues and returns no `error`.
    - `validateListing` sees no error, calls `next()`.
    - The request proceeds to `listingController.createListing`.
    - The controller saves the valid data to the `MongoDB` database.
    - The user is redirected or sees a success message.
6.  **Scenario B: Data is INVALID**:
    - Joi finds issues (e.g., missing title, price is text) and returns an `error` object.
    - `validateListing` catches this `error`, formats a message, and `throws` an `ExpressError`.
    - This `ExpressError` is caught by our application's global [Error Handling Utilities](08_error_handling_utilities_.md) (defined in `app.js`).
    - The user sees a friendly error page (e.g., "Error: Title is required! Price must be a number!"). The invalid data is never saved, protecting our database!

### Conclusion

You've now seen how **Joi Validation Schema** acts as an essential gatekeeper for data quality in our Wanderlust application! You've learned:

- Why data validation is crucial to prevent bugs and ensure reliable information.
- How to define clear rules for your data using Joi schemas in `schema.js`.
- How to integrate these schemas into special middleware functions (`validateListing`, `validateReview`) in `middleware.js`.
- How to strategically place this validation middleware in your [Express Routes (API Endpoints)](03_express_routes__api_endpoints__.md) to intercept data before it reaches your main logic or database.

By using Joi, we ensure that only properly structured and meaningful data is processed, making our Wanderlust application more robust and reliable.

Next, we'll explore another critical aspect of building secure web applications: **Authentication & Authorization Middleware**.

[Next Chapter: Authentication & Authorization Middleware](05_authentication___authorization_middleware_.md)

---

<sub><sup>Generated by [AI Codebase Knowledge Builder](https://github.com/The-Pocket/Tutorial-Codebase-Knowledge).</sup></sub> <sub><sup>**References**: [[1]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/middleware.js), [[2]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/routes/listing.js), [[3]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/routes/review.js), [[4]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/schema.js)</sup></sub>
