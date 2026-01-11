# Chapter 5: Authentication & Authorization Middleware

Welcome back, future Wanderlust security expert! In our [previous chapter](04_joi_validation_schema_.md), we learned about **Joi Validation Schemas**, which act like a quality control officer, ensuring that all incoming data meets our standards before it enters our system. This is great for preventing bad data from messing up our database.

But what about _who_ is submitting that data? What if someone tries to add a listing but isn't even logged in? Or worse, what if a logged-in user tries to edit _someone else's_ vacation listing? This is where **Authentication & Authorization Middleware** comes into play!

Think of this middleware as the **security guards and access control system** of our Wanderlust application. Before any request (like "edit listing" or "delete review") reaches the main business logic, these guards check:

1.  **Authentication**: "Who are you? Can you prove your identity?" (Like showing an ID card to enter a building.)
2.  **Authorization**: "What are you allowed to do here?" (Like only staff being allowed in the back office, or only the owner being able to open their own safe.)

They are absolutely crucial for keeping our Wanderlust application safe, private, and fair for all users.

### What Problem Do Authentication & Authorization Middleware Solve?

Imagine Wanderlust is a luxury hotel.

- **Authentication**: A guest needs to show their reservation and ID at the front desk to get a room key. This verifies they are a legitimate guest. Without it, anyone could walk into any room!
- **Authorization**: Once authenticated, the guest's room key only opens _their_ assigned room. It doesn't open other guests' rooms, the staff offices, or the manager's safe. This ensures they can only access what they're allowed to.

In our digital Wanderlust, without these middleware, anyone could:

- Create listings without an account.
- See private user information.
- Edit or delete _any_ listing or review, even if they don't own it!

**Our Goal**: By the end of this chapter, you'll understand how our Wanderlust application uses Passport.js for authentication and custom middleware for authorization to secure user actions and data.

### Our First Use Case: Creating a New Listing (Authentication)

Let's focus on a common scenario: a user wants to add their beautiful vacation home to Wanderlust. This action should _only_ be allowed for users who are logged in.

Here's what needs to happen:

1.  The user tries to access the "New Listing" page or submit a new listing form.
2.  Our system first checks: "Are they logged in?"
3.  If **not logged in**: Redirect them to the login page and tell them they need to log in first. Remember where they were trying to go so we can send them back after login.
4.  If **logged in**: Let them proceed to create the listing.

This process is handled by **Authentication Middleware**.

### Breaking Down Authentication & Authorization

#### 1. Middleware Refresher: The Security Checkpoint

Remember from [Chapter 1: Express Application Core (app.js)](01_express_application_core__app_js__.md), middleware are functions that run _before_ our final route handlers. Authentication and authorization functions are perfect examples of middleware because they act as essential checks before the main logic of an action (like creating or editing) can proceed.

#### 2. Authentication: Proving Your Identity (Passport.js)

For authentication, Wanderlust uses a very popular Node.js library called **Passport.js**. Passport is like a universal translator for login systems. It doesn't _store_ user data or handle passwords itself, but it provides a clean API for plugging in different "strategies" (like username/password, Google login, Facebook login). For Wanderlust, we use the `passport-local` strategy for traditional username and password logins.

Here's how Passport.js is set up in our `app.js` and `models/user.js`:

**a) `models/user.js`: The User Blueprint with Passport Plugin**

Our `User` [Mongoose Model (Data Schema)](02_mongoose_models__data_schema__.md) gets a special helper from `passport-local-mongoose`.

```javascript
// File: models/user.js

const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const passportLocalMongoose = require("passport-local-mongoose"); // The helper!

const userSchema = new Schema({
	email: {
		type: String,
		required: true,
	},
	// passportLocalMongoose automatically adds 'username' and 'hash' (for password)
});

userSchema.plugin(passportLocalMongoose); // Plug it into our user schema!

module.exports = mongoose.model("User", userSchema);
```

**Explanation**:

- `passportLocalMongoose`: This library simplifies user authentication _massively_.
- `userSchema.plugin(passportLocalMongoose);`: This line tells Mongoose to "add" the features from `passportLocalMongoose` to our `userSchema`. Specifically, it automatically adds:
  - A `username` field.
  - A `hash` field (to store the securely encrypted password).
  - A `salt` field (for password security).
  - Helper methods to our `User` Model, like `User.register()` for creating new users and `User.authenticate()` for verifying logins. We don't have to write complex password hashing ourselves!

