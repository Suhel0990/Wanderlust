# Chapter 6: Controllers (Business Logic)

Welcome back, future Wanderlust architect! In our [previous chapter](05_authentication___authorization_middleware_.md), we armed our application with **Authentication & Authorization Middleware**, ensuring that only the right people can perform specific actions. We learned how [Express Routes (API Endpoints)](03_express_routes__api_endpoints__.md) act as the "map" for requests, and middleware acts as "checkpoints" to validate data and user permissions.

Now, imagine a request has successfully navigated the map and passed all the security checks. What happens next? Who actually _does_ the work? Who fetches all the listings from the database, creates a new one, updates an existing one, or processes a user login?

This is where **Controllers (Business Logic)** come in! Think of controllers as the **"engine room" or "command center"** of our application. Once a request is approved, the controller takes charge, executing all the necessary steps to fulfill that request. This is where the core "business logic" lives – the specific actions that define what our Wanderlust application _does_.

### What Problem Do Controllers Solve?

Imagine our Wanderlust travel agency. A client (web request) comes in and says: "Show me all available vacation homes!"

- The receptionist (`app.js`) directs them to the "Listings Department" (`routes/listing.js`).
- The security guards (`middleware.js`) check if they're allowed to browse.
- Now, who actually goes to the filing cabinet (database) to pull out all the listing brochures, organizes them, and presents them nicely? That's the **Controller**!

Controllers solve the problem of _what to do_ with a valid request by:

1.  **Interacting with Models**: They are the primary interface for talking to our database, using our [Mongoose Models (Data Schema)](02_mongoose_models__data_schema__.md) to `find`, `create`, `update`, or `delete` data.
2.  **Processing Data**: They might perform computations or transform data received from the user or the database.
3.  **Preparing Responses**: They decide what to send back to the user, often by rendering an [EJS Views (Frontend Templates)](07_ejs_views__frontend_templates__.md) with dynamic data, or redirecting the user to another page.
4.  **Organizing Logic**: They keep the actual work separate from routes and middleware, making our code cleaner and easier to manage.

**Our Goal**: By the end of this chapter, you'll understand how Controller functions serve as the workhorses of our Wanderlust application, translating user requests into concrete actions that interact with our database and prepare dynamic responses.

### Our First Use Case: Displaying All Listings

Let's revisit our common scenario: a user wants to see all the amazing vacation rentals on Wanderlust. When they navigate to `/listings`, after passing through our [Express Routes](03_express_routes__api_endpoints__.md) and any middleware, the request lands on a controller function whose job is to:

1.  Fetch _all_ `Listing` documents from our MongoDB database.
2.  Pass this data to an EJS template.
3.  Render that template into an HTML page and send it back to the user.

This is a perfect task for a controller!

### Breaking Down Controllers

Controller functions are essentially JavaScript functions that our [Express Routes](03_express_routes__api_endpoints__.md) call. They always receive `req` (request), `res` (response), and `next` (next middleware/error handler) as arguments.

#### 1. Controller Functions: The Action Takers

We organize our controller functions into separate files, usually in a `controllers` folder, mirroring our route structure (e.g., `controllers/listing.js` for listing-related actions).

Let's look at the `index` function from `controllers/listing.js`, which handles displaying all listings:

```javascript
// File: controllers/listing.js (simplified)

const Listing = require("../models/listing"); // Import our Listing Mongoose Model

module.exports.index = async (req, res) => {
	// 1. Interact with the Mongoose Model to fetch data
	const allListings = await Listing.find({}); // Find all listings in the database

	// 2. Prepare the response: Render an EJS template with the fetched data
	res.render("listings/index.ejs", { allListings });
};
```

**Explanation**:

- `const Listing = require("../models/listing");`: We import our `Listing` [Mongoose Model (Data Schema)](02_mongoose_models__data_schema__.md). This gives us the tools to talk to the `listings` collection in our database.
- `module.exports.index = async (req, res) => { ... };`: This defines an asynchronous function named `index` and makes it available to other files (like our `routes/listing.js`).
  - `async`: Because database operations take time, we mark this function as `async` so we can use `await`.
  - `req`: The incoming request object. Contains details like URL parameters, form data, or logged-in user info (`req.user`).
  - `res`: The response object. We use this to send back information to the user (e.g., `res.render()` to send a webpage, `res.redirect()` to send them to another URL).
