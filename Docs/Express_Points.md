# Chapter 3: Express Routes (API Endpoints)

Welcome back, fellow Wanderluster! In our [previous chapter](02_mongoose_models__data_schema__.md), we explored **Mongoose Models**, which are like the blueprints that define _what kind of data_ our travel agency (Wanderlust) stores in its database – things like `Listing` details, `User` profiles, and `Review` comments.

Now that we know what our data _looks like_, the next big question is: **How do users interact with this data?** How does our server know what to do when someone wants to see all listings, add a new one, or log in?

This is where **Express Routes (API Endpoints)** come in! Think of them as the **"map" and "traffic controllers"** of our Wanderlust application. They define all the possible roads (URLs or endpoints) a user can travel on our website and what actions they can perform at each stop.

### What Problem Do Express Routes Solve?

Imagine Wanderlust is a huge city. A user might say:

- "Show me all the vacation rentals!" (They go to the "Listings" district.)
- "I want to add my own property!" (They go to the "New Listing" office.)
- "I need to log into my account." (They go to the "Login" station.)

How does our server know where to send these requests? How does it differentiate between "show all listings" and "show this _specific_ listing"?

Express Routes solve this by:

- **Mapping URLs to Actions:** Connecting a specific web address (like `/listings`) with a specific task (like "fetch all listings from the database").
- **Using HTTP Methods:** Understanding whether a request is meant to _get_ information, _create_ new information, _update_ existing information, or _delete_ information.
- **Organizing Logic:** Keeping related actions together in logical "departments" (files), so our `app.js` doesn't become a giant, messy file.

**Our Goal**: By the end of this chapter, you'll understand how Express Routes create the pathways in our Wanderlust application, directing user requests to the correct functions that perform the desired actions.

### Our First Use Case: Seeing All Wanderlust Listings

Let's focus on a common scenario: a user wants to browse all the amazing vacation rentals available on Wanderlust. When they visit `http://localhost:8282/listings` in their browser, we need our server to:

1.  Receive the request.
2.  Understand that it's asking for _all_ listings.
3.  Fetch the listing data from our database (using our [Mongoose Models (Data Schema)](02_mongoose_models__data_schema__.md)).
4.  Send back a web page showing all the listings.

Express Routes are the first step in making this happen!

### Breaking Down Express Routes

#### 1. URLs and HTTP Methods: The Request Language

Every time your browser talks to a web server, it uses a **URL** (Uniform Resource Locator - the address like `www.example.com/page`) and an **HTTP Method** (the _type_ of request).

The most common HTTP Methods are:

| HTTP Method | Purpose                   | Wanderlust Example                                                                |
| :---------- | :------------------------ | :-------------------------------------------------------------------------------- |
| `GET`       | **Retrieve** data (read). | See all listings (`/listings`), view one listing (`/listings/123`)                |
| `POST`      | **Create** new data.      | Add a new listing (`/listings`), submit a review (`/listings/123/reviews`)        |
| `PUT`       | **Update** existing data. | Change an existing listing (`/listings/123`)                                      |
| `DELETE`    | **Remove** existing data. | Remove a listing (`/listings/123`), delete a review (`/listings/123/reviews/456`) |

An Express Route combines a URL pattern and an HTTP Method. For example, `GET /listings` is a different route than `POST /listings`.

#### 2. The Express `Router`: Organizing Our Map

Imagine trying to put every single road and sign for an entire city onto one giant map! It would be impossible to read. That's why cities have separate maps for different districts or areas.

In Express, we use `express.Router()` to create mini-applications that are responsible for a specific set of related routes. This keeps our code organized. For Wanderlust, we have separate route files for:

- **Listings**: All actions related to vacation rentals.
- **Reviews**: All actions related to reviews for those rentals.
- **Users**: All actions related to user accounts (signup, login, logout).

Let's look at a very simplified version of our `routes/listing.js` file:

```javascript
// routes/listing.js (simplified)

const express = require("express");
const router = express.Router(); // Create a new 'mini-app' for listings

// Define a route for when someone sends a GET request to the path "/"
router.get("/", (req, res) => {
	// This is where we will eventually fetch all listings from the database
	// For now, let's just send a simple message
	res.send(
		"Hello from the Listings page! Here are all our amazing properties."
	);
});

module.exports = router; // Make this 'mini-app' available to our main app.js
```

**Explanation**:

- `const router = express.Router();`: This creates a special `router` object. It's like a small, independent Express application that can handle its own routes.
- `router.get("/", (req, res) => { ... });`: This defines a route. It says, "If someone sends a `GET` request to the root path (`/`) _of this router_, then run this function." The function takes `req` (the incoming request) and `res` (the response we'll send back).
- `res.send(...)`: This is how we send a response back to the browser.
- `module.exports = router;`: This line is crucial! It allows our main `app.js` file to "import" and use this `listingRouter`.

#### 3. Connecting Routers in `app.js`: The Master Map

Our main `app.js` file, which you learned about in [Chapter 1: Express Application Core (app.js)](01_express_application_core__app_js__.md), is like the master map. It needs to know about all these smaller, specialized route maps.

Here's how `app.js` connects our `listingRouter`:

```javascript
// app.js (snippet)

// ... other setup from Chapter 1 ...

const listingRouter = require("./routes/listing.js"); // Get our listings route map
// const reviewRouter = require("./routes/review.js"); // We'll get this later
// const userRouter = require("./routes/user.js");     // And this too

// Tell app.js: "If a URL starts with '/listings', send it to listingRouter!"
app.use("/listings", listingRouter);

// ... other app.use for other routers ...
```

**Explanation**:

- `const listingRouter = require("./routes/listing.js");`: This line imports the `router` object we exported from `routes/listing.js`.
- `app.use("/listings", listingRouter);`: This is the magic! It tells our main `app` (the server): "Any request that starts with `/listings` should be handled by the `listingRouter`."

**Putting it together**: When a user visits `http://localhost:8282/listings`, `app.js` receives the request. Because of `app.use("/listings", listingRouter);`, `app.js` passes the request to `listingRouter`. Inside `listingRouter`, the `router.get("/")` route matches, and its function is executed!

### How a Request for Listings Works (Step-by-Step)

Let's trace the journey of a request when a user wants to see all Wanderlust listings:

```mermaid
sequenceDiagram
    participant Browser
    participant AppJS as app.js (Main Server)
    participant ListingRouter as routes/listing.js
    participant ListingController as Controllers (Logic)
    participant MongoDB as Database

    Browser->>AppJS: GET /listings
    AppJS->>ListingRouter: "Hey, '/listings' path, you handle this!"
    ListingRouter->>ListingRouter: Matches router.get("/")
    ListingRouter->>ListingController: "Run the 'index' function!"
    Note over ListingController: (This is where the actual code to fetch listings lives)
    ListingController->>MongoDB: "Give me all listings!"
    MongoDB-->>ListingController: All listings data
    ListingController-->>ListingRouter: Rendered HTML for listings
    ListingRouter-->>AppJS: Final web page (HTML)
    AppJS-->>Browser: Sends back the web page
```

**Step-by-step**:

1.  **Browser Request**: Your web browser sends a `GET` request to `http://localhost:8282/listings`.
2.  **`app.js` Receives**: Our `app.js` file (the main server) receives this request. It might first run through some global middleware (as discussed in [Chapter 1](01_express_application_core__app_js__.md)).
3.  **`app.js` Delegates to `listingRouter`**: Based on `app.use("/listings", listingRouter);`, `app.js` sees that the URL starts with `/listings` and hands off the request to the `listingRouter`.
4.  **`listingRouter` Matches Route**: Inside `listingRouter`, it looks for a route that matches `GET /`. It finds `router.get("/", ...)`.
5.  **`listingRouter` Calls Controller**: The route then calls a specific function, typically located in a [Controllers (Business Logic)](06_controllers__business_logic__.md) file (like `listingController.index` in our actual code). This function contains the detailed instructions for fetching listings.
6.  **Controller Interacts with Database**: The controller function uses our [Mongoose Models (Data Schema)](02_mongoose_models__data_schema__.md) to communicate with our MongoDB database and retrieve all listing data.
7.  **Controller Prepares Response**: Once the data is retrieved, the controller processes it and prepares the final response (often by rendering an [EJS Views (Frontend Templates)](07_ejs_views__frontend_templates__.md)).
8.  **Response Back to Browser**: This prepared response travels back through `listingRouter` and `app.js` until it reaches your browser, displaying the Wanderlust listings page!

### Exploring Wanderlust's Route Files

Our Wanderlust project uses three main route files to keep everything organized:

#### 1. `routes/listing.js`: Managing Vacation Rentals

This file handles all operations related to our `Listing` [Mongoose Model](02_mongoose_models__data_schema__.md).

```javascript
// routes/listing.js (simplified actual code)

const express = require("express");
const router = express.Router();
const listingController = require("../controllers/listing.js"); // Our business logic

// Combine routes for the same path using router.route()
router
	.route("/")
	.get(listingController.index) // Shows ALL listings (GET /listings)
	.post(listingController.createListing); // Creates a NEW listing (POST /listings)

// Route to show the form for creating a new listing
router.get("/new", listingController.renderNewFrom); // GET /listings/new

// Combine routes for operations on a specific listing
router
	.route("/:id") // The ':id' is a placeholder for a specific listing's ID
	.get(listingController.showListing) // Shows ONE specific listing (GET /listings/:id)
	.put(listingController.updateListing) // Updates ONE specific listing (PUT /listings/:id)
	.delete(listingController.destroyListing); // Deletes ONE specific listing (DELETE /listings/:id)

// Route to show the form for editing an existing listing
router.get("/:id/edit", listingController.editRenderForm); // GET /listings/:id/edit

module.exports = router;
```

**Explanation**:

- `router.route("/")`: This is a handy Express feature that allows us to group routes that share the same URL path (`/` relative to the base path `app.use("/listings", ...)`) but use different HTTP methods.
- `.get(listingController.index)`: This connects a `GET` request to the `/listings` path with the `index` function from `listingController`. The `index` function (in [Controllers (Business Logic)](06_controllers__business_logic__.md)) is responsible for fetching and displaying all listings.
- `/:id`: This is a **route parameter**. It means that whatever comes after `/listings/` in the URL (e.g., `12345` in `/listings/12345`) will be captured as a variable named `id` that we can use in our controller functions to find that specific listing.
- `listingController.index`, `listingController.createListing`, etc., are the actual functions that contain the specific business logic for each action. We'll dive into these in [Chapter 6: Controllers (Business Logic)](06_controllers__business_logic__.md).

#### 2. `routes/review.js`: Managing Listing Reviews

This file handles actions related to reviews for a specific listing.

```javascript
// routes/review.js (simplified actual code)

const express = require("express");
// IMPORTANT: { mergeParams: true } allows us to access parameters from parent routes
const router = express.Router({ mergeParams: true });
const reviewController = require("../controllers/review.js"); // Our review logic

// Route to add a new review to a listing
router.post("/", reviewController.createReview); // POST /listings/:id/reviews

// Route to delete a specific review
router.delete("/:reviewId", reviewController.destroyReview); // DELETE /listings/:id/reviews/:reviewId

module.exports = router;
```

**Explanation**:

- `const router = express.Router({ mergeParams: true });`: This is crucial for `reviewRouter`! Remember how `app.js` connects it: `app.use("/listings/:id/reviews", reviewRouter);`. This means the `reviewRouter`'s base path _itself_ contains a parameter (`:id`). `mergeParams: true` allows the `reviewRouter` to access that `id` from the parent route, so it knows _which listing_ the review belongs to.
- `router.post("/")`: Because of `app.use("/listings/:id/reviews", ...)`, this route handles `POST /listings/:id/reviews` (to add a new review).
- `/:reviewId`: Similar to `:id` for listings, this captures the ID of a specific review.

#### 3. `routes/user.js`: Managing User Accounts

This file handles user-related actions like signup, login, and logout.

```javascript
// routes/user.js (simplified actual code)

const express = require("express");
const router = express.Router();
const userController = require("../controllers/users.js"); // Our user logic
const passport = require("passport"); // For user authentication

// Combine routes for signup forms and processing
router
	.route("/signup")
	.get(userController.renderSignupForm) // GET /signup (show form)
	.post(userController.signup); // POST /signup (process new user)

// Combine routes for login forms and processing
router
	.route("/login")
	.get(userController.renderLoginForm) // GET /login (show form)
	.post(
		passport.authenticate("local", {
			/* ...options... */
		}), // Use Passport for authentication
		userController.login // Login the user
	);

// Route for logging out
router.get("/logout", userController.logout); // GET /logout

module.exports = router;
```

**Explanation**:

- This router is mounted at the root path (`/`) in `app.js` (`app.use("/", userRouter);`). So, `router.route("/signup")` corresponds to `GET /signup` and `POST /signup`.
- `passport.authenticate("local", ...)`: This is an example of **middleware** (which we'll cover more in [Chapter 5: Authentication & Authorization Middleware](05_authentication___authorization_middleware_.md)). It runs _before_ our `userController.login` function to verify the user's credentials.

### Conclusion

You've now uncovered the **Express Routes (API Endpoints)** that form the "map" of our Wanderlust application! We've seen how:

- Routes combine URLs and HTTP methods to define specific actions.
- `express.Router()` helps us organize our routes into logical, manageable files.
- `app.js` acts as the master map, connecting these individual route maps.
- Routes ultimately direct requests to specific controller functions that perform the business logic.

Understanding routes is fundamental to knowing how any web application responds to user interactions. But before our controller functions can dive into their main tasks, we often need to ensure the incoming data is valid and safe. This is where **Joi Validation Schema** comes in, which we'll explore in our next chapter!

[Next Chapter: Joi Validation Schema](04_joi_validation_schema_.md)

---

<sub><sup>Generated by [AI Codebase Knowledge Builder](https://github.com/The-Pocket/Tutorial-Codebase-Knowledge).</sup></sub> <sub><sup>**References**: [[1]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/routes/listing.js), [[2]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/routes/review.js), [[3]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/routes/user.js)</sup></sub>