**b) `app.js`: Initializing Passport.js**

In our main [Express Application Core (app.js)](01_express_application_core__app_js__.md), we set up Passport to work with our Express application and user model.

```javascript
// File: app.js (snippet)

// ... other imports and setup ...

const passport = require("passport"); // Import Passport.js
const LocalStrategy = require("passport-local"); // The strategy we'll use (username/password)
const User = require("./models/user.js"); // Our User model

// ... session setup (explained in Chapter 1) ...

app.use(passport.initialize()); // Initialize Passport to use in our app
app.use(passport.session()); // Enable Passport to remember user across requests (using sessions)

// Tell Passport to use the LocalStrategy with our User model's authenticate method
passport.use(new LocalStrategy(User.authenticate()));

// These two methods are provided by passport-local-mongoose
// They tell Passport how to store and retrieve user data from the session
passport.serializeUser(User.serializeUser()); // How to store user info in session
passport.deserializeUser(User.deserializeUser()); // How to get user info back from session

// ... flash messages and currUser setup (explained in Chapter 1) ...
app.use((req, res, next) => {
	res.locals.success = req.flash("success");
	res.locals.error = req.flash("error");
	res.locals.currUser = req.user; // Passport automatically sets req.user when logged in!
	next();
});
```

**Explanation**:

- `app.use(passport.initialize());` and `app.use(passport.session());`: These lines integrate Passport into our Express application, making it aware of user sessions.
- `passport.use(new LocalStrategy(User.authenticate()));`: This configures Passport. It says: "When someone tries to log in with a username and password, use the `LocalStrategy`, and for checking the credentials, use the `authenticate` method provided by our `User` model (thanks to `passport-local-mongoose`!)."
- `passport.serializeUser()` and `passport.deserializeUser()`: These are helper functions (also provided by `passport-local-mongoose`) that tell Passport how to store a user's information in the session (e.g., just their ID) and how to get the full user object back from that stored ID when subsequent requests come in.
- `res.locals.currUser = req.user;`: Passport, after successfully authenticating a user, automatically attaches the user's information (the `User` Mongoose document) to `req.user`. We then make this available to all our [EJS Views (Frontend Templates)](07_ejs_views__frontend_templates__.md) as `currUser`.

**c) `middleware.js`: The `isLoggedIn` Check**

Now we can create our custom authentication middleware. This function will check `req.isAuthenticated()`, which is a method Passport adds to the `req` object.

```javascript
// File: middleware.js (snippet)

const Listing = require("./models/listing"); // We'll need this for 'isOwner' later
const Review = require("./models/review"); // And this for 'isReviewOwner'
// ... other imports ...

module.exports.isLoggedIn = (req, res, next) => {
	if (!req.isAuthenticated()) {
		// Is the user NOT authenticated?
		req.session.redirectUrl = req.originalUrl; // Store the URL they tried to visit
		req.flash("error", "You must be logged in to create a listing!"); // Flash a message
		return res.redirect("/login"); // Redirect to login page
	}
	next(); // If logged in, proceed to the next middleware/route handler
};

// This middleware saves the redirect URL from the session into res.locals
// So we can use it after successful login
module.exports.saveRedirectUrl = (req, res, next) => {
	if (req.session.redirectUrl) {
		res.locals.redirectUrl = req.session.redirectUrl;
	}
	next();
};
```

**Explanation**:

- `req.isAuthenticated()`: This is a powerful method provided by Passport. It returns `true` if a user is currently logged in, `false` otherwise.
- `if (!req.isAuthenticated())`: If the user is _not_ logged in, we perform a few actions:
  - `req.session.redirectUrl = req.originalUrl;`: We save the URL the user was trying to access (e.g., `/listings/new`) in their session. This way, after they successfully log in, we can redirect them back to where they wanted to go.
  - `req.flash("error", "...");`: We use our [flash messages (from Chapter 1)](01_express_application_core__app_js__.md) to tell the user _why_ they were redirected.
  - `return res.redirect("/login");`: We send them to the login page. The `return` is important because it stops the current function from executing further.