- `const allListings = await Listing.find({});`: This is the core business logic!
  - `Listing.find({})`: This tells our `Listing` Model to go to the database and find _all_ documents (records) in the `listings` collection. The `{}` means "no specific filter, find everything."
  - `await`: We pause the execution of this function until the database finishes finding and sending back the listings.
  - `allListings`: Once the database responds, the fetched listings are stored in this variable.
- `res.render("listings/index.ejs", { allListings });`:
  - `res.render()`: This method tells Express to render an [EJS View (Frontend Templates)](07_ejs_views__frontend_templates__.md).
  - `"listings/index.ejs"`: This is the path to our EJS template file (relative to the `views` directory we configured in `app.js`).
  - `{ allListings }`: We pass the `allListings` data to the EJS template. Inside `index.ejs`, we can now access this data using a variable named `allListings` to display each listing.

#### 2. The `req` and `res` Objects in Controllers

These two objects are central to every controller function:

- **`req` (Request Object)**: Contains all information about the incoming client request.

  - `req.params`: URL parameters (e.g., `id` in `/listings/:id`).
  - `req.body`: Data submitted in forms (e.g., new listing details).
  - `req.user`: The currently logged-in user (thanks to Passport.js and [Authentication & Authorization Middleware](05_authentication___authorization_middleware_.md)).
  - `req.flash()`: Used to retrieve [flash messages](01_express_application_core__app_js__.md).

- **`res` (Response Object)**: Used to send a response back to the client.
  - `res.render("template.ejs", { data })`: Renders an EJS template with data.
  - `res.redirect("/some/path")`: Redirects the client to a different URL.
  - `res.send("Hello")`: Sends a simple text response.
  - `res.status(404).send("Not Found")`: Sets the HTTP status code and sends a response.
  - `res.locals`: Contains variables available to all templates (e.g., `res.locals.currUser`).

#### 3. Error Handling with `wrapAsync`

Many controller functions involve asynchronous operations (like database calls) that can fail. To avoid repeating `try-catch` blocks everywhere, our project uses a utility called `wrapAsync`. This utility (from [Error Handling Utilities](08_error_handling_utilities_.md)) catches errors from `async` functions and automatically passes them to our global error handling middleware in `app.js`.

So, in our `routes` files, you'll often see controller functions wrapped like this:

```javascript
// File: routes/listing.js (snippet)

const wrapAsync = require("../utils/wrapAsync"); // Import our error-handling utility
const listingController = require("../controllers/listing.js");

router
	.route("/")
	.get(wrapAsync(listingController.index)) // Wrap the controller function
	.post(/* ...middleware... */ wrapAsync(listingController.createListing));
```

**Explanation**:

- When a request comes in, `wrapAsync` calls `listingController.index`. If `index` throws an error (e.g., database connection fails), `wrapAsync` catches it and calls `next(error)`, which then triggers our application-wide error handling. This keeps our controller code cleaner, as it doesn't need its own `try-catch` blocks unless it's for very specific, local error handling.

### How it All Works Together: A Request's Journey to the Controller

Let's trace the journey of a request for `/listings` all the way to the controller and back:

```mermaid
sequenceDiagram
    participant Browser
    participant ExpressRouter as routes/listing.js
    participant Controller as controllers/listing.js
    participant ListingModel as Listing Model
    participant MongoDB as Database

    Browser->>ExpressRouter: GET /listings
    Note over ExpressRouter: Checks for middleware (isLoggedIn, etc.)
    ExpressRouter->>Controller: Calls wrapAsync(listingController.index)
    Controller->>ListingModel: Listing.find({})
    ListingModel->>MongoDB: Find all listings
    MongoDB-->>ListingModel: Returns all listing data
    ListingModel-->>Controller: Passes data (allListings)
    Controller->>Controller: Prepares response (res.render("index.ejs", { allListings }))
    Controller-->>ExpressRouter: Returns rendered HTML
    ExpressRouter-->>Browser: Sends HTML page to user
```

**Step-by-step**:

