const express = require("express");
const router = express.Router();
const Listing = require("../models/listing.js");
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn, isOwner, validateListing } = require("../middleware.js");
const listingController = require("../controllers/listing.js");

const multer = require("multer");
const { storage } = require("../cloudConfig.js");
const upload = multer({ storage });

//indexRoute && createRoute
router.route("/").get(wrapAsync(listingController.index)).post(
	isLoggedIn,
	upload.single("listing[image]"),
	validateListing,

	wrapAsync(listingController.createListing)
);
// .post(upload.single('listing[image]'), (req, res) => {
// 	res.send(req.file);
// });
//New Route
router.get("/new", isLoggedIn, listingController.renderNewFrom);
//showRoute && updateRoute &&deleteRoute
router
	.route("/:id")
	.get(wrapAsync(listingController.showListing))
	.put(
		isLoggedIn,
		isOwner,
		upload.single("listing[image]"),
		validateListing,
		wrapAsync(listingController.updateListing)
	)
	.delete(isLoggedIn, isOwner, wrapAsync(listingController.destroyListing));

//Edit Route
router.get(
	"/:id/edit",
	isLoggedIn,
	isOwner,
	wrapAsync(listingController.editRenderForm)
);

module.exports = router;
