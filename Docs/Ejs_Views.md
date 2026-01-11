# Chapter 7: EJS Views (Frontend Templates)

Welcome back, future Wanderlust designer! In our [previous chapter](06_controllers__business_logic__.md), we explored **Controllers**, the "engine room" of our application that processes requests, talks to the database, and prepares data. For example, our `listingController.index` function fetches all the amazing vacation rentals from our database.

But here's a crucial question: **How does all that data actually get presented to the user in their web browser?** How do we turn a list of `Listing` objects from our database into a beautiful, interactive web page with images, prices, and descriptions?

This is where **EJS Views (Frontend Templates)** come in! Think of EJS as our **master painter or architect** who takes the raw data prepared by the controllers and, using a blueprint, constructs the stunning visual web pages that users interact with. These files combine static HTML with dynamic data to create the "face" of our Wanderlust application.

### What Problem Do EJS Views Solve?

Imagine your controller has fetched a list of 100 vacation listings. Each listing has a title, description, image, price, and location.

- If we just sent this raw data (like a plain JSON object) to the user, it would be unreadable and ugly.
- If we tried to write a separate, static HTML file for _every single listing_, it would be a maintenance nightmare (what if we change the page layout?).
- We need a way to **dynamically generate HTML** – to create one HTML structure that can be "filled in" with different data for each listing or page.

**EJS Views solve this by:**