1.  **Browser Request**: The user's browser sends a `GET` request to `/listings`.
2.  **Express Router (and Middleware)**: The request is received by our `app.js`, then passed to `routes/listing.js`. Any relevant middleware (like `isLoggedIn` if we had it for this route) would run here.
3.  **Controller Invocation**: The route definition (`router.get("/", wrapAsync(listingController.index))`) then calls our `listingController.index` function (wrapped in `wrapAsync`).
4.  **Database Interaction**: Inside `listingController.index`, `Listing.find({})` is called, using our `Listing` [Mongoose Model](02_mongoose_models__data_schema__.md) to query the `MongoDB` database.
5.  **Data Retrieval**: The database responds with all the listing data, which is then passed back to our controller.
6.  **Response Preparation**: The controller then takes this data and uses `res.render("listings/index.ejs", { allListings })` to generate the HTML page.
7.  **Response Sent**: The rendered HTML page is sent back through the Express router and ultimately to the user's browser, displaying all the vacation listings.

### Exploring Wanderlust's Controller Files

Our Wanderlust project organizes its business logic into three main controller files:

#### 1. `controllers/listing.js`: Handling Listing Operations

This file contains functions for all actions related to our vacation rentals.

```javascript
// File: controllers/listing.js (simplified)

const Listing = require("../models/listing"); // Our Mongoose Model

module.exports.index = async (req, res) => {
	const allListings = await Listing.find({});
	res.render("listings/index.ejs", { allListings });
};

module.exports.createListing = async (req, res) => {
	// req.body.listing contains form data (validated by Joi!)
	let url = req.file.path; // Image URL from upload
	let filename = req.file.filename; // Image filename
	const newListing = new Listing(req.body.listing);
	newListing.owner = req.user._id; // Set owner to current logged-in user
	newListing.image = { url, filename }; // Store image info
	await newListing.save(); // Save to DB
	req.flash("success", "New Listing Created!");
	res.redirect("/listings");
};

module.exports.showListing = async (req, res) => {
	let { id } = req.params; // Get listing ID from URL
	const listing = await Listing.findById(id) // Find listing by ID
		.populate({ path: "reviews", populate: { path: "author" } }) // Get reviews and their authors
		.populate("owner"); // Get the owner details
	if (!listing) {
		// If listing not found
		req.flash("error", "Listing You Requested Does not Exists");
		return res.redirect("/listings");
	}
	res.render("listings/show.ejs", { listing });
};

module.exports.updateListing = async (req, res) => {
	let { id } = req.params;
	let listing = await Listing.findByIdAndUpdate(id, { ...req.body.listing }); // Update listing data
	if (typeof req.file !== "undefined") {
		// If a new image was uploaded
		let url = req.file.path;
		let filename = req.file.filename;
		listing.image = { url, filename };
		await listing.save();
	}
	req.flash("success", "Listing Updated..!");
	res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
	let { id } = req.params;
	await Listing.findByIdAndDelete(id); // Delete listing (and its reviews via post-middleware)
	req.flash("success", "Listing Deleted..!");
	res.redirect("/listings");
};
```

**Explanation (key patterns)**:

- **`index`**: Fetches all (`find({})`), renders a list.
- **`createListing`**: Creates a `new Listing` with `req.body.listing` (the form data), sets the `owner` from `req.user`, saves it (`await newListing.save()`), flashes a message, and redirects.
- **`showListing`**: Gets `id` from `req.params`, finds one listing (`findById(id)`), uses `populate` to load related `reviews` and `owner` data from other [Mongoose Models](02_mongoose_models__data_schema__.md), and renders a detailed view. It includes an error check (`if (!listing)`) and redirect if the listing isn't found.
- **`updateListing`**: Gets `id` from `req.params`, updates the existing listing (`findByIdAndUpdate`), handles new image uploads, and redirects.
- **`destroyListing`**: Gets `id` from `req.params`, deletes the listing (`findByIdAndDelete`), and redirects. Remember from [Chapter 2: Mongoose Models](02_mongoose_models__data_schema__.md) that deleting a listing also triggers a "cascading delete" for its reviews!

#### 2. `controllers/review.js`: Handling Review Operations

This file manages functions for adding and deleting reviews.

