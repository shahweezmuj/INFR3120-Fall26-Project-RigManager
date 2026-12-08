// SOURCE: Derived from project part 1, CRUD_Part-1,
//

const express = require("express");
const passport = require("passport");
const router = express.Router();

const Item = require("../models/item");
const Build = require("../models/build");
const User = require("../models/user");

// Available component categories
const categories = [
  "CPU",
  "GPU",
  "Motherboard",
  "RAM",
  "Storage",
  "PSU",
  "Case",
  "Cooler"
];

// AUTHORIZATION GUARD MIDDLEWARE
function requireAuth(req, res, next) {
  if (!req.isAuthenticated()) {
    req.flash("error", "You must be logged in to perform this action.");
    return res.redirect("/login");
  }
  next();
}

// AUTHENTICATION ROUTES

// GET: Display Login Form
router.get("/login", (req, res) => {
  if (req.isAuthenticated()) return res.redirect("/");
  res.render("auth/login", {
    title: "Login",
    messages: req.flash("error")
  });
});

// POST: Process Login
router.post("/login", (req, res, next) => {
  passport.authenticate("local", (err, user, info) => {
    if (err) return next(err);
    if (!user) {
      req.flash("error", "Authentication Error: Invalid username or password.");
      return res.redirect("/login");
    }
    req.login(user, (err) => {
      if (err) return next(err);
      return res.redirect("/");
    });
  })(req, res, next);
});

// GET: Display Registration Form
router.get("/register", (req, res) => {
  if (req.isAuthenticated()) return res.redirect("/");
  res.render("auth/register", {
    title: "Register",
    messages: req.flash("registerMessage")
  });
});

// POST: Process Registration
router.post("/register", async (req, res) => {
  try {
    const newUser = new User({
      username: req.body.username,
      email: req.body.email || "",
      displayName: req.body.displayName || req.body.username
    });

    await User.register(newUser, req.body.password);

    passport.authenticate("local")(req, res, () => {
      res.redirect("/");
    });
  } catch (err) {
    console.error("Registration Error:", err);
    if (err.name === "UserExistsError") {
      req.flash("registerMessage", "User already exists!");
    } else {
      req.flash("registerMessage", "Registration Error: Please try again.");
    }
    res.redirect("/register");
  }
});

// GET: Process Logout
router.get("/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.redirect("/");
  });
});

// DASHBOARD & READ ROUTES (Public Access)

// GET: Dashboard & Inventory Overview
router.get("/", async (req, res) => {
  try {
    const items = await Item.find().sort({ createdAt: -1 });
    const builds = await Build.find().sort({ createdAt: -1 });

    const totalUnits = items.reduce(
      (sum, item) => sum + Number(item.quantity),
      0
    );

    const inventoryValue = items.reduce(
      (sum, item) => sum + Number(item.cost) * Number(item.quantity),
      0
    );

    // Calculate estimated/actual build profit
    const estimatedProfit = builds.reduce((sum, build) => {
      const status = build.status || "In Stock";

      if (status === "Returned") return sum;

      if (status === "Sold") {
        const actualProfit = build.actualSalePrice !== null && build.actualSalePrice !== undefined
          ? Number(build.actualSalePrice) - Number(build.cost)
          : 0;
        return sum + actualProfit;
      }

      return sum + (Number(build.askingPrice) - Number(build.cost));
    }, 0);

    res.render("index", {
      title: "Dashboard",
      items,
      builds,
      totalUnits,
      inventoryValue: inventoryValue.toFixed(2),
      estimatedProfit: estimatedProfit.toFixed(2),
      message: req.query.message || ""
    });
  } catch (err) {
    console.error("Dashboard Error:", err);
    res.status(500).render("error", {
      title: "Server Error",
      message: "Unable to load dashboard data."
    });
  }
});

// INVENTORY CRUD (Protected Actions)

// POST: Add Inventory Item (Protected)
router.post("/inventory/add", requireAuth, async (req, res) => {
  try {
    const { name, category, cost, quantity, condition } = req.body;
    const price = Number(cost);
    const qty = Number(quantity);

    if (
      !name ||
      !category ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(qty) ||
      qty < 1
    ) {
      return res.redirect(
        "/?message=" + encodeURIComponent("Enter valid component details.")
      );
    }

    await Item.create({
      name: name.trim(),
      category,
      cost: price,
      quantity: qty,
      condition: condition || "Used"
    });

    res.redirect("/?message=" + encodeURIComponent("Inventory item added."));
  } catch (err) {
    console.error("Add Item Error:", err);
    res.redirect("/?message=" + encodeURIComponent("Error adding inventory item."));
  }
});

// POST: Delete Inventory Item (Protected)
router.post("/inventory/:id/delete", requireAuth, async (req, res) => {
  try {
    await Item.findByIdAndDelete(req.params.id);
    res.redirect("/?message=" + encodeURIComponent("Inventory item removed."));
  } catch (err) {
    console.error("Delete Item Error:", err);
    res.redirect("/?message=" + encodeURIComponent("Error removing inventory item."));
  }
});

// PC BUILD PLANNER & CRUD (Protected Actions)

// GET: Open Build Planner (Protected)
router.get("/builds/new", requireAuth, async (req, res) => {
  try {
    const items = await Item.find({ quantity: { $gt: 0 } });
    res.render("build", {
      title: "Build Planner",
      items,
      categories,
      error: ""
    });
  } catch (err) {
    console.error("Build Planner Error:", err);
    res.redirect("/");
  }
});