- `next();`: If `req.isAuthenticated()` is `true`, the user is logged in, so we call `next()` to allow the request to proceed to the next middleware or route handler.
- `saveRedirectUrl`: This simple middleware grabs the `redirectUrl` from the session and puts it into `res.locals`, making it easily accessible in our login route and EJS templates.

**d) `routes/user.js`: Handling Login/Signup**

Our user routes use `passport.authenticate` directly as middleware.

```javascript
// File: routes/user.js (snippet)

const express = require("express");
const router = express.Router();
// ... other imports ...
const passport = require("passport"); // Import Passport here too
const { saveRedirectUrl } = require("../middleware.js"); // Our custom middleware

// Route for logging in
router
	.route("/login")
	.get(userController.renderLoginForm) // Show the login form
	.post(
		saveRedirectUrl, // First, save the redirect URL if there is one
		passport.authenticate("local", {
			// Passport middleware to authenticate
			failureRedirect: "/login", // If login fails, redirect back to /login
			failureFlash: true, // And show a flash error message
		}),
		userController.login // If login succeeds, this function runs
	);

router.get("/logout", userController.logout); // Logout route
```

**Explanation**:

- `passport.authenticate("local", { ... })`: This is the core of our login process. When a `POST` request hits `/login`, Passport attempts to authenticate the user using the `local` strategy (username/password).
  - `failureRedirect: "/login"`: If the username/password combination is incorrect, Passport redirects the user back to the `/login` page.
  - `failureFlash: true`: It also sets a flash error message (e.g., "Invalid username or password.") which we display on the login page.
- `userController.login`: This function _only_ runs if `passport.authenticate` is successful. In our controller, it will then typically redirect the user to their intended page (using `res.locals.redirectUrl`) or a default dashboard.

**e) `routes/listing.js`: Protecting New Listing Creation**

Finally, we integrate `isLoggedIn` into the route for creating new listings.

```javascript
// File: routes/listing.js (snippet)

const express = require("express");
const router = express.Router();
// ... other imports ...
const { isLoggedIn, isOwner, validateListing } = require("../middleware.js"); // Import middleware
const upload = multer({ storage }); // For image uploads

// Route for creating a new listing (POST /listings)
router.route("/").post(
	isLoggedIn, // <-- HERE! First check if user is logged in
	upload.single("listing[image]"), // Process image upload
	validateListing, // Validate listing data (from Chapter 4)
	wrapAsync(listingController.createListing) // If all good, create the listing
);

// Route for showing the "New Listing" form
router.get("/new", isLoggedIn, listingController.renderNewFrom); // Also protect the form page
```

**Explanation**:

- Notice `isLoggedIn` is placed as the _first_ middleware for both `GET /listings/new` (the form) and `POST /listings` (submitting the form).
- If the user isn't logged in, `isLoggedIn` will redirect them to `/login` and stop the rest of the middleware chain (image upload, validation, controller logic) from running. This prevents unauthenticated users from even seeing the form or attempting to create a listing.

#### 3. Authorization: What Are You Allowed To Do? (Custom Middleware)

Authentication verifies _who you are_. Authorization verifies _what you're allowed to do_. For Wanderlust, this means:

- Only the owner of a listing can edit or delete it.
- Only the author of a review can delete it.

We implement this with custom middleware functions.

**a) `middleware.js`: `isOwner` Middleware**

This middleware checks if the currently logged-in user (`res.locals.currUser`) is the owner of the listing they are trying to modify.

```javascript
// File: middleware.js (snippet)

const Listing = require("./models/listing"); // Need to access the Listing model
// ... other imports ...

module.exports.isOwner = async (req, res, next) => {
	let { id } = req.params; // Get the listing ID from the URL
	let listing = await Listing.findById(id); // Find the listing in the database

	// Check if the listing exists AND if the owner's ID matches the current user's ID
	if (listing && !listing.owner._id.equals(res.locals.currUser._id)) {
		req.flash("error", "You are not the owner of this listing"); // Flash error
		return res.redirect(`/listings/${id}`); // Redirect back to the listing page
	}
	next(); // If owner, proceed
};
```