```javascript
// File: controllers/review.js (simplified)

const Listing = require("../models/listing");
const Review = require("../models/review");

module.exports.createReview = async (req, res) => {
	let listing = await Listing.findById(req.params.id); // Find the listing to add review to
	let newReview = new Review(req.body.review); // Create a new review from form data
	newReview.author = req.user._id; // Set the author of the review to current user
	await newReview.save(); // Save the new review
	listing.reviews.push(newReview); // Add the review to the listing's 'reviews' array
	await listing.save(); // Save the updated listing
	req.flash("success", "New Review Created!");
	res.redirect(`/listings/${listing._id}`);
};

module.exports.destroyReview = async (req, res) => {
	let { id, reviewId } = req.params; // Get listing ID (id) and review ID (reviewId)
	await Listing.findByIdAndUpdate(id, { $pull: { reviews: reviewId } }); // Remove review ID from listing's array
	await Review.findByIdAndDelete(reviewId); // Delete the review document itself
	req.flash("success", "Review  Deleted..!");
	res.redirect(`/listings/${id}`);
};
```

**Explanation**:

- **`createReview`**: Finds the parent `Listing`, creates a `new Review`, sets its `author` from `req.user`, saves the review, _and then_ pushes the `newReview` into the `reviews` array of the `listing` before saving the updated `listing`. This correctly links the review to the listing.
- **`destroyReview`**: Removes the `reviewId` from the `reviews` array of the `Listing` using `$pull`, and then deletes the `Review` document itself.

#### 3. `controllers/users.js`: Handling User Account Operations

This file contains functions for user registration, login, and logout.

```javascript
// File: controllers/users.js (simplified)

const User = require("../models/user"); // Our User Mongoose Model

module.exports.signup = async (req, res) => {
	try {
		let { username, email, password } = req.body;
		const newUser = new User({ username, email });
		// User.register is provided by passport-local-mongoose
		const registeredUser = await User.register(newUser, password);
		req.login(registeredUser, (err) => {
			// Automatically log in the new user
			if (err) {
				return next(err);
			}
			req.flash("success", "Welcome to Wanderlust");
			res.redirect("/listings");
		});
	} catch (e) {
		req.flash("error", e.message); // Show error if signup fails (e.g., username taken)
		res.redirect("/signup");
	}
};

module.exports.login = async (req, res) => {
	req.flash("success", "Welcome back to Wanderlust..!");
	// res.locals.redirectUrl holds the URL user tried to access before login
	let redirectUrl = res.locals.redirectUrl || "/listings";
	res.redirect(redirectUrl);
};

module.exports.logout = (req, res, next) => {
	req.logOut((err) => {
		// req.logOut is provided by Passport
		if (err) {
			return next(err);
		}
		req.flash("success", "your are logged out!");
		res.redirect("/listings");
	});
};
```

**Explanation**:

- **`signup`**: Uses `User.register()` (provided by `passport-local-mongoose`) to securely create a new user with `username`, `email`, and `password`. It then automatically logs the user in (`req.login()`) and redirects them.
- **`login`**: This function only runs if `passport.authenticate` (from `routes/user.js`) successfully verifies credentials. It then flashes a welcome message and redirects the user to their original intended page (from `res.locals.redirectUrl`) or `/listings`.
- **`logout`**: Uses `req.logOut()` (provided by Passport) to terminate the user's session, flashes a message, and redirects.

### Conclusion

You've now explored **Controllers (Business Logic)**, the heart of our Wanderlust application's actions! You've learned:

- Controllers are the "doers" that execute the core business logic.
- They interact with [Mongoose Models (Data Schema)](02_mongoose_models__data_schema__.md) to perform database operations (fetch, create, update, delete).
- They use the `req` object for input and the `res` object to send back responses (like rendering [EJS Views (Frontend Templates)](07_ejs_views__frontend_templates__.md) or redirecting).
- `wrapAsync` helps manage errors in `async` controller functions, passing them to our [Error Handling Utilities](08_error_handling_utilities_.md).

With controllers now in place, our application can perform all its necessary functions. But how do we actually show this data to the user in a beautiful, dynamic way? That's where our next chapter comes in: **EJS Views (Frontend Templates)**.

[Next Chapter: EJS Views (Frontend Templates)](07_ejs_views__frontend_templates__.md)

---

<sub><sup>Generated by [AI Codebase Knowledge Builder](https://github.com/The-Pocket/Tutorial-Codebase-Knowledge).</sup></sub> <sub><sup>**References**: [[1]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/controllers/listing.js), [[2]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/controllers/review.js), [[3]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/controllers/users.js)</sup></sub>