1.  **Mixing HTML with Data**: They allow us to write standard HTML but embed special code snippets to insert dynamic data (like listing titles or prices) directly into the page.
2.  **Creating Reusable Layouts**: We can define a common layout (header, navigation, footer) that all our pages share, ensuring a consistent look and feel without repeating code.
3.  **Generating Interactive Pages**: They make it possible to display unique content for different pages (like a specific listing's details, a signup form, or an error message) using the same underlying template system.

**Our Goal**: By the end of this chapter, you'll understand how EJS views take dynamic data from our controllers and transform it into the user-friendly web pages you see on Wanderlust.

### Our First Use Case: Displaying All Wanderlust Listings

Let's focus on the scenario where a user wants to browse all the vacation rentals. When the `listingController.index` (from [Chapter 6: Controllers](06_controllers__business_logic__.md)) finishes its job, it calls `res.render("listings/index.ejs", { allListings });`.

This means our EJS view, `listings/index.ejs`, needs to:

1.  Receive the `allListings` data.
2.  Loop through each listing in `allListings`.
3.  For each listing, display its title, image, and price within a nice card layout.
4.  Also include a common header (navigation bar) and footer.

EJS is perfectly designed for this!

### Breaking Down EJS Views

EJS stands for "Embedded JavaScript." This means you write mostly HTML, but you can "embed" JavaScript code directly into it using special tags.

#### 1. EJS Setup in `app.js`: Telling Express to Use EJS

First, our [Express Application Core (app.js)](01_express_application_core__app_js__.md) needs to know that we're using EJS and where to find our view files.

```javascript
// app.js (snippet)

// ... other imports ...
const path = require("path");
const ejsMate = require("ejs-mate"); // For using layouts

app.set("view engine", "ejs"); // Tell Express we use EJS
app.set("views", path.join(__dirname, "views")); // Tell Express where to find our .ejs files
app.engine("ejs", ejsMate); // Use ejs-mate for layout support
// ... other configurations ...
```

**Explanation**:

- `app.set("view engine", "ejs");`: This line is the fundamental instruction to Express: "Whenever I tell you to `res.render()` a page, use EJS to process that file."
- `app.set("views", path.join(__dirname, "views"));`: This tells Express that all our `.ejs` template files are located in the `views` folder relative to `app.js`. So, `res.render("listings/index.ejs")` will look for `views/listings/index.ejs`.
- `app.engine("ejs", ejsMate);`: This integrates `ejs-mate`, a powerful extension that allows us to define common layouts (like `boilerplate.ejs`) that multiple views can share.

#### 2. EJS Syntax: Mixing HTML and JavaScript

EJS uses specific tags to embed JavaScript:

| EJS Tag      | Purpose                                                                                                                     | Example                                                             | Output (if `name = "Alice"`)                                                |
| :----------- | :-------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------ | :-------------------------------------------------------------------------- |
| `<%= ... %>` | **Output a variable (HTML escaped)**. Safest for displaying user data.                                                      | `<h1>Welcome, <%= name %>!</h1>`                                    | `<h1>Welcome, Alice!</h1>`                                                  |
| `<%- ... %>` | **Output a variable (RAW HTML, unescaped)**. Use carefully, typically for including other EJS files or HTML that you trust. | `<%- body %>` (for layouts), `<%- include("../includes/navbar") %>` | Inserts the raw content without converting special characters.              |
| `<% ... %>`  | **Execute JavaScript code**. Does not output anything directly.                                                             | `<% if (isLoggedIn) { %> ... <% } %>`                               | Runs the `if` statement, but no direct HTML is produced by this tag itself. |

#### 3. Layouts with `boilerplate.ejs`: The Consistent Frame

Most web applications have a consistent look across pages: a common header (with a logo and navigation), a footer, and the main content area in between. Instead of repeating this HTML in every single `.ejs` file, we use a **layout**.

In Wanderlust, `views/layouts/boilerplate.ejs` serves as our main layout:

```ejs
<!-- views/layouts/boilerplate.ejs (simplified) -->
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Wanderlust</title>
    <link rel="stylesheet" href="/css/style.css" />
    <!-- ... Bootstrap and other CSS links ... -->
  </head>
  <body>
    <%- include("../includes/navbar.ejs") %> <!-- Include the navigation bar -->
    <div class="container">
       <%- include("../includes/flash.ejs") %> <!-- Include flash messages -->
      <%- body -%>                             <!-- THIS IS WHERE PAGE-SPECIFIC CONTENT GOES -->
    </div>
    <%- include("../includes/footer.ejs") %> <!-- Include the footer -->
    <!-- ... Bootstrap and other JS scripts ... -->
  </body>
</html>
```

**Explanation**:

- `<% layout("/layouts/boilerplate") -%>`: This line (seen at the top of other EJS files like `index.ejs`) is the `ejs-mate` magic. It tells EJS: "Use `boilerplate.ejs` as my wrapper, and insert _my_ content where `<%- body -%>` is placed."
- `<%- include("../includes/navbar.ejs") %>`: This uses the `<%- include(...) %>` tag to pull in content from another EJS file (a "partial"). This is how we reuse components like our navigation bar (`navbar.ejs`).
- `<%- body -%>`: This is the placeholder. When you render `listings/index.ejs`, all the HTML and EJS code _from_ `index.ejs` will be injected right here, into the `boilerplate.ejs` layout.
- `<%- include("../includes/flash.ejs") %>`: This pulls in a special partial that displays any temporary success or error messages (called "flash messages") that might be stored in `res.locals` by our [app.js](01_express_application_core__app_js__.md) and [Authentication & Authorization Middleware](05_authentication___authorization_middleware__.md).

#### 4. Partials/Includes: Reusable Components (`navbar.ejs`, `flash.ejs`, `footer.ejs`)

To keep our code DRY (Don't Repeat Yourself), we break down common elements into smaller, reusable EJS files called **partials** or **includes**.

- **`views/includes/navbar.ejs`**:

  ```ejs
  <!-- views/includes/navbar.ejs (simplified) -->
  <nav class="navbar navbar-expand-md ...">
      <a class="navbar-brand" href="/listings">Wanderlust</a>
      <div class="navbar-nav ms-auto">
          <a class="nav-link" href="/listings/new">Airbnb Your home</a>
          <% if(!currUser) {%>
          <a class="nav-link" href="/signup"><b>Signup</b></a>
          <a class="nav-link" href="/login"><b>Login</b></a>
          <% } %> <% if(currUser) {%>
          <a class="nav-link" href="/logout"><b>LogOut</b></a>
          <% } %>
      </div>
  </nav>
  ```

  **Explanation**:

  - This file contains the HTML for our navigation bar.
  - `<% if(!currUser) {%> ... <% } %>`: Here's an example of an EJS `if` statement. If `currUser` (which is made available by `app.js` via `res.locals.currUser` - see [Chapter 1](01_express_application_core__app_js__.md) and [Chapter 5](05_authentication___authorization_middleware__.md)) is _not_ present (meaning no one is logged in), it shows "Signup" and "Login" links.
  - If `currUser` _is_ present (user is logged in), it shows the "LogOut" link. This demonstrates how EJS dynamically changes the UI based on user state.

- **`views/includes/flash.ejs`**:

  ```ejs
  <!-- views/includes/flash.ejs (simplified) -->
  <% if(success && success.length){%>
  <div class="alert alert-success alert-dismissible fade show col-6 offset-3" role="alert">
      <%= success %>
      <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  </div>
  <% } %>

  <% if(error && error.length){%>
  <div class="alert alert-danger alert-dismissible fade show col-6 offset-3" role="alert">
      <%= error %>
      <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  </div>
  <% } %>
  ```

  **Explanation**: This partial checks if there are any `success` or `error` flash messages (also available through `res.locals` from [Chapter 1](01_express_application_core__app_js__.md)). If so, it displays them nicely using Bootstrap alerts.

#### 5. Page-Specific Views: Filling in the Content

Now, let's look at a page-specific view, like `views/listings/index.ejs`, which displays all listings:

```ejs
<!-- views/listings/index.ejs (simplified) -->
<% layout("/layouts/boilerplate") -%> <!-- Use the boilerplate layout -->

<body>
	<div class="row row-cols-lg-3 row-cols-md-3 row-cols-sm-1 mt-3">
		<% for(let listing of allListings) { %> <!-- Loop through each listing -->
		<a href="/listings/<%= listing._id %>" class="listing-link">
			<div class="card col listing-card">
				<img src="<%= listing.image.url %>" class="card-img-top" alt="listing_image"/>
				<div class="card-body">
					<p class="card-text">
						<b><%= listing.title %></b> <br />
						&#8377; <%= listing.price.toLocaleString("en-IN")%> /night
					</p>
				</div>
			</div>
		</a>
		<% } %>
	</div>
</body>
```

**Explanation**:

- `<% layout("/layouts/boilerplate") -%>`: This tells `ejs-mate` to wrap this content in our `boilerplate.ejs` layout.
- `<% for(let listing of allListings) { %> ... <% } %>`: This is a JavaScript `for...of` loop embedded in EJS. It iterates over the `allListings` array (which was passed from the controller via `res.render`).
- `<%= listing._id %>`, `<%= listing.image.url %>`, `<%= listing.title %>`, `<%= listing.price.toLocaleString("en-IN")%>`: Inside the loop, for _each_ `listing`, we use `<%= ... %>` to dynamically insert its properties into the HTML. `listing._id` is used to create a link to the detailed page for that specific listing. `toLocaleString()` is a JavaScript method to format the price nicely.

### How It All Works Together: From Data to Display

Let's trace how a request for `/listings` results in a beautiful web page:

```mermaid
sequenceDiagram
    participant Browser
    participant ExpressRouter as routes/listing.js
    participant Controller as controllers/listing.js
    participant EJS as EJS View Engine
    participant Layout as views/layouts/boilerplate.ejs
    participant IndexView as views/listings/index.ejs
    participant NavbarPartial as views/includes/navbar.ejs
    participant FooterPartial as views/includes/footer.ejs

    Browser->>ExpressRouter: GET /listings
    ExpressRouter->>Controller: Calls listingController.index()
    Controller->>Controller: Fetches allListings from DB
    Controller->>EJS: res.render("listings/index.ejs", {allListings})
    EJS->>Layout: Render boilerplate.ejs
    Layout->>NavbarPartial: Include navbar.ejs (with currUser from res.locals)
    NavbarPartial-->>Layout: Rendered Navbar HTML
    Layout->>IndexView: Insert index.ejs content into <%- body -%>
    IndexView->>IndexView: Loops through allListings, inserts dynamic data
    IndexView-->>Layout: Rendered main content HTML
    Layout->>FooterPartial: Include footer.ejs
    FooterPartial-->>Layout: Rendered Footer HTML
    Layout-->>EJS: Complete HTML page
    EJS-->>Browser: Sends HTML page to user
```

**Step-by-step**:

1.  **User Request**: The browser requests `/listings`.
2.  **Route & Controller**: Our [Express Route](03_express_routes__api_endpoints__.md) (`routes/listing.js`) directs this to `listingController.index`.
3.  **Data Fetching**: The `listingController.index` (from [Chapter 6](06_controllers__business_logic__.md)) fetches `allListings` data from the database.
4.  **`res.render()` Call**: The controller then calls `res.render("listings/index.ejs", { allListings })`.
5.  **EJS-Mate Intercepts**: Because `index.ejs` specifies `<% layout("/layouts/boilerplate") -%>`, `ejs-mate` first loads `boilerplate.ejs`.
6.  **Layout Rendering**: `boilerplate.ejs` starts rendering:
    - It includes `navbar.ejs`. Inside `navbar.ejs`, it checks `currUser` (which was passed by `app.js` in `res.locals`) to decide whether to show "Login/Signup" or "Logout".
    - It includes `flash.ejs` to display any pending success or error messages.
    - When it hits `<%- body -%>`, it pauses its own rendering and tells EJS to render `index.ejs`.
7.  **Page View Rendering**: `index.ejs` receives `allListings` data. It loops through this data, dynamically creating an HTML card for each listing with its image, title, and price. This generated HTML is then returned to the `boilerplate.ejs` at the `<%- body -%>` spot.
8.  **Final Layout Assembly**: `boilerplate.ejs` resumes, includes `footer.ejs`, and then has the complete HTML for the entire page.
9.  **Response to Browser**: The fully assembled HTML page is sent back to the user's browser, displaying all the Wanderlust listings with a consistent look and feel!

### Other Wanderlust EJS Views

Let's look at a few other examples to see common EJS patterns:

#### 1. `views/listings/show.ejs`: Displaying a Single Listing

This page shows details for one specific listing. It also includes dynamic buttons for editing/deleting (only if the user is the owner) and a section for reviews.

```ejs
<!-- views/listings/show.ejs (simplified) -->
<% layout("/layouts/boilerplate") -%>
<div class="row mt-3">
	<div class="card col-6 offset-3 listing-card">
		<h3><%= listing.title %></h3>
		<img src="<%= listing.image.url %> " class="card-img-top show-img"/>
		<div class="card-body">
			<p class="card-text">Owned By:<i> <%= listing.owner.username %> </i></p>
			<p class="card-text"><%= listing.description %></p>
			<p class="card-text">&#8377; <%= listing.price.toLocaleString("en-IN") %></p>
		</div>
	</div>
	<% if(currUser && listing.owner._id.equals(currUser._id)) {%>
	<div class="btns">
		<a href="/listings/<%= listing._id %>/edit" class="btn btn-dark">Edit</a>
		<form method="POST" action="/listings/<%=listing._id%>?_method=DELETE">
			<button class="btn btn-dark">Delete</button>
		</form>
	</div>
	<% } %>
	<div class="col-8 offset-3 mb-3">
		<h4>All Reviews</h4>
		<div class="row">
			<% for(review of listing.reviews) {%>
			<div class="card col-5 ms-3 mb-3">
				<div class="card-body">
					<h5 class="card-title">@<%= review.author.username %></h5>
					<p class="card-text"><%= review.comment %></p>
					<% if(currUser && review.author._id.equals(currUser._id)) {%>
					<form method="POST" action="/listings/<%= listing._id %>/reviews/<%= review._id %>?_method=DELETE">
						<button class="btn btn-sm btn-dark">Delete</button>
					</form>
					<% } %>
				</div>
			</div>
			<% } %>
		</div>
	</div>
</div>
```

**Explanation**:

- `<%= listing.owner.username %>`: Displays the username of the listing's owner. This works because our `listingController.showListing` uses `.populate("owner")` to fetch the full owner details, not just their ID (see [Chapter 6](06_controllers__business_logic__.md)).
- `<% if(currUser && listing.owner._id.equals(currUser._id)) {%> ... <% } %>`: This `if` condition dynamically shows "Edit" and "Delete" buttons _only_ if a user is logged in (`currUser`) AND their ID matches the `_id` of the listing's owner. This authorization logic is visually enforced in the frontend template.
- `<% for(review of listing.reviews) {%> ... <% } %>`: Another loop, this time to display each review associated with the listing.
- `<%= review.author.username %>`: Similar to the owner, this displays the username of the review's author, thanks to `populate` in the controller.
- The `DELETE` forms for listings and reviews use `?_method=DELETE`. This is a trick using `method-override` middleware (set up in [app.js](01_express_application_core__app_js__.md)) that allows HTML forms (which only support GET/POST) to send DELETE requests to our server.

#### 2. `views/users/signup.ejs` and `login.ejs`: User Forms

These views provide the HTML forms for users to register and log in.

```ejs
<!-- views/users/signup.ejs (simplified) -->
<% layout("/layouts/boilerplate") -%>
<div class="row mt-3">
	<h1 class="col-6 offset-3">Signup for Wanderlust</h1>
	<div class="col-6 offset-3">
		<form action="/signup" method="post" class="needs-validation" novalidate>
			<div class="mb-3">
				<label for="username" class="form-label">UserName</label>
				<input name="username" id="username" type="text" class="form-control" required />
			</div>
			<div class="mb-3">
				<label for="email" class="form-label">Email</label>
				<input name="email" id="email" type="email" class="form-control" required />
			</div>
			<div class="mb-3">
				<label for="password" class="form-label">Password</label>
				<input name="password" id="password" type="password" class="form-control" required />
			</div>
			<button class="btn btn-success">Signup</button>
		</form>
	</div>
</div>
```

**Explanation**:

- These are mostly static HTML forms. The `action` attribute of the `<form>` (`/signup` or `/login`) points to the correct [Express Route](03_express_routes__api_endpoints__.md) that will process the submitted data.
- The `name` attributes (e.g., `name="username"`, `name="password"`) are crucial because they dictate how the form data will be organized in `req.body` when it's sent to the server.
- `class="needs-validation" novalidate`: These are Bootstrap classes for client-side form validation (visual feedback), but our robust [Joi Validation Schema](04_joi_validation_schema_.md) on the server-side provides the ultimate security and data integrity.

#### 3. `views/error.ejs`: Displaying Error Messages

This template is used by our global [Error Handling Utilities](08_error_handling_utilities__.md) to show friendly error pages.

```ejs
<!-- views/error.ejs (simplified) -->
<% layout("/layouts/boilerplate") %>
<div class="row">
	<div class="alert alert-danger col-6 offset-3 mt-3" role="alert">
		<p class="alert-heading" ><%= message %></p>
	</div>
</div>
```

**Explanation**:

- `<%= message %>`: This simply displays the `message` variable, which comes from the `ExpressError` object that our [Error Handling Utilities](08_error_handling_utilities__.md) pass to this EJS view. This ensures users see a clear, concise error rather than raw technical details.

### Conclusion

You've now uncovered the magic behind **EJS Views (Frontend Templates)** in our Wanderlust application! You've learned how:

- EJS allows us to combine static HTML with dynamic data from our [Controllers (Business Logic)](06_controllers__business_logic__.md).
- Special EJS tags (`<%= %>`, `<%- %>`, `<% %>`) are used for outputting data, including raw HTML, and executing JavaScript code.
- `boilerplate.ejs` creates a consistent look using a layout, and `ejs-mate` helps manage this.
- Partials like `navbar.ejs` and `flash.ejs` allow for reusable components and dynamic UI elements based on global `res.locals` variables like `currUser`, `success`, and `error`.
- Different views like `index.ejs`, `show.ejs`, and `signup.ejs` dynamically present data, forms, and conditional content to the user.

EJS is the bridge between our server-side logic and the user's visual experience, making our Wanderlust application dynamic and engaging.

But what happens when something unexpected goes wrong in our application, like a database error or a page not found? Our application needs to handle these situations gracefully. That's what we'll explore next with **Error Handling Utilities**!

[Next Chapter: Error Handling Utilities](08_error_handling_utilities_.md)

---

<sub><sup>Generated by [AI Codebase Knowledge Builder](https://github.com/The-Pocket/Tutorial-Codebase-Knowledge).</sup></sub> <sub><sup>**References**: [[1]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/views/error.ejs), [[2]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/views/includes/flash.ejs), [[3]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/views/includes/footer.ejs), [[4]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/views/includes/navbar.ejs), [[5]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/views/layouts/boilerplate.ejs), [[6]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/views/listings/edit.ejs), [[7]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/views/listings/index.ejs), [[8]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/views/listings/new.ejs), [[9]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/views/listings/show.ejs), [[10]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/views/users/login.ejs), [[11]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/views/users/signup.ejs)</sup></sub>