**Explanation**:

- `let { id } = req.params;`: We extract the listing's ID from the URL (e.g., in `/listings/123`, `id` would be `123`).
- `let listing = await Listing.findById(id);`: We fetch the full `Listing` document from our database using its ID. This is crucial because the `Listing` document contains the `owner._id` field.
- `if (listing && !listing.owner._id.equals(res.locals.currUser._id))`: This is the core authorization check.
  - `listing.owner._id`: This is the Mongoose `ObjectId` of the user who owns the listing.
  - `res.locals.currUser._id`: This is the Mongoose `ObjectId` of the currently logged-in user (set by Passport and passed to `res.locals` in `app.js`).
  - `.equals()`: We use Mongoose's `equals()` method to compare two `ObjectId`s. We don't use `==` or `===` directly, as ObjectIDs are complex objects, not simple strings or numbers.
  - If the IDs do _not_ match, it means the current user is _not_ the owner.
- If not the owner: Flash an error message and redirect them back to the listing's detail page.
- `next();`: If the user _is_ the owner, then `next()` is called, allowing them to proceed with the edit or delete operation.

**b) `middleware.js`: `isReviewOwner` Middleware**

This is very similar to `isOwner`, but it checks the author of a `Review`.

```javascript
// File: middleware.js (snippet)

// ... other imports ...
const Review = require("./models/review"); // Need to access the Review model

module.exports.isReviewOwner = async (req, res, next) => {
	let { id, reviewId } = req.params; // Get both listing ID (id) and review ID (reviewId)
	let review = await Review.findById(reviewId); // Find the review in the database

	// Check if the review exists AND if the author's ID matches the current user's ID
	if (review && !review.author._id.equals(res.locals.currUser._id)) {
		req.flash("error", "You are not the author of this review");
		return res.redirect(`/listings/${id}`);
	}
	next(); // If author, proceed
};
```

**Explanation**:

- The logic is almost identical to `isOwner`, but it fetches the `Review` document and compares `review.author._id` with `res.locals.currUser._id`.
- It takes both `id` (listing ID) and `reviewId` (review ID) from `req.params`. The `id` is needed for the redirect URL.

**c) `routes/listing.js`: Protecting Edit/Delete Actions**

Now we apply `isOwner` to the relevant listing routes:

```javascript
// File: routes/listing.js (snippet)

// ... other imports ...
const { isLoggedIn, isOwner, validateListing } = require("../middleware.js");

// Routes for specific listings (GET, PUT, DELETE /listings/:id)
router
	.route("/:id")
	.get(wrapAsync(listingController.showListing)) // Anyone can view a listing
	.put(
		isLoggedIn, // Must be logged in
		isOwner, // Must be the owner
		upload.single("listing[image]"),
		validateListing,
		wrapAsync(listingController.updateListing)
	)
	.delete(isLoggedIn, isOwner, wrapAsync(listingController.destroyListing)); // Must be logged in & owner

// Route for showing the edit form
router.get(
	"/:id/edit",
	isLoggedIn, // Must be logged in
	isOwner, // Must be the owner
	wrapAsync(listingController.editRenderForm)
);
```

**Explanation**:

- For `PUT /listings/:id` (updating a listing) and `DELETE /listings/:id` (deleting a listing), we apply _both_ `isLoggedIn` and `isOwner`.
- The order is important: `isLoggedIn` runs first. If the user isn't logged in, they're redirected. If they are logged in, `isOwner` runs next to verify their permissions. If both pass, the request proceeds to the controller logic.
- The `GET /listings/:id/edit` route is also protected because only the owner should be able to see the pre-filled edit form.

**d) `routes/review.js`: Protecting Review Deletion**

Similarly, for deleting reviews:

```javascript
// File: routes/review.js (snippet)

const express = require("express");
const router = express.Router({ mergeParams: true });
// ... other imports ...
const {
	validateReview,
	isLoggedIn,
	isReviewOwner,
} = require("../middleware.js");

// Route for deleting a specific review
router.delete(
	"/:reviewId",
	isLoggedIn, // Must be logged in
	isReviewOwner, // Must be the author of the review
	wrapAsync(reviewController.destroyReview)
);
```

**Explanation**:

- For `DELETE /listings/:id/reviews/:reviewId`, both `isLoggedIn` and `isReviewOwner` middleware are used to ensure only the authenticated author can delete their own review.

### How It All Works Together: A Security Check Journey

Let's trace what happens when a user tries to edit a listing they _don't_ own:

```mermaid
sequenceDiagram
    participant Browser
    participant ExpressRouter as routes/listing.js
    participant AuthMiddleware as middleware.js (isLoggedIn)
    participant AuthZMiddleware as middleware.js (isOwner)
    participant AppJS as app.js (Error Handler)

    Browser->>ExpressRouter: PUT /listings/123 (with edit data)
    ExpressRouter->>AuthMiddleware: Call isLoggedIn(req, res, next)

    alt User is NOT logged in
        AuthMiddleware->>Browser: Redirect to /login with flash message
        Note over Browser: User sees "You must be logged in!"
    else User IS logged in
        AuthMiddleware->>ExpressRouter: Calls next()
        ExpressRouter->>AuthZMiddleware: Call isOwner(req, res, next)
        AuthZMiddleware->>AuthZMiddleware: Fetches Listing 123 from DB
        AuthZMiddleware->>AuthZMiddleware: Compares listing.owner._id vs res.locals.currUser._id

        alt User IS NOT owner
            AuthZMiddleware->>Browser: Redirect to /listings/123 with flash message
            Note over Browser: User sees "You are not the owner!"
        else User IS owner
            AuthZMiddleware->>ExpressRouter: Calls next()
            ExpressRouter->>ExpressRouter: Continues to validateListing and Controller
            Note over ExpressRouter: Edit operation proceeds normally
        end
    end
```

**Step-by-step**:

1.  **User Attempts Action**: A user (who is logged in but is not the owner) tries to submit a form to edit Listing `123`. The browser sends a `PUT` request to `/listings/123`.
2.  **Express Route Receives**: Our `routes/listing.js` receives the request.
3.  **`isLoggedIn` Middleware Runs**: The `isLoggedIn` middleware is the first in the chain. It checks `req.isAuthenticated()`.
    - **If not logged in**: It redirects to `/login` with a flash message, and the process stops here.
    - **If logged in**: It calls `next()`.
4.  **`isOwner` Middleware Runs**: Since the user is logged in, the `isOwner` middleware runs next.
    - It fetches Listing `123` from the database.
    - It compares the `owner._id` of Listing `123` with `res.locals.currUser._id`.
    - **If not the owner**: It flashes an "You are not the owner" error and redirects the user back to `/listings/123`. The `return` statement stops the middleware chain.
    - **If the owner**: It calls `next()`, allowing the request to proceed.
5.  **Further Middleware/Controller**: If both `isLoggedIn` and `isOwner` pass, the request then proceeds to other middleware like `validateListing` (from [Chapter 4](04_joi_validation_schema_.md)) and finally to the `listingController.updateListing` function, knowing that the user is both identified and authorized.

### Conclusion

You've now mastered the essential concepts of **Authentication & Authorization Middleware** in our Wanderlust application! You've learned:

- **Authentication** (handled by Passport.js and `isLoggedIn`) verifies _who the user is_, ensuring only registered users can perform certain actions.
- **Authorization** (handled by custom middleware like `isOwner` and `isReviewOwner`) verifies _what the user is allowed to do_, preventing unauthorized modifications to data.
- How these middleware functions act as critical security checkpoints, running _before_ the main business logic to protect our application and its data.

By implementing these security measures, we make Wanderlust a safe and reliable platform for all travelers.

Next, we'll dive into the heart of our application's decision-making: the **Controllers (Business Logic)**, where all the actual work of fetching, creating, updating, and deleting data happens.

[Next Chapter: Controllers (Business Logic)](06_controllers__business_logic__.md)

---

<sub><sup>Generated by [AI Codebase Knowledge Builder](https://github.com/The-Pocket/Tutorial-Codebase-Knowledge).</sup></sub> <sub><sup>**References**: [[1]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/app.js), [[2]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/middleware.js), [[3]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/models/user.js), [[4]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/routes/listing.js), [[5]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/routes/review.js), [[6]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/routes/user.js)</sup></sub>