// POST: Create and Save a PC Build (Protected)
router.post("/builds", requireAuth, async (req, res) => {
  try {
    const itemsInStock = await Item.find({ quantity: { $gt: 0 } });
    const selectedParts = [];

    for (const category of categories) {
      const selectedId = req.body[category];
      if (!selectedId) continue;

      const part = itemsInStock.find(item => item._id.toString() === selectedId);
      if (part) {
        selectedParts.push(part);
      }
    }

    if (selectedParts.length < 2) {
      return res.render("build", {
        title: "Build Planner",
        items: itemsInStock,
        categories,
        error: "Select at least two available components."
      });
    }

    const totalCost = selectedParts.reduce(
      (sum, part) => sum + Number(part.cost),
      0
    );
    const askingPrice = Number(req.body.askingPrice);

    if (!Number.isFinite(askingPrice) || askingPrice < 0) {
      return res.render("build", {
        title: "Build Planner",
        items: itemsInStock,
        categories,
        error: "Enter a valid estimated selling price."
      });
    }

    // Prepare Parts Array
    const partsArray = selectedParts.map(part => ({
      inventoryItemId: part._id.toString(),
      name: part.name,
      category: part.category,
      cost: Number(part.cost)
    }));

    const newBuild = await Build.create({
      name: (req.body.buildName || "Custom PC").trim(),
      parts: partsArray,
      cost: Number(totalCost.toFixed(2)),
      askingPrice: Number(askingPrice.toFixed(2)),
      status: "In Stock"
    });

    // Deduct stock quantity for selected items
    for (const part of selectedParts) {
      part.quantity = Number(part.quantity) - 1;
      await part.save();
    }

    res.redirect("/builds/" + newBuild._id);
  } catch (err) {
    console.error("Create Build Error:", err);
    res.redirect("/?message=" + encodeURIComponent("Error creating build."));
  }
});

// POST: Update Build Status & Sale Price (Protected)
router.post("/builds/:id/update", requireAuth, async (req, res) => {
  try {
    const build = await Build.findById(req.params.id);
    if (!build) return res.redirect("/");

    const status = req.body.status;
    const allowedStatuses = ["In Stock", "Sold", "Returned"];
    if (!allowedStatuses.includes(status)) return res.redirect("/");

    let actualSalePrice = null;
    if (status === "Sold") {
      actualSalePrice = Number(req.body.actualSalePrice);
      if (
        req.body.actualSalePrice === "" ||
        !Number.isFinite(actualSalePrice) ||
        actualSalePrice < 0
      ) {
        return res.redirect(
          "/?message=" + encodeURIComponent("Enter a valid actual sale price.")
        );
      }
    }

    const wasReturned = build.componentsReturned === true;
    const willBeReturned = status === "Returned";

    // Restore parts to inventory if marked Returned
    if (!wasReturned && willBeReturned) {
      for (const part of build.parts) {
        let item = await Item.findById(part.inventoryItemId);
        if (item) {
          item.quantity += 1;
          await item.save();
        } else {
          await Item.create({
            name: part.name,
            category: part.category,
            cost: part.cost,
            quantity: 1,
            condition: "Used"
          });
        }
      }
    }

    // Re-deduct parts if reactivating a returned build
    if (wasReturned && !willBeReturned) {
      for (const part of build.parts) {
        let item = await Item.findById(part.inventoryItemId);
        if (!item || item.quantity < 1) {
          return res.redirect(
            "/?message=" + encodeURIComponent("Not enough inventory to reactivate this build.")
          );
        }
        item.quantity -= 1;
        await item.save();
      }
    }

    build.status = status;
    build.actualSalePrice = actualSalePrice;
    build.componentsReturned = willBeReturned;
    await build.save();

    res.redirect("/?message=" + encodeURIComponent("Build updated successfully."));
  } catch (err) {
    console.error("Update Build Error:", err);
    res.redirect("/?message=" + encodeURIComponent("Error updating build."));
  }
});

// POST: Delete Build (Protected)
router.post("/builds/:id/delete", requireAuth, async (req, res) => {
  try {
    const build = await Build.findById(req.params.id);
    if (!build) return res.redirect("/");

    // If unsold build is deleted, restore parts to inventory
    if ((build.status || "In Stock") === "In Stock" && !build.componentsReturned) {
      for (const part of build.parts) {
        let item = await Item.findById(part.inventoryItemId);
        if (item) {
          item.quantity += 1;
          await item.save();
        } else {
          await Item.create({
            name: part.name,
            category: part.category,
            cost: part.cost,
            quantity: 1,
            condition: "Used"
          });
        }
      }
    }

    await Build.findByIdAndDelete(req.params.id);
    res.redirect("/?message=" + encodeURIComponent("Build deleted successfully."));
  } catch (err) {
    console.error("Delete Build Error:", err);
    res.redirect("/?message=" + encodeURIComponent("Error deleting build."));
  }
});

// GET: View Saved Build & Marketplace Copy (Public Access)
router.get("/builds/:id", async (req, res) => {
  try {
    const build = await Build.findById(req.params.id);
    if (!build) return res.redirect("/");

    const profit = build.askingPrice - build.cost;
    const margin = build.askingPrice > 0 ? ((profit / build.askingPrice) * 100).toFixed(1) : 0;

    const specs = build.parts
      .map(part => `${part.category}: ${part.name}`)
      .join("\n");

    const listing = `${build.name} - Gaming PC

Specifications:
${specs}

Estimated selling price: $${Number(build.askingPrice).toFixed(2)} CAD

Complete PC build. Message for more information or to arrange a viewing.`;

    res.render("build-detail", {
      title: build.name,
      build: {
        ...build.toObject(),
        profit,
        margin
      },
      listing
    });
  } catch (err) {
    console.error("View Build Error:", err);
    res.redirect("/");
  }
});

module.exports = router;