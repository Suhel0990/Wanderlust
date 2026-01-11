# Chapter 2: Mongoose Models (Data Schema)

Welcome back, future Wanderlust architect! In our [first chapter](01_express_application_core__app_js__.md), we learned that `app.js` is the control panel that starts our server and directs traffic. It's like the main office of our travel agency. But what about the actual _information_ our travel agency manages? Where do we keep details about all the amazing listings, our users, and their reviews?

This is where **Mongoose Models (Data Schema)** come in! Think of them as the meticulously designed **blueprints** for all the data our Wanderlust application will store in its database.

### What Problem Do Mongoose Models Solve?

Imagine you're building a physical travel agency. Before you put up shelves for brochures or set up computers for customer data, you'd need a plan. What kind of brochures will you display? How will you organize customer files – what information (name, address, booking history) goes into each file?

In the digital world, Mongoose Models solve this exact problem:

- They define the **structure** of our data (like a blueprint for a house).
- They specify the **type** of data for each piece of information (e.g., is "price" a number or text?).
- They establish **relationships** between different pieces of data (e.g., a "review" belongs to a "listing").

Without these blueprints, our database would be a messy pile of disorganized information, and our application wouldn't know how to reliably save or retrieve anything.

**Our Goal**: By the end of this chapter, you'll understand how Mongoose Models help us clearly define what a `Listing`, `User`, and `Review` looks like in our database, making our Wanderlust data organized and easy to manage.

### Our First Use Case: Defining a "Listing"

Let's focus on the most important piece of data for Wanderlust: a `Listing` (a vacation rental property). When someone wants to add a new listing, we need to know what information to collect and how to store it.

A listing typically needs:

- A `title` (like "Cozy Beach House")
- A `description` (details about the property)
- An `image` (to show off the place)
- A `price` (how much it costs per night)
- A `location` (where it is)
- A `country` (which country it's in)
- And importantly, who `owns` it, and what `reviews` it has received.

Mongoose Models provide the perfect way to define this structure.

### Breaking Down Mongoose Models

Mongoose Models are built on two main ideas: **Schemas** and **Models**.

#### 1. Mongoose Schema: The Blueprint

A **Schema** is like the detailed architectural drawing. It describes _exactly_ what fields (pieces of information) an object should have, what data type each field is (e.g., text, number, date), and any special rules (e.g., required, default value).

Let's look at a simplified `listingSchema` from our `models/listing.js` file:

```javascript
// models/listing.js (simplified)

const mongoose = require("mongoose");
const Schema = mongoose.Schema; // We'll use this to create our blueprints

const listingSchema = new Schema({
	title: {
		type: String, // 'title' must be text
		required: true, // And it's absolutely necessary!
	},
	description: String, // 'description' is also text
	price: Number, // 'price' must be a number
	location: String,
	country: String,
});
```

**Explanation**:

- `const Schema = mongoose.Schema;`: This line just makes it easier to refer to `mongoose.Schema` by simply `Schema`.
- `new Schema({...});`: This is where we define our blueprint!
- `title: { type: String, required: true }`: This tells Mongoose, "Every listing _must_ have a `title`, and it _must_ be a piece of text (a String)."
- `description: String`: This is a shorthand for `description: { type: String }`. It means the description is also text but not strictly required.
- `price: Number`: The `price` must be a number. Mongoose will try to convert whatever we give it into a number.

#### 2. Mongoose Model: The Tool

Once you have your `Schema` (the blueprint), you create a **Model** from it. The Model is the actual tool you use in your application to interact with the database. It allows you to create, read, update, and delete documents (records) that follow your schema.

```javascript
// models/listing.js (continued)

// ... (listingSchema definition from above) ...

const Listing = mongoose.model("Listing", listingSchema); // Create our Model!
module.exports = Listing; // Make it available to other parts of our app
```

**Explanation**:

- `mongoose.model("Listing", listingSchema);`: This line is crucial! It tells Mongoose: "Please create a Model named 'Listing' based on the `listingSchema` blueprint we just defined."
  - The first argument, `"Listing"`, is the singular name for our data. Mongoose will automatically create a collection (like a folder) in our MongoDB database named `listings` (pluralized).
  - The second argument, `listingSchema`, is the blueprint we created.
- `module.exports = Listing;`: This makes our `Listing` Model available to other files in our project, so our [Express Routes (API Endpoints)](03_express_routes__api_endpoints__.md) can use it to talk to the database.

### Common Data Types

Mongoose supports various data types to define your schema fields:

| Data Type               | Description                                  | Example Use in Wanderlust                   |
| :---------------------- | :------------------------------------------- | :------------------------------------------ |
| `String`                | Text, like names, descriptions, or URLs.     | `title`, `description`, `location`          |
| `Number`                | Whole numbers or decimals.                   | `price`, `rating`                           |
| `Date`                  | Stores dates and times.                      | `createdAt` (for reviews)                   |
| `Boolean`               | True or false values.                        | (e.g., `isAvailable: true/false`)           |
| `Array`                 | A list of values.                            | (e.g., `amenities: ["WiFi", "Pool"]`)       |
| `Schema.Types.ObjectId` | Special type for linking to other documents. | `owner`, `reviews` (linking to User/Review) |

### Relationships Between Models

Our Wanderlust application has different types of data that are connected. For example:

- A `Listing` has an `owner` (who is a `User`).
- A `Listing` can have many `reviews`.
- Each `Review` is written by an `author` (who is a `User`) and belongs to a specific `Listing`.

Mongoose handles these relationships using `Schema.Types.ObjectId` and the `ref` option.

Let's look at the complete `listingSchema` to see how these relationships are defined:

```javascript
// File: models/listing.js

const mongoose = require("mongoose");
const Review = require("./review"); // We'll need the Review model later
const Schema = mongoose.Schema;

const listingSchema = new Schema({
	title: { type: String, required: true },
	description: String,
	image: {
		url: String, // Store the image URL
		filename: String, // Store the image filename for cloud storage
	},
	price: Number,
	location: String,
	country: String,
	reviews: [
		// 'reviews' is an array
		{
			type: Schema.Types.ObjectId, // Each item in the array is an ID
			ref: "Review", // And that ID refers to a 'Review' model
		},
	],
	owner: {
		type: Schema.Types.ObjectId, // 'owner' is an ID
		ref: "User", // And that ID refers to a 'User' model
	},
});

// ... (more code below for deleting reviews, explained later) ...

const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;
```

**Explanation**:

- `image: { url: String, filename: String }`: This shows how to store an object with multiple properties within a field. Our image isn't just a simple string; it has a `url` and a `filename`.
- `reviews: [...]`: This defines `reviews` as an **array**.
  - `type: Schema.Types.ObjectId`: Each element in the array will be a special ID that Mongoose uses to identify unique documents in the database.
  - `ref: "Review"`: This is the magic! It tells Mongoose that these IDs are references to documents in the **"Review"** collection (which corresponds to our `Review` Model). This creates a one-to-many relationship: one listing can have many reviews.
- `owner: {...}`: This defines a single `owner` for the listing.
  - `type: Schema.Types.ObjectId`: The owner is also identified by a special ID.
  - `ref: "User"`: This ID refers to a document in the **"User"** collection (our `User` Model). This creates a many-to-one relationship: many listings can be owned by one user.

### Other Wanderlust Models: `User` and `Review`

Just like `Listing`, we have blueprints for `User` and `Review`.

#### User Model (`models/user.js`)

The `User` model defines who can log into our Wanderlust application.

```javascript
// File: models/user.js

const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const passportLocalMongoose = require("passport-local-mongoose"); // Special tool for user auth

const userSchema = new Schema({
	email: {
		type: String,
		required: true,
	},
	// PassportLocalMongoose will add fields for username and password automatically
});

userSchema.plugin(passportLocalMongoose); // Integrate the user authentication tool

module.exports = mongoose.model("User", userSchema);
```

**Explanation**:

- `email: { type: String, required: true }`: Each user needs a unique email address.
- `userSchema.plugin(passportLocalMongoose);`: This is a very handy plugin! Instead of us manually adding `username` and `password` fields and handling all the complex password hashing, `passport-local-mongoose` automatically adds them to our schema and provides methods for authentication. We'll explore this more in [Authentication & Authorization Middleware](05_authentication___authorization_middleware_.md).

#### Review Model (`models/review.js`)

The `Review` model defines the structure for user feedback on listings.

```javascript
// File: models/review.js

const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const reviewSchema = new Schema({
	comment: String,
	rating: {
		type: Number,
		min: 1, // Minimum rating is 1
		max: 5, // Maximum rating is 5
	},
	createdAt: {
		type: Date,
		default: Date.now(), // Automatically set the date when created
	},
	author: {
		type: Schema.Types.ObjectId,
		ref: "User", // The author is a User
	},
});

module.exports = mongoose.model("Review", reviewSchema);
```

**Explanation**:

- `rating: { type: Number, min: 1, max: 5 }`: The `rating` must be a number between 1 and 5. This is basic data validation built right into the schema!
- `createdAt: { type: Date, default: Date.now() }`: The `createdAt` field automatically records the current date and time when a review is created.
- `author: { type: Schema.Types.ObjectId, ref: "User" }`: This links each review to the `User` who wrote it.

### How Mongoose Models Work Together

When our application (specifically, our [Controllers (Business Logic)](06_controllers__business_logic__.md) and [Express Routes (API Endpoints)](03_express_routes__api_endpoints__.md)) wants to save or retrieve data, it uses these Models.

Let's imagine creating a new listing:

```mermaid
sequenceDiagram
    participant App as Wanderlust App
    participant ListingModel as Listing Model (blueprint)
    participant MongoDB as Database

    App->>ListingModel: Create new Listing data
    Note over App: (e.g., title, description, price, owner ID)
    ListingModel->>ListingModel: Checks data against listingSchema
    Note over ListingModel: Is title a String? Is price a Number?
    ListingModel->>MongoDB: Save new Listing document
    MongoDB->>ListingModel: Confirm save (provides unique ID)
    ListingModel->>App: New Listing saved successfully!
```

**Step-by-step**:

1.  **Application Prepares Data**: Your application (e.g., when a user fills out a form to add a new listing) prepares the data.
2.  **Model Receives Data**: This data is then passed to the `Listing` Model.
3.  **Schema Validation**: The `Listing` Model uses its `listingSchema` blueprint to check if the data matches the expected structure (e.g., `title` is a string, `price` is a number, `required` fields are present).
4.  **Database Interaction**: If the data looks good, the `Listing` Model translates this into a command for MongoDB, telling it to save a new "document" (a record) in the `listings` collection.
5.  **Database Saves**: MongoDB saves the document and provides a unique ID for it.
6.  **Confirmation**: The `Listing` Model then confirms back to your application that the listing has been saved.

### Cascading Deletes: Cleaning Up

Sometimes, deleting one piece of data should also delete related data. For example, if we delete a `Listing`, we should also delete all the `Reviews` associated with that listing. Otherwise, we'd have "orphan" reviews in our database that point to a non-existent listing.

Mongoose allows us to define "middleware" that runs _after_ certain operations on a model. In `listing.js`, we have a special `post` middleware:

```javascript
// File: models/listing.js (continued)

// ... (listingSchema definition and Listing model creation from above) ...

listingSchema.post("findOneAndDelete", async (listing) => {
	if (listing) {
		// If a listing was found and deleted...
		// ...then delete all reviews whose IDs are in the listing.reviews array
		await Review.deleteMany({ _id: { $in: listing.reviews } });
	}
});
```

**Explanation**:

- `listingSchema.post("findOneAndDelete", ...)`: This tells Mongoose, "After a `Listing` document is found and deleted from the database..."
- `async (listing) => { ... }`: ...run this function, and pass the `listing` that was just deleted to it.
- `if (listing) { ... }`: Checks if a listing was actually deleted.
- `await Review.deleteMany({ _id: { $in: listing.reviews } });`: This is the cleanup! It uses the `Review` Model (which we imported at the top of the file) to find and delete all `Review` documents whose `_id` is present (`$in`) in the `listing.reviews` array. This ensures that when a listing is gone, its reviews are also automatically removed.

### Conclusion

You've now explored the crucial role of **Mongoose Models (Data Schema)** in our Wanderlust project! You've learned how:

- **Schemas** act as blueprints, defining the structure, data types, and rules for our data.
- **Models** are the tools we use to interact with the database based on these schemas.
- We define **relationships** between different pieces of data (like `Listing` to `User` and `Review`) using `ObjectId` references.
- Mongoose allows for powerful features like automatic data type validation, default values, and even cascading deletions to keep our database tidy.

With our database structure now clearly defined, the next step is to figure out how our application exposes different actions (like "show all listings" or "create a new listing") to the outside world. This is where [Express Routes (API Endpoints)](03_express_routes__api_endpoints__.md) come into play!

---

<sub><sup>Generated by [AI Codebase Knowledge Builder](https://github.com/The-Pocket/Tutorial-Codebase-Knowledge).</sup></sub> <sub><sup>**References**: [[1]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/models/listing.js), [[2]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/models/review.js), [[3]](https://github.com/ShankarNavali/Wanderlust/blob/a2ac6ec20d4a7bb96416f36ba87c64f211581116/models/user.js)</sup></sub>
